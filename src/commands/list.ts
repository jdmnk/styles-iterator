import type { ParsedArgv } from "../utils/args.js";
import { getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { findGitRoot } from "../core/git.js";
import { loadSession } from "../core/session.js";

export async function listCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const session = await loadSession(repoRoot, getStringFlag(argv.flags, ["session", "s"]));
  log.info(`session ${session.id}`);
  log.info(`base ${session.baseBranch} @ ${session.baseCommit.slice(0, 8)}`);
  if (session.harnessUrl) log.info(`harness ${session.harnessUrl}`);
  if (session.baseline) log.info(`${pad(session.baseline.id, 34)} ${pad(session.baseline.status, 10)} ${session.baseline.url}`);
  for (const variant of session.variants) {
    const commit = variant.commitSha ? variant.commitSha.slice(0, 8) : "--------";
    const error = variant.error ? ` ${firstLine(variant.error)}` : "";
    log.info(`${pad(variant.id, 34)} ${pad(variant.status, 10)} ${commit} ${variant.url}${error}`);
  }
}

function pad(value: string, width: number): string {
  return value.length >= width ? value : value + " ".repeat(width - value.length);
}

function firstLine(value: string): string {
  return value.split("\n")[0] ?? value;
}
