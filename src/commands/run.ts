import * as path from "node:path";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getNumberFlag, getRepeatedFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { assertPortsFree } from "../utils/port.js";
import { runPool } from "../utils/pool.js";
import { installTerminationHandlers } from "../utils/termination.js";
import { cleanupRepositoryProcesses } from "../core/cleanup.js";
import { ensureCleanWorktree, ensureLocalGitExclude, findGitRoot } from "../core/git.js";
import { buildHarnessHandlers, createVariantGenerator, generateVariant } from "../core/generate.js";
import { startHarness, type HarnessServer } from "../core/harness.js";
import { portsForSession, startRuntimeServers, stopRuntimeServers } from "../core/runtime.js";
import { createSession, saveSession } from "../core/session.js";
import { loadRuntimeContext } from "../config.js";
import type { NormalizedConfig } from "../types.js";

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
      ...buildHarnessHandlers({ repoRoot, session, config: context.config, logDir, log }),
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

    if (termination.requested) {
      log.info(`Tip: run ${log.value("styles-iterator cleanup")} to remove generated worktrees and stop leftover processes (add ${log.value("--all")} to clear every session).`);
    }
  }
}

function applyRunOverrides(config: NormalizedConfig, argv: ParsedArgv): void {
  const count = getNumberFlag(argv.flags, ["count", "n"]);
  if (count !== undefined) config.count = Math.max(1, Math.floor(count));
  const concurrency = getNumberFlag(argv.flags, ["concurrency", "j"]);
  if (concurrency !== undefined) config.concurrency = Math.max(1, Math.floor(concurrency));
  const basePort = getNumberFlag(argv.flags, ["base-port"]);
  if (basePort !== undefined) config.basePort = Math.floor(basePort);
  const agent = getStringFlag(argv.flags, ["agent"]);
  if (agent === "cursor" || agent === "codex" || agent === "claude") config.agent = agent;
  else if (agent) throw new Error(`Unknown agent "${agent}". Expected "cursor", "codex", or "claude".`);
  const model = getStringFlag(argv.flags, ["model"]);
  if (model) {
    if (config.agent === "codex") config.codex.model = model;
    else if (config.agent === "claude") config.claude.model = model;
    else config.cursor.model = model;
  }
  const reasoningEffort = getStringFlag(argv.flags, ["reasoning", "reasoning-effort"]);
  if (reasoningEffort) config.codex.reasoningEffort = reasoningEffort;
  if (getBooleanFlag(argv.flags, ["no-open"], false)) config.harness.open = false;
  if (getBooleanFlag(argv.flags, ["no-baseline"], false)) config.includeBaseline = false;
  const routes = getRepeatedFlag(argv.flags, ["route", "r"]);
  if (routes.length) config.routes = routes;
}
