import type { ParsedArgv } from "../utils/args.js";
import { getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { findGitRoot } from "../core/git.js";
import { loadSession } from "../core/session.js";

export async function listCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const session = await loadSession(repoRoot, getStringFlag(argv.flags, ["session", "s"]));
  log.info(`session ${log.value(session.id)}`);
  log.info(`base ${log.value(session.baseBranch)} @ ${log.muted(session.baseCommit.slice(0, 8))}`);
  if (session.harnessUrl) log.info(`harness ${log.url(session.harnessUrl)}`);
  if (session.baseline) log.info(`${log.value(pad(session.baseline.id, 34))} ${padStatus(session.baseline.status, log)} ${log.url(session.baseline.url)}`);
  for (const variant of session.variants) {
    const commit = variant.commitSha ? variant.commitSha.slice(0, 8) : "--------";
    const error = variant.error ? ` ${log.bad(firstLine(variant.error))}` : "";
    log.info(`${log.value(pad(variant.id, 34))} ${padStatus(variant.status, log)} ${log.muted(commit)} ${log.url(variant.url)}${error}`);
  }
}

function pad(value: string, width: number): string {
  return value.length >= width ? value : value + " ".repeat(width - value.length);
}

function firstLine(value: string): string {
  return value.split("\n")[0] ?? value;
}

function padStatus(value: string, log: Logger): string {
  return log.status(pad(value, 10));
}
