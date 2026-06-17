import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { cleanupAllSessions, cleanupSession } from "../core/cleanup.js";
import { findGitRoot } from "../core/git.js";
import { loadSession } from "../core/session.js";

export async function cleanupCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const deleteBranches = getBooleanFlag(argv.flags, ["delete-branches"], false);
  const purgeState = getBooleanFlag(argv.flags, ["purge"], false);

  if (getBooleanFlag(argv.flags, ["all"], false)) {
    const { sessions } = await cleanupAllSessions({ repoRoot, deleteBranches, purgeState });
    log.info(`${log.ok("Cleaned up")} ${log.value(String(sessions))} session${sessions === 1 ? "" : "s"}.`);
    if (purgeState) log.info("Removed all styles-iterator state from this repository.");
    return;
  }

  const sessionId = argv.positionals[0] ?? getStringFlag(argv.flags, ["session", "s"]);
  const session = await loadSession(repoRoot, sessionId);
  await cleanupSession({ manifest: session, deleteBranches, purgeState });
  log.info(`${log.ok("Cleaned up session")} ${log.value(session.id)}`);
}
