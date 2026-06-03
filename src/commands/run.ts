import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getNumberFlag, getRepeatedFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { assertPortsFree } from "../utils/port.js";
import { runPool } from "../utils/pool.js";
import { terminateCommandProcesses } from "../utils/command.js";
import { nowIso } from "../utils/time.js";
import { CursorCommandError, CursorRunner, formatCursorErrorForDebug, isInterruptedCursorError } from "../core/cursor.js";
import { evaluateGuards } from "../core/guards.js";
import { acceptVariant } from "../core/accept.js";
import { cleanupRepositoryProcesses } from "../core/cleanup.js";
import { changedFiles, createWorktree, ensureCleanWorktree, ensureLocalGitExclude, findGitRoot, hasChanges, stagedChangedFiles, stagedDiffStat, stageAll, commitStaged } from "../core/git.js";
import { runChecks } from "../core/checks.js";
import { runPrepareCommand, startDevServer } from "../core/devServer.js";
import { startHarness, type HarnessServer } from "../core/harness.js";
import { addActiveProcess, clearActiveProcesses, createSession, removeActiveProcess, saveSession } from "../core/session.js";
import { loadRuntimeContext } from "../config.js";
import type { NormalizedConfig, SessionManifest, SessionProcessKind, Variant } from "../types.js";
import { terminateManagedProcesses, terminateProcess } from "../utils/process.js";

export async function runCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const configPath = getStringFlag(argv.flags, ["config", "c"]);
  const context = await loadRuntimeContext(repoRoot, configPath);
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
  const session = await createSession({ repoRoot, config: context.config, configPath: context.configPath, promptOverride });
  const logDir = path.join(session.stateDir, "logs");
  const termination = installTerminationHandlers(log);
  const shouldServe = !getBooleanFlag(argv.flags, ["no-serve"], false);
  let harness: HarnessServer | undefined;

  try {
    if (shouldServe) await assertPortsFree(portsForSession(session, context.config), context.config.harness.host);
    log.info(`Created session ${session.id}`);
    log.info(`State: ${session.stateDir}`);
    log.info(`Worktrees: ${session.worktreeRoot}`);
    log.info(`Logs: ${logDir}`);
    log.info(`Generating ${session.variants.length} variants with concurrency ${context.config.concurrency}. Cursor Agent can be quiet for several minutes.`);

    const cursor = new CursorRunner(context.config);
    try {
      await runPool(session.variants, context.config.concurrency, async (variant) => {
        if (termination.requested) throw new Error(`Run interrupted by ${termination.signal ?? "signal"}.`);
        await generateVariant({ session, variant, config: context.config, cursor, logDir, log: log.child(variant.id) });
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

    log.info(`Harness: ${harness.url}`);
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
  cursor: CursorRunner;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, variant, config, cursor, logDir, log } = input;
  try {
    variant.startedAt = nowIso();
    variant.status = "preparing";
    await saveSession(session);
    log.info("creating worktree");
    await createWorktree(session.repoRoot, variant.worktreePath, variant.branchName, session.baseCommit);

    const prepareTracker = processTracker(session, "prepare", variant.id);
    await runPrepareCommand({
      cwd: variant.worktreePath,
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
    log.info("running Cursor");
    const progress = await startFileChangeProgress({ cwd: variant.worktreePath, log });
    const cursorTracker = processTracker(session, "cursor", variant.id);
    try {
      await cursor.runVariant({
        variant,
        sessionId: session.id,
        logDir,
        onSpawn: cursorTracker.onSpawn,
        onExit: cursorTracker.onExit,
      });
    } finally {
      await progress.stop();
    }

    const summaryPath = path.join(variant.worktreePath, ".styles-iterator-summary.md");
    variant.summary = await fs.readFile(summaryPath, "utf8").catch(() => undefined);
    await fs.rm(summaryPath, { force: true }).catch(() => undefined);

    const changed = await hasChanges(variant.worktreePath);
    if (!changed) throw new Error("Cursor completed but produced no file changes.");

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
      cwd: variant.worktreePath,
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
    variant.status = isInterruptedCursorError(error) ? "skipped" : "failed";
    variant.error = formatError(error);
    variant.completedAt = nowIso();
    await saveSession(session);
    if (isInterruptedCursorError(error)) {
      log.warn("interrupted");
    } else {
      log.error(variant.error);
    }
  }
}

async function startRuntimeServers(input: {
  session: SessionManifest;
  config: NormalizedConfig;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, config, logDir, log } = input;

  if (session.baseline) {
    try {
      session.baseline.status = "serving";
      await saveSession(session);
      const started = await startDevServer({
        cwd: session.baseline.rootPath,
        config,
        variantId: "baseline",
        sessionId: session.id,
        port: session.baseline.port,
        logDir,
        ...processTracker(session, "dev-server", "baseline"),
      });
      session.baseline.url = started.url;
      session.baseline.runtime = { pid: started.process.pid, port: started.port, url: started.url, readyAt: nowIso(), logPath: started.process.logPath };
      session.baseline.status = "ready";
      await saveSession(session);
      log.info(`baseline ready at ${started.url}`);
    } catch (error) {
      session.baseline.status = "failed";
      session.baseline.error = formatError(error);
      await saveSession(session);
      log.warn(`baseline failed: ${session.baseline.error}`);
    }
  }

  const runnable = session.variants.filter((variant) => variant.status === "ready" && variant.commitSha);
  await runPool(runnable, config.concurrency, async (variant) => {
    const childLog = log.child(variant.id);
    try {
      variant.status = "serving";
      await saveSession(session);
      const started = await startDevServer({
        cwd: variant.worktreePath,
        config,
        variantId: variant.id,
        sessionId: session.id,
        port: variant.port,
        logDir,
        ...processTracker(session, "dev-server", variant.id),
      });
      variant.url = started.url;
      variant.runtime = { pid: started.process.pid, port: started.port, url: started.url, readyAt: nowIso(), logPath: started.process.logPath };
      variant.status = "ready";
      await saveSession(session);
      childLog.info(`serving at ${started.url}`);
    } catch (error) {
      variant.status = "failed";
      variant.error = formatError(error);
      await saveSession(session);
      childLog.error(variant.error);
    }
    return variant;
  });
}

function formatError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (error instanceof CursorCommandError) {
    return process.env.STYLES_ITERATOR_DEBUG ? formatCursorErrorForDebug(error) : error.message;
  }
  return process.env.STYLES_ITERATOR_DEBUG ? error.stack || error.message : error.message;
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

async function stopRuntimeServers(session: SessionManifest): Promise<void> {
  const pids = [session.baseline?.runtime?.pid, ...session.variants.map((variant) => variant.runtime?.pid)]
    .filter((pid): pid is number => typeof pid === "number");
  await Promise.all(pids.map((pid) => terminateProcess(pid)));
  if (session.baseline?.runtime) {
    session.baseline.runtime = undefined;
    if (session.baseline.status === "ready" || session.baseline.status === "serving") session.baseline.status = "skipped";
  }
  for (const variant of session.variants) {
    if (!variant.runtime) continue;
    variant.runtime = undefined;
    if (variant.status === "serving") variant.status = "ready";
  }
  await saveSession(session);
  await clearActiveProcesses(session);
}

async function stopBaselineServerBeforeAccept(session: SessionManifest): Promise<void> {
  const pid = session.baseline?.runtime?.pid;
  if (!pid) return;
  await terminateProcess(pid);
  if (session.baseline) {
    session.baseline.runtime = undefined;
    session.baseline.status = "skipped";
  }
  await saveSession(session);
}

function processTracker(session: SessionManifest, kind: SessionProcessKind, variantId: string): {
  onSpawn: (process: { pid: number; command: string; cwd: string; logPath?: string }) => Promise<void>;
  onExit: (process: { pid: number }) => Promise<void>;
} {
  return {
    onSpawn: async (process) => {
      await addActiveProcess(session, {
        id: `${kind}:${variantId}:${process.pid}`,
        kind,
        pid: process.pid,
        command: process.command,
        cwd: process.cwd,
        logPath: process.logPath,
        variantId,
        startedAt: nowIso(),
      });
    },
    onExit: async (process) => {
      await removeActiveProcess(session, process.pid);
    },
  };
}

function portsForSession(session: SessionManifest, config: NormalizedConfig): number[] {
  const ports = session.variants.map((variant) => variant.port);
  if (session.baseline) ports.push(session.baseline.port);
  void config;
  return ports;
}

function applyRunOverrides(config: NormalizedConfig, argv: ParsedArgv): void {
  const count = getNumberFlag(argv.flags, ["count", "n"]);
  if (count !== undefined) config.count = Math.max(1, Math.floor(count));
  const concurrency = getNumberFlag(argv.flags, ["concurrency", "j"]);
  if (concurrency !== undefined) config.concurrency = Math.max(1, Math.floor(concurrency));
  const basePort = getNumberFlag(argv.flags, ["base-port"]);
  if (basePort !== undefined) config.basePort = Math.floor(basePort);
  const model = getStringFlag(argv.flags, ["model"]);
  if (model) config.cursor.model = model;
  if (getBooleanFlag(argv.flags, ["no-open"], false)) config.harness.open = false;
  if (getBooleanFlag(argv.flags, ["no-baseline"], false)) config.includeBaseline = false;
  const routes = getRepeatedFlag(argv.flags, ["route", "r"]);
  if (routes.length) config.routes = routes;
}

function installTerminationHandlers(log: Logger): {
  readonly requested: boolean;
  readonly signal: string | undefined;
  wait: () => Promise<void>;
  dispose: () => void;
} {
  let requested = false;
  let signal: string | undefined;
  let resolveWait: () => void = () => undefined;
  let cleanupPromise: Promise<void> = Promise.resolve();
  const waitPromise = new Promise<void>((resolve) => {
    resolveWait = resolve;
  });
  const onSignal = (received: string): void => {
    if (requested) return;
    requested = true;
    signal = received;
    process.exitCode = received === "SIGINT" ? 130 : 143;
    log.warn(`Received ${received}; stopping active commands and servers...`);
    cleanupPromise = Promise.all([
      terminateCommandProcesses(),
      terminateManagedProcesses(),
    ]).then(() => undefined);
    resolveWait();
  };

  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  process.once("SIGHUP", onSignal);

  return {
    get requested() {
      return requested;
    },
    get signal() {
      return signal;
    },
    wait: async () => {
      await waitPromise;
      await cleanupPromise;
    },
    dispose: () => {
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
      process.off("SIGHUP", onSignal);
      resolveWait();
    },
  };
}
