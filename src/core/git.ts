import * as fs from "node:fs/promises";
import * as path from "node:path";
import { runShellCommand, shellQuote } from "../utils/command.js";
import { ensureDir, pathExists, readTextIfExists } from "../utils/fs.js";

export async function runGit(cwd: string, args: string[], options: { timeoutMs?: number; input?: string; trim?: boolean } = {}): Promise<string> {
  const command = ["git", ...args.map(shellQuote)].join(" ");
  const result = await runShellCommand(command, { cwd, timeoutMs: options.timeoutMs ?? 120_000, input: options.input });
  if (result.exitCode !== 0) {
    throw new Error([`Git command failed: ${command}`, result.stderr.trim(), result.stdout.trim()].filter(Boolean).join("\n"));
  }
  // Porcelain status lines carry a significant leading column (a space for unstaged
  // changes); callers can opt out of trimming so that column is not eaten.
  return options.trim === false ? result.stdout : result.stdout.trim();
}

export async function findGitRoot(cwd: string): Promise<string> {
  return await runGit(cwd, ["rev-parse", "--show-toplevel"]);
}

export async function getRepoName(repoRoot: string): Promise<string> {
  const remote = await runGit(repoRoot, ["config", "--get", "remote.origin.url"]).catch(() => "");
  if (remote) {
    const withoutGit = remote.replace(/\.git$/, "");
    const last = withoutGit.split(/[/:]/).filter(Boolean).at(-1);
    if (last) return last;
  }
  return path.basename(repoRoot);
}

export async function getHeadCommit(repoRoot: string): Promise<string> {
  return await runGit(repoRoot, ["rev-parse", "HEAD"]);
}

export async function getCurrentBranch(repoRoot: string): Promise<string> {
  const branch = await runGit(repoRoot, ["branch", "--show-current"]).catch(() => "");
  return branch || "HEAD";
}

export async function getStatusPorcelain(repoRoot: string, options: { excludePaths?: string[] } = {}): Promise<string> {
  const args = ["status", "--porcelain=v1", "--untracked-files=all"];
  const excludes = gitRelativePaths(repoRoot, options.excludePaths ?? []);
  if (excludes.length) {
    args.push("--", ".", ...excludes.map((item) => `:(exclude)${item}`));
  }
  return await runGit(repoRoot, args, { trim: false });
}

export async function ensureCleanWorktree(repoRoot: string, options: { ignorePaths?: string[] } = {}): Promise<void> {
  const status = await getStatusPorcelain(repoRoot, { excludePaths: options.ignorePaths });
  if (status.trim()) {
    throw new Error([
      "Working tree has uncommitted changes.",
      "Commit/stash them, or pass --allow-dirty to run anyway.",
      "",
      status,
    ].join("\n"));
  }
}

function gitRelativePaths(repoRoot: string, paths: string[]): string[] {
  return paths
    .map((item) => {
      const relative = path.relative(repoRoot, path.isAbsolute(item) ? item : path.resolve(repoRoot, item));
      if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return undefined;
      return relative.split(path.sep).join("/");
    })
    .filter((item): item is string => Boolean(item));
}

export async function ensureLocalGitExclude(repoRoot: string): Promise<void> {
  const excludePath = await runGit(repoRoot, ["rev-parse", "--path-format=absolute", "--git-path", "info/exclude"]);
  await ensureDir(path.dirname(excludePath));
  const existing = await readTextIfExists(excludePath);
  if (existing?.includes(".styles-iterator/")) return;
  await fs.appendFile(excludePath, `${existing?.endsWith("\n") || !existing ? "" : "\n"}.styles-iterator/\n`, "utf8");
}

export async function createWorktree(repoRoot: string, worktreePath: string, branchName: string, baseCommit: string): Promise<void> {
  await ensureDir(path.dirname(worktreePath));
  await runGit(repoRoot, ["worktree", "add", "-b", branchName, worktreePath, baseCommit], { timeoutMs: 180_000 });
}

export async function removeWorktree(repoRoot: string, worktreePath: string): Promise<void> {
  if (!(await pathExists(worktreePath))) return;
  await runGit(repoRoot, ["worktree", "remove", "--force", worktreePath], { timeoutMs: 120_000 }).catch(async () => {
    await fs.rm(worktreePath, { recursive: true, force: true });
    await runGit(repoRoot, ["worktree", "prune"]).catch(() => undefined);
  });
}

export async function deleteBranch(repoRoot: string, branchName: string): Promise<void> {
  await runGit(repoRoot, ["branch", "-D", branchName]).catch(() => undefined);
}

export async function changedFiles(cwd: string): Promise<string[]> {
  const status = await getStatusPorcelain(cwd);
  return parsePorcelainFiles(status);
}

export async function hasChanges(cwd: string): Promise<boolean> {
  return (await changedFiles(cwd)).length > 0;
}

export async function stageAll(cwd: string): Promise<void> {
  await runGit(cwd, ["add", "-A"]);
}

export async function resetHard(cwd: string, ref: string): Promise<void> {
  await runGit(cwd, ["reset", "--hard", ref], { timeoutMs: 120_000 });
}

export async function resetSoft(cwd: string, ref: string): Promise<void> {
  await runGit(cwd, ["reset", "--soft", ref], { timeoutMs: 120_000 });
}

export async function cleanUntracked(cwd: string): Promise<void> {
  await runGit(cwd, ["clean", "-fd"], { timeoutMs: 120_000 });
}

export async function stagedDiffStat(cwd: string): Promise<string> {
  return await runGit(cwd, ["diff", "--cached", "--stat"]).catch(() => "");
}

export async function stagedChangedFiles(cwd: string): Promise<string[]> {
  const output = await runGit(cwd, ["diff", "--cached", "--name-only"]).catch(() => "");
  return output.split("\n").map((line) => line.trim()).filter(Boolean);
}

export async function commitStaged(cwd: string, message: string): Promise<string> {
  await runGit(cwd, ["-c", "user.name=styles-iterator", "-c", "user.email=styles-iterator@local", "commit", "-m", message], { timeoutMs: 120_000 });
  return await runGit(cwd, ["rev-parse", "HEAD"]);
}

export async function cherryPick(repoRoot: string, commitSha: string): Promise<void> {
  await runGit(repoRoot, ["cherry-pick", commitSha], { timeoutMs: 180_000 });
}

export async function squashMerge(repoRoot: string, branchName: string): Promise<void> {
  await runGit(repoRoot, ["merge", "--squash", branchName], { timeoutMs: 180_000 });
}

export async function applyCommitDiff(repoRoot: string, baseCommit: string, commitSha: string): Promise<void> {
  const command = `git diff ${shellQuote(baseCommit)} ${shellQuote(commitSha)} | git apply -3`;
  const result = await runShellCommand(command, { cwd: repoRoot, timeoutMs: 180_000 });
  if (result.exitCode !== 0) {
    throw new Error(["Failed to apply variant patch.", result.stderr.trim(), result.stdout.trim()].filter(Boolean).join("\n"));
  }
}

export async function showDiff(repoRoot: string, baseCommit: string, ref: string): Promise<string> {
  return await runGit(repoRoot, ["diff", `${baseCommit}..${ref}`], { timeoutMs: 120_000 });
}

export async function branchExists(repoRoot: string, branchName: string): Promise<boolean> {
  return await runGit(repoRoot, ["show-ref", "--verify", `refs/heads/${branchName}`])
    .then(() => true)
    .catch(() => false);
}

function parsePorcelainFiles(status: string): string[] {
  const files: string[] = [];
  for (const line of status.split("\n")) {
    if (!line.trim()) continue;
    const raw = line.slice(3).trim();
    if (!raw) continue;
    const arrowIndex = raw.indexOf(" -> ");
    files.push(arrowIndex === -1 ? raw : raw.slice(arrowIndex + 4));
  }
  return files;
}
