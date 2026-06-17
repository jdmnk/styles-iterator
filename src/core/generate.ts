import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { Logger } from "../utils/logger.js";
import { nowIso } from "../utils/time.js";
import { isPortFree } from "../utils/port.js";
import { ClaudeCommandError, ClaudeRunner, formatClaudeErrorForDebug, isInterruptedClaudeError } from "./claude.js";
import { CodexCommandError, CodexRunner, formatCodexErrorForDebug, isInterruptedCodexError } from "./codex.js";
import { CursorCommandError, CursorRunner, formatCursorErrorForDebug, isInterruptedCursorError } from "./cursor.js";
import { evaluateGuards } from "./guards.js";
import { acceptVariant } from "./accept.js";
import {
  changedFiles,
  cleanUntracked,
  commitStaged,
  createWorktree,
  hasChanges,
  resetHard,
  resetSoft,
  stagedChangedFiles,
  stagedDiffStat,
  stageAll,
} from "./git.js";
import { runChecks } from "./checks.js";
import { runPrepareCommand } from "./devServer.js";
import { processTracker, startVariantDevServer, stopBaselineServerBeforeAccept } from "./runtime.js";
import { buildContinuePrompt, buildRerollPrompt, buildVariant, findVariant, saveSession } from "./session.js";
import type { AcceptStrategy, NormalizedConfig, SessionManifest, SessionProcessKind, Variant } from "../types.js";

export type GenerateMode = "initial" | "reroll" | "continue";

export interface VariantGenerator {
  label: string;
  processKind: SessionProcessKind;
  runVariant(input: {
    variant: Variant;
    sessionId: string;
    logDir: string;
    cwd?: string;
    prompt?: string;
    onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
    onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  }): Promise<void>;
}

export function createVariantGenerator(config: NormalizedConfig): VariantGenerator {
  if (config.agent === "codex") {
    const codex = new CodexRunner(config);
    return {
      label: "Codex CLI",
      processKind: "codex",
      runVariant: (input) => codex.runVariant(input),
    };
  }

  if (config.agent === "claude") {
    const claude = new ClaudeRunner(config);
    return {
      label: "Claude Code CLI",
      processKind: "claude",
      runVariant: (input) => claude.runVariant(input),
    };
  }

  const cursor = new CursorRunner(config);
  return {
    label: "Cursor Agent",
    processKind: "cursor",
    runVariant: (input) => cursor.runVariant(input),
  };
}

export async function generateVariant(input: {
  session: SessionManifest;
  variant: Variant;
  config: NormalizedConfig;
  generator: VariantGenerator;
  logDir: string;
  log: Logger;
  mode?: GenerateMode;
  effectivePrompt?: string;
}): Promise<void> {
  const { session, variant, config, generator, logDir, log } = input;
  const mode = input.mode ?? "initial";
  const projectCwd = variantProjectPath(session, variant);
  try {
    variant.startedAt = nowIso();
    variant.status = "preparing";
    variant.progress = undefined;
    await saveSession(session);

    if (mode === "initial") {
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
    } else if (mode === "reroll") {
      log.info("resetting worktree to baseline");
      await resetHard(variant.worktreePath, session.baseCommit);
      await cleanUntracked(variant.worktreePath);
    }

    variant.status = "generating";
    await saveSession(session);
    log.info(`running ${generator.label}`);
    const progress = await startFileChangeProgress({ cwd: variant.worktreePath, log, variant, session });
    const generatorTracker = processTracker(session, generator.processKind, variant.id);
    try {
      await generator.runVariant({
        variant,
        sessionId: session.id,
        logDir,
        cwd: projectCwd,
        prompt: input.effectivePrompt,
        onSpawn: generatorTracker.onSpawn,
        onExit: generatorTracker.onExit,
      });
    } finally {
      await progress.stop();
    }

    const summaryPath = path.join(projectCwd, ".styles-iterator-summary.md");
    variant.summary = (await fs.readFile(summaryPath, "utf8").catch(() => undefined)) ?? variant.summary;
    await fs.rm(summaryPath, { force: true }).catch(() => undefined);

    // For a continue iteration, squash the prior commit and the new changes back
    // onto baseCommit so each variant branch keeps exactly one commit.
    if (mode === "continue") await resetSoft(variant.worktreePath, session.baseCommit);

    const changed = await hasChanges(variant.worktreePath);
    if (!changed) throw new Error(`${generator.label} completed but produced no file changes.`);

    variant.status = "guarding";
    variant.progress = undefined;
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
    const label = mode === "initial" ? variant.name : `${variant.name} (iteration ${(variant.iterationCount ?? 0) + 1})`;
    variant.commitSha = await commitStaged(variant.worktreePath, `styles-iterator: ${variant.id} ${label}`);
    if (mode !== "initial") variant.iterationCount = (variant.iterationCount ?? 0) + 1;
    variant.status = "ready";
    variant.completedAt = nowIso();
    await saveSession(session);
    log.info(`ready ${variant.commitSha.slice(0, 8)}`);
  } catch (error) {
    variant.status = isInterruptedGeneratorError(error) ? "skipped" : "failed";
    variant.error = formatError(error);
    variant.progress = undefined;
    variant.completedAt = nowIso();
    await saveSession(session);
    if (isInterruptedGeneratorError(error)) {
      log.warn("interrupted");
    } else {
      log.error(variant.error);
    }
  }
}

/**
 * Re-run the agent on an already-generated variant from the live harness.
 * `reroll` discards the current iteration and explores a fresh take on the same
 * style direction; `continue` refines the existing result with a custom instruction.
 */
export async function iterateVariant(input: {
  session: SessionManifest;
  config: NormalizedConfig;
  variantId: string;
  mode: "reroll" | "continue";
  instruction?: string;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, config, logDir } = input;
  const variant = findVariant(session, input.variantId);
  const log = input.log.child(variant.id);
  const generator = createVariantGenerator(config);

  if (input.mode === "continue") {
    const instruction = (input.instruction ?? "").trim();
    if (!instruction) throw new Error("A prompt is required to continue a variant.");
    variant.lastInstruction = instruction;
  }

  const effectivePrompt = input.mode === "reroll"
    ? buildRerollPrompt(variant)
    : buildContinuePrompt(variant, input.instruction ?? "");

  log.info(input.mode === "reroll" ? "rerolling variant" : "continuing variant");
  await generateVariant({
    session,
    variant,
    config,
    generator,
    logDir,
    log: input.log,
    mode: input.mode,
    effectivePrompt,
  });

  if (variant.status === "ready" && !variant.runtime?.pid) {
    await startVariantDevServer({ session, variant, config, logDir, log: input.log });
  }
}

/** Add a brand-new variation on the fly while the harness is running. */
export async function addVariation(input: {
  session: SessionManifest;
  config: NormalizedConfig;
  instruction?: string;
  logDir: string;
  log: Logger;
}): Promise<Variant> {
  const { session, config, logDir } = input;
  const instruction = (input.instruction ?? "").trim();
  const index = session.variants.length;
  const usedPorts = new Set<number>(session.variants.map((item) => item.port));
  if (session.baseline) usedPorts.add(session.baseline.port);
  const port = await findFreePortFrom(Math.max(...usedPorts, config.basePort - 1) + 1, usedPorts, config.harness.host);

  const name = instruction || `Variation ${index + 1}`;
  const variant = buildVariant({
    config,
    sessionId: session.id,
    worktreeRoot: session.worktreeRoot,
    index,
    name,
    port,
    promptOverride: instruction || undefined,
  });
  session.variants.push(variant);
  await saveSession(session);

  const generator = createVariantGenerator(config);
  await generateVariant({ session, variant, config, generator, logDir, log: input.log, mode: "initial" });
  if (variant.status === "ready" && !variant.runtime?.pid) {
    await startVariantDevServer({ session, variant, config, logDir, log: input.log });
  }
  return variant;
}

export interface HarnessHandlers {
  onAccept: (variantId: string, strategy: AcceptStrategy) => Promise<string>;
  onIterate: (variantId: string, mode: "reroll" | "continue", instruction?: string) => Promise<void>;
  onNewVariation: (instruction?: string) => Promise<void>;
}

export function buildHarnessHandlers(input: {
  repoRoot: string;
  session: SessionManifest;
  config: NormalizedConfig;
  logDir: string;
  log: Logger;
}): HarnessHandlers {
  const { repoRoot, session, config, logDir, log } = input;
  return {
    onAccept: async (variantId, strategy) => {
      await stopBaselineServerBeforeAccept(session);
      const message = await acceptVariant({ repoRoot, manifest: session, variantId, strategy });
      await saveSession(session);
      return message;
    },
    onIterate: (variantId, mode, instruction) =>
      iterateVariant({ session, config, variantId, mode, instruction, logDir, log }),
    onNewVariation: async (instruction) => {
      await addVariation({ session, config, instruction, logDir, log });
    },
  };
}

async function findFreePortFrom(start: number, used: Set<number>, host: string): Promise<number> {
  for (let port = start; port < start + 200; port += 1) {
    if (used.has(port)) continue;
    if (await isPortFree(port, host)) return port;
  }
  throw new Error(`No free port found for the new variation from ${start}.`);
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
  if (error instanceof ClaudeCommandError) {
    return process.env.STYLES_ITERATOR_DEBUG ? formatClaudeErrorForDebug(error) : error.message;
  }
  return process.env.STYLES_ITERATOR_DEBUG ? error.stack || error.message : error.message;
}

function isInterruptedGeneratorError(error: unknown): boolean {
  return isInterruptedCursorError(error) || isInterruptedCodexError(error) || isInterruptedClaudeError(error);
}

async function startFileChangeProgress(input: {
  cwd: string;
  log: Logger;
  variant: Variant;
  session: SessionManifest;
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
        input.variant.progress = { changedCount: files.length };
        await saveSession(input.session);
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
