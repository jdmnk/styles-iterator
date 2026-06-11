import type { AcceptStrategy } from "../types.js";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { acceptVariant } from "../core/accept.js";
import { cleanupSession } from "../core/cleanup.js";
import { findGitRoot } from "../core/git.js";
import { loadSession } from "../core/session.js";

export async function acceptCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const variantId = argv.positionals[0];
  if (!variantId) throw new Error("Usage: styles-iterator accept <variant-id> [--strategy cherry-pick|squash|apply] [--session <id>]");
  const repoRoot = await findGitRoot(process.cwd());
  const session = await loadSession(repoRoot, getStringFlag(argv.flags, ["session", "s"]));
  const strategy = (getStringFlag(argv.flags, ["strategy"], "cherry-pick") ?? "cherry-pick") as AcceptStrategy;
  if (!isAcceptStrategy(strategy)) throw new Error(`Unknown strategy: ${strategy}`);
  const message = await acceptVariant({
    repoRoot,
    manifest: session,
    variantId,
    strategy,
    allowDirty: getBooleanFlag(argv.flags, ["allow-dirty"], false),
  });
  log.info(log.ok(message));

  if (getBooleanFlag(argv.flags, ["cleanup"], false)) {
    await cleanupSession({
      manifest: session,
      deleteBranches: getBooleanFlag(argv.flags, ["delete-branches"], false),
      purgeState: getBooleanFlag(argv.flags, ["purge"], false),
    });
    log.info(log.ok("Cleaned up session."));
  }
}

function isAcceptStrategy(value: string): value is AcceptStrategy {
  return value === "cherry-pick" || value === "squash" || value === "apply";
}
