import type { ParsedArgv } from "../utils/args.js";
import { getStringFlag } from "../utils/args.js";
import { loadRuntimeContext } from "../config.js";
import { findGitRoot, getCurrentBranch, getHeadCommit, getStatusPorcelain, runGit } from "../core/git.js";
import { runCommandVector, runShellCommand } from "../utils/command.js";
import { Logger } from "../utils/logger.js";

export async function doctorCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const repoRoot = await findGitRoot(process.cwd());
  const context = await loadRuntimeContext(repoRoot, getStringFlag(argv.flags, ["config", "c"]), process.cwd());

  log.info(`repo: ${log.path(repoRoot)}`);
  log.info(`branch: ${log.value(await getCurrentBranch(repoRoot))}`);
  log.info(`head: ${log.muted((await getHeadCommit(repoRoot)).slice(0, 12))}`);
  log.info(`config: ${context.configPath ? log.path(context.configPath) : log.muted("defaults")}`);
  if (context.projectRelativePath) log.info(`project: ${log.path(context.projectRelativePath)}`);
  log.info(`agent: ${log.value(context.config.agent)}`);
  if (context.config.agent === "codex") {
    log.info(`codex model: ${log.value(context.config.codex.model)}`);
    log.info(`codex reasoning: ${log.value(context.config.codex.reasoningEffort)}`);
  } else if (context.config.agent === "claude") {
    log.info(`claude model: ${log.value(context.config.claude.model)}`);
    log.info(`claude permission mode: ${log.value(context.config.claude.permissionMode)}`);
  } else {
    log.info(`cursor model: ${log.value(context.config.cursor.model)}`);
  }
  log.info(`variants: ${log.value(String(context.config.count))}, concurrency: ${log.value(String(context.config.concurrency))}`);

  const gitVersion = await runGit(repoRoot, ["--version"]).catch((error) => String(error));
  log.info(gitVersion);

  const status = await getStatusPorcelain(repoRoot);
  log.info(`worktree: ${log.status(status.trim() ? "dirty" : "clean")}`);

  const agent = context.config.agent;
  const agentConfig = agent === "codex" ? context.config.codex : agent === "claude" ? context.config.claude : context.config.cursor;

  if (agentConfig.command) {
    const result = await runShellCommand(`${agentConfig.command.split(" ")[0]} --version`, { cwd: repoRoot, timeoutMs: 15_000 });
    log.info(`${agent} command check: ${log.status(result.exitCode === 0 ? "ok" : "failed")}`);
    if (result.stdout.trim()) log.info(result.stdout.trim());
    if (result.stderr.trim()) log.info(result.stderr.trim());
    return;
  }

  const result = await runCommandVector(agentConfig.bin, ["--version"], { cwd: repoRoot, timeoutMs: 15_000 });
  log.info(`${agent} binary: ${log.value(agentConfig.bin)} ${log.status(result.exitCode === 0 ? "ok" : "failed")}`);
  if (result.stdout.trim()) log.info(result.stdout.trim());
  if (result.stderr.trim()) log.info(result.stderr.trim());
}
