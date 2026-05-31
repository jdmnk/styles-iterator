import type { ParsedArgv } from "../utils/args.js";
import { getStringFlag } from "../utils/args.js";
import { findGitRoot, showDiff } from "../core/git.js";
import { findVariant, loadSession } from "../core/session.js";

export async function diffCommand(argv: ParsedArgv): Promise<void> {
  const variantId = argv.positionals[0];
  if (!variantId) throw new Error("Usage: styles-iterator diff <variant-id> [--session <id>]");
  const repoRoot = await findGitRoot(process.cwd());
  const session = await loadSession(repoRoot, getStringFlag(argv.flags, ["session", "s"]));
  const variant = findVariant(session, variantId);
  const ref = variant.commitSha || variant.branchName;
  const diff = await showDiff(repoRoot, session.baseCommit, ref);
  process.stdout.write(diff || `No committed diff for ${variant.id}.\n`);
}
