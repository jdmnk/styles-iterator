import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { cleanupSession } from "../core/cleanup.js";
import { findGitRoot } from "../core/git.js";
import { loadSession } from "../core/session.js";

export async function cleanupCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const sessionId = argv.positionals[0] ?? getStringFlag(argv.flags, ["session", "s"]);
  const session = await loadSession(repoRoot, sessionId);
  await cleanupSession({
    manifest: session,
    deleteBranches: getBooleanFlag(argv.flags, ["delete-branches"], false),
    purgeState: getBooleanFlag(argv.flags, ["purge"], false),
  });
  log.info(`${log.ok("Cleaned up session")} ${log.value(session.id)}`);
}
