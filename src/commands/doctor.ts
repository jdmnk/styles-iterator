import type { ParsedArgv } from "../utils/args.js";
import { getStringFlag } from "../utils/args.js";
import { loadRuntimeContext } from "../config.js";
import { findGitRoot, getCurrentBranch, getHeadCommit, getStatusPorcelain, runGit } from "../core/git.js";
import { runCommandVector, runShellCommand } from "../utils/command.js";
import { Logger } from "../utils/logger.js";

export async function doctorCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const context = await loadRuntimeContext(repoRoot, getStringFlag(argv.flags, ["config", "c"]), process.cwd());

  log.info(`repo: ${repoRoot}`);
  log.info(`branch: ${await getCurrentBranch(repoRoot)}`);
  log.info(`head: ${(await getHeadCommit(repoRoot)).slice(0, 12)}`);
  log.info(`config: ${context.configPath ?? "defaults"}`);
  if (context.projectRelativePath) log.info(`project: ${context.projectRelativePath}`);
  log.info(`agent: ${context.config.agent}`);
  if (context.config.agent === "codex") {
    log.info(`codex model: ${context.config.codex.model}`);
    log.info(`codex reasoning: ${context.config.codex.reasoningEffort}`);
  } else {
    log.info(`cursor model: ${context.config.cursor.model}`);
  }
  log.info(`variants: ${context.config.count}, concurrency: ${context.config.concurrency}`);

  const gitVersion = await runGit(repoRoot, ["--version"]).catch((error) => String(error));
  log.info(gitVersion);

  const status = await getStatusPorcelain(repoRoot);
  log.info(status.trim() ? "worktree: dirty" : "worktree: clean");

  if (context.config.agent === "codex") {
    if (context.config.codex.command) {
      const result = await runShellCommand(`${context.config.codex.command.split(" ")[0]} --version`, { cwd: repoRoot, timeoutMs: 15_000 });
      log.info(`codex command check: ${result.exitCode === 0 ? "ok" : "failed"}`);
      if (result.stdout.trim()) log.info(result.stdout.trim());
      if (result.stderr.trim()) log.info(result.stderr.trim());
      return;
    }

    const result = await runCommandVector(context.config.codex.bin, ["--version"], { cwd: repoRoot, timeoutMs: 15_000 });
    log.info(`codex binary: ${context.config.codex.bin} ${result.exitCode === 0 ? "ok" : "failed"}`);
    if (result.stdout.trim()) log.info(result.stdout.trim());
    if (result.stderr.trim()) log.info(result.stderr.trim());
    return;
  }

  if (context.config.cursor.command) {
    const result = await runShellCommand(`${context.config.cursor.command.split(" ")[0]} --version`, { cwd: repoRoot, timeoutMs: 15_000 });
    log.info(`cursor command check: ${result.exitCode === 0 ? "ok" : "failed"}`);
    if (result.stdout.trim()) log.info(result.stdout.trim());
    if (result.stderr.trim()) log.info(result.stderr.trim());
    return;
  }

  const result = await runCommandVector(context.config.cursor.bin, ["--version"], { cwd: repoRoot, timeoutMs: 15_000 });
  log.info(`cursor binary: ${context.config.cursor.bin} ${result.exitCode === 0 ? "ok" : "failed"}`);
  if (result.stdout.trim()) log.info(result.stdout.trim());
  if (result.stderr.trim()) log.info(result.stderr.trim());
}
