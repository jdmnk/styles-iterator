import * as path from "node:path";
import type { NormalizedConfig, VariantCheckResult } from "../types.js";
import { runShellCommand, tail } from "../utils/command.js";
import { renderTemplate } from "../utils/template.js";

export async function runChecks(input: {
  cwd: string;
  variantId: string;
  sessionId: string;
  port: number;
  config: NormalizedConfig;
  logDir: string;
  onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
}): Promise<VariantCheckResult[]> {
  const checks: VariantCheckResult[] = [];
  for (const commandTemplate of input.config.checks.commands) {
    const command = renderTemplate(commandTemplate, {
      variantId: input.variantId,
      sessionId: input.sessionId,
      port: input.port,
    });
    const result = await runShellCommand(command, {
      cwd: input.cwd,
      timeoutMs: input.config.checks.timeoutMs,
      logPath: path.join(input.logDir, `${input.variantId}.check.${checks.length + 1}.log`),
      onSpawn: input.onSpawn,
      onExit: input.onExit,
    });
    const status = result.exitCode === 0 ? "passed" : "failed";
    checks.push({
      command,
      status,
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      stdoutTail: tail(result.stdout),
      stderrTail: tail(result.stderr),
    });
    if (status === "failed" && !input.config.checks.allowFailure) break;
  }
  return checks;
}
