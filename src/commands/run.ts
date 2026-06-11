import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getNumberFlag, getRepeatedFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { assertPortsFree } from "../utils/port.js";
import { runPool } from "../utils/pool.js";
import { installTerminationHandlers } from "../utils/termination.js";
import { nowIso } from "../utils/time.js";
import { CodexCommandError, CodexRunner, formatCodexErrorForDebug, isInterruptedCodexError } from "../core/codex.js";
import { CursorCommandError, CursorRunner, formatCursorErrorForDebug, isInterruptedCursorError } from "../core/cursor.js";
import { evaluateGuards } from "../core/guards.js";
import { acceptVariant } from "../core/accept.js";
import { cleanupRepositoryProcesses } from "../core/cleanup.js";
import { changedFiles, createWorktree, ensureCleanWorktree, ensureLocalGitExclude, findGitRoot, hasChanges, stagedChangedFiles, stagedDiffStat, stageAll, commitStaged } from "../core/git.js";
import { runChecks } from "../core/checks.js";
import { runPrepareCommand } from "../core/devServer.js";
import { startHarness, type HarnessServer } from "../core/harness.js";
import { portsForSession, processTracker, startRuntimeServers, stopBaselineServerBeforeAccept, stopRuntimeServers } from "../core/runtime.js";
import { createSession, saveSession } from "../core/session.js";
import { loadRuntimeContext } from "../config.js";
import type { NormalizedConfig, SessionManifest, SessionProcessKind, Variant } from "../types.js";

interface VariantGenerator {
  label: string;
  processKind: SessionProcessKind;
  runVariant(input: {
    variant: Variant;
    sessionId: string;
    logDir: string;
    cwd?: string;
    onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
    onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  }): Promise<void>;
}

export async function runCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const configPath = getStringFlag(argv.flags, ["config", "c"]);
  const context = await loadRuntimeContext(repoRoot, configPath, process.cwd());
  applyRunOverrides(context.config, argv);

  await ensureLocalGitExclude(repoRoot);
  const cleaned = await cleanupRepositoryProcesses(repoRoot);
  if (cleaned.processes) {
    log.warn(`Stopped ${cleaned.processes} leftover process${cleaned.processes === 1 ? "" : "es"} from ${cleaned.sessions} previous session${cleaned.sessions === 1 ? "" : "s"}.`);
  }
  if (context.config.requireClean && !getBooleanFlag(argv.flags, ["allow-dirty"], false)) {
    await ensureCleanWorktree(repoRoot, { ignorePaths: context.configPath ? [context.configPath] : [] });
  }

  const promptOverride = argv.positionals.join(" ").trim() || getStringFlag(argv.flags, ["prompt", "p"]);
  const session = await createSession({
    repoRoot,
    projectRoot: context.projectRoot,
    projectRelativePath: context.projectRelativePath,
    config: context.config,
    configPath: context.configPath,
    promptOverride,
  });
  const logDir = path.join(session.stateDir, "logs");
  const termination = installTerminationHandlers(log);
  const shouldServe = !getBooleanFlag(argv.flags, ["no-serve"], false);
  let harness: HarnessServer | undefined;

  try {
    if (shouldServe) await assertPortsFree(portsForSession(session), context.config.harness.host);
    log.info(`Created session ${log.value(session.id)}`);
    log.info(`State: ${log.path(session.stateDir)}`);
    log.info(`Worktrees: ${log.path(session.worktreeRoot)}`);
    log.info(`Logs: ${log.path(logDir)}`);
    const generator = createVariantGenerator(context.config);
    log.info(`Generating ${session.variants.length} variants with concurrency ${context.config.concurrency}. ${generator.label} can be quiet for several minutes.`);

    try {
      await runPool(session.variants, context.config.concurrency, async (variant) => {
        if (termination.requested) throw new Error(`Run interrupted by ${termination.signal ?? "signal"}.`);
        await generateVariant({ session, variant, config: context.config, generator, logDir, log: log.child(variant.id) });
        if (termination.requested) throw new Error(`Run interrupted by ${termination.signal ?? "signal"}.`);
        return variant;
      });
    } catch (error) {
      if (!termination.requested) throw error;
      log.warn("Run interrupted. Stopped active commands; worktrees and session metadata are kept.");
      await saveSession(session);
      return;
    }

    await saveSession(session);
    if (termination.requested) return;

    if (!shouldServe) {
      log.info("Generation complete. Skipped dev servers and harness because --no-serve was set.");
      return;
    }

    await startRuntimeServers({ session, config: context.config, logDir, log });
    await saveSession(session);
    if (termination.requested) return;

    harness = await startHarness({
      config: context.config,
      getManifest: () => session,
      onAccept: async (variantId, strategy) => {
        await stopBaselineServerBeforeAccept(session);
        const message = await acceptVariant({ repoRoot, manifest: session, variantId, strategy });
        await saveSession(session);
        return message;
      },
    });
    session.harnessUrl = harness.url;
    await saveSession(session);

    log.info(`Harness: ${log.url(harness.url)}`);
    log.info("Press Ctrl+C to stop dev servers. Worktrees and session metadata are kept for later accept/diff/cleanup.");

    await termination.wait();
  } finally {
    termination.dispose();
    await harness?.close().catch(() => undefined);

    if (!context.config.harness.persistServersOnExit) {
      await stopRuntimeServers(session);
    } else {
      await saveSession(session);
    }
  }
}

async function generateVariant(input: {
  session: SessionManifest;
  variant: Variant;
  config: NormalizedConfig;
  generator: VariantGenerator;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, variant, config, generator, logDir, log } = input;
  const projectCwd = variantProjectPath(session, variant);
  try {
    variant.startedAt = nowIso();
    variant.status = "preparing";
    await saveSession(session);
    log.info("creating worktree");
    await createWorktree(session.repoRoot, variant.worktreePath, variant.branchName, session.baseCommit);

    const prepareTracker = processTracker(session, "prepare", variant.id);
    await runPrepareCommand({
      cwd: projectCwd,
      config,
      variantId: variant.id,
      sessionId: session.id,
      port: variant.port,
      logDir,
      onSpawn: prepareTracker.onSpawn,
      onExit: prepareTracker.onExit,
    });

    variant.status = "generating";
    await saveSession(session);
    log.info(`running ${generator.label}`);
    const progress = await startFileChangeProgress({ cwd: variant.worktreePath, log });
    const generatorTracker = processTracker(session, generator.processKind, variant.id);
    try {
      await generator.runVariant({
        variant,
        sessionId: session.id,
        logDir,
        cwd: projectCwd,
        onSpawn: generatorTracker.onSpawn,
        onExit: generatorTracker.onExit,
      });
    } finally {
      await progress.stop();
    }

    const summaryPath = path.join(projectCwd, ".styles-iterator-summary.md");
    variant.summary = await fs.readFile(summaryPath, "utf8").catch(() => undefined);
    await fs.rm(summaryPath, { force: true }).catch(() => undefined);

    const changed = await hasChanges(variant.worktreePath);
    if (!changed) throw new Error(`${generator.label} completed but produced no file changes.`);

    variant.status = "guarding";
    await saveSession(session);
    variant.changedFiles = await changedFiles(variant.worktreePath);
    variant.guard = evaluateGuards(variant.changedFiles, config);
    if (variant.guard.status === "failed") {
      throw new Error(`Guard failed:\n${variant.guard.messages.join("\n")}`);
    }

    variant.status = "checking";
    await saveSession(session);
    const checkTracker = processTracker(session, "check", variant.id);
    variant.checks = await runChecks({
      cwd: projectCwd,
      variantId: variant.id,
      sessionId: session.id,
      port: variant.port,
      config,
      logDir,
      onSpawn: checkTracker.onSpawn,
      onExit: checkTracker.onExit,
    });
    const failedChecks = variant.checks.filter((check) => check.status === "failed");
    if (failedChecks.length && !config.checks.allowFailure) {
      throw new Error(`Checks failed: ${failedChecks.map((check) => check.command).join(", ")}`);
    }

    variant.status = "committing";
    await saveSession(session);
    await stageAll(variant.worktreePath);
    variant.changedFiles = await stagedChangedFiles(variant.worktreePath);
    variant.diffStat = await stagedDiffStat(variant.worktreePath);
    variant.commitSha = await commitStaged(variant.worktreePath, `styles-iterator: ${variant.id} ${variant.name}`);
    variant.status = "ready";
    variant.completedAt = nowIso();
    await saveSession(session);
    log.info(`ready ${variant.commitSha.slice(0, 8)}`);
  } catch (error) {
    variant.status = isInterruptedGeneratorError(error) ? "skipped" : "failed";
    variant.error = formatError(error);
    variant.completedAt = nowIso();
    await saveSession(session);
    if (isInterruptedGeneratorError(error)) {
      log.warn("interrupted");
    } else {
      log.error(variant.error);
    }
  }
}

function createVariantGenerator(config: NormalizedConfig): VariantGenerator {
  if (config.agent === "codex") {
    const codex = new CodexRunner(config);
    return {
      label: "Codex CLI",
      processKind: "codex",
      runVariant: (input) => codex.runVariant(input),
    };
  }

  const cursor = new CursorRunner(config);
  return {
    label: "Cursor Agent",
    processKind: "cursor",
    runVariant: (input) => cursor.runVariant(input),
  };
}

function variantProjectPath(session: SessionManifest, variant: Variant): string {
  return session.projectRelativePath ? path.join(variant.worktreePath, session.projectRelativePath) : variant.worktreePath;
}

function formatError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (error instanceof CursorCommandError) {
    return process.env.STYLES_ITERATOR_DEBUG ? formatCursorErrorForDebug(error) : error.message;
  }
  if (error instanceof CodexCommandError) {
    return process.env.STYLES_ITERATOR_DEBUG ? formatCodexErrorForDebug(error) : error.message;
  }
  return process.env.STYLES_ITERATOR_DEBUG ? error.stack || error.message : error.message;
}

function isInterruptedGeneratorError(error: unknown): boolean {
  return isInterruptedCursorError(error) || isInterruptedCodexError(error);
}

async function startFileChangeProgress(input: {
  cwd: string;
  log: Logger;
}): Promise<{ stop: () => Promise<void> }> {
  let stopped = false;
  let checking: Promise<void> | undefined;
  let lastSignature = signature(progressFiles(await changedFiles(input.cwd).catch(() => [])));

  const check = async (): Promise<void> => {
    if (checking) return;
    checking = (async () => {
      try {
        const files = progressFiles(await changedFiles(input.cwd));
        const nextSignature = signature(files);
        if (nextSignature === lastSignature) return;
        lastSignature = nextSignature;
        if (files.length) {
          input.log.info(formatChangedFiles(files));
        }
      } catch {
        // Progress is best effort; final guard/check steps still report real failures.
      } finally {
        checking = undefined;
      }
    })();
    await checking;
  };

  const interval = setInterval(() => {
    if (!stopped) void check();
  }, 3_000);

  return {
    stop: async () => {
      stopped = true;
      clearInterval(interval);
      if (checking) await checking;
      await check();
    },
  };
}

function signature(files: string[]): string {
  return [...files].sort().join("\0");
}

function progressFiles(files: string[]): string[] {
  return files.filter((file) => file !== ".styles-iterator-summary.md");
}

function formatChangedFiles(files: string[]): string {
  const sorted = [...files].sort();
  const shown = sorted.slice(0, 5);
  const suffix = sorted.length > shown.length ? `, +${sorted.length - shown.length} more` : "";
  const noun = sorted.length === 1 ? "file" : "files";
  return `changed ${sorted.length} ${noun}: ${shown.join(", ")}${suffix}`;
}

function applyRunOverrides(config: NormalizedConfig, argv: ParsedArgv): void {
  const count = getNumberFlag(argv.flags, ["count", "n"]);
  if (count !== undefined) config.count = Math.max(1, Math.floor(count));
  const concurrency = getNumberFlag(argv.flags, ["concurrency", "j"]);
  if (concurrency !== undefined) config.concurrency = Math.max(1, Math.floor(concurrency));
  const basePort = getNumberFlag(argv.flags, ["base-port"]);
  if (basePort !== undefined) config.basePort = Math.floor(basePort);
  const agent = getStringFlag(argv.flags, ["agent"]);
  if (agent === "cursor" || agent === "codex") config.agent = agent;
  else if (agent) throw new Error(`Unknown agent "${agent}". Expected "cursor" or "codex".`);
  const model = getStringFlag(argv.flags, ["model"]);
  if (model) {
    if (config.agent === "codex") config.codex.model = model;
    else config.cursor.model = model;
  }
  const reasoningEffort = getStringFlag(argv.flags, ["reasoning", "reasoning-effort"]);
  if (reasoningEffort) config.codex.reasoningEffort = reasoningEffort;
  if (getBooleanFlag(argv.flags, ["no-open"], false)) config.harness.open = false;
  if (getBooleanFlag(argv.flags, ["no-baseline"], false)) config.includeBaseline = false;
  const routes = getRepeatedFlag(argv.flags, ["route", "r"]);
  if (routes.length) config.routes = routes;
}
