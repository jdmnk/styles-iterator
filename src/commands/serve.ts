import * as path from "node:path";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getNumberFlag, getRepeatedFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { assertPortsFree } from "../utils/port.js";
import { installTerminationHandlers } from "../utils/termination.js";
import { cleanupRepositoryProcesses } from "../core/cleanup.js";
import { findGitRoot } from "../core/git.js";
import { buildHarnessHandlers } from "../core/generate.js";
import { startHarness, type HarnessServer } from "../core/harness.js";
import { portsForSession, startRuntimeServers, stopRuntimeServers } from "../core/runtime.js";
import { loadSession, saveSession } from "../core/session.js";
import { loadRuntimeContext } from "../config.js";
import type { NormalizedConfig } from "../types.js";

export async function serveCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const context = await loadRuntimeContext(repoRoot, getStringFlag(argv.flags, ["config", "c"]), process.cwd());
  applyServeOverrides(context.config, argv);

  const cleaned = await cleanupRepositoryProcesses(repoRoot);
  if (cleaned.processes) {
    log.warn(`Stopped ${cleaned.processes} leftover process${cleaned.processes === 1 ? "" : "es"} from ${cleaned.sessions} previous session${cleaned.sessions === 1 ? "" : "s"}.`);
  }

  const sessionId = argv.positionals[0] ?? getStringFlag(argv.flags, ["session", "s"]);
  const session = await loadSession(repoRoot, sessionId);
  const logDir = path.join(session.stateDir, "logs");
  const termination = installTerminationHandlers(log);
  let harness: HarnessServer | undefined;

  try {
    await assertPortsFree(portsForSession(session, { servingOnly: true }), context.config.harness.host);
    log.info(`Resuming session ${log.value(session.id)}`);
    log.info(`State: ${log.path(session.stateDir)}`);
    log.info(`Worktrees: ${log.path(session.worktreeRoot)}`);
    log.info(`Logs: ${log.path(logDir)}`);
    log.info("Starting dev servers from existing generated worktrees. No agent generation will run.");

    if (!session.variants.some((variant) => variant.commitSha)) {
      throw new Error("No generated variants with commits were found in this session.");
    }

    harness = await startHarness({
      config: context.config,
      getManifest: () => session,
      ...buildHarnessHandlers({ repoRoot, session, config: context.config, logDir, log }),
    });
    session.harnessUrl = harness.url;
    await saveSession(session);
    log.info(`Harness: ${log.url(harness.url)}`);
    log.info("The harness updates while dev servers start. Open it now if the browser did not open automatically.");

    await startRuntimeServers({ session, config: context.config, logDir, log });
    await saveSession(session);
    if (termination.requested) return;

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

function applyServeOverrides(config: NormalizedConfig, argv: ParsedArgv): void {
  const concurrency = getNumberFlag(argv.flags, ["concurrency", "j"]);
  if (concurrency !== undefined) config.concurrency = Math.max(1, Math.floor(concurrency));
  if (getBooleanFlag(argv.flags, ["no-open"], false)) config.harness.open = false;
  if (getBooleanFlag(argv.flags, ["no-baseline"], false)) config.includeBaseline = false;
  const routes = getRepeatedFlag(argv.flags, ["route", "r"]);
  if (routes.length) config.routes = routes;
}
