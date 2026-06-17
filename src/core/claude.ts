import * as path from "node:path";
import type { CommandResult, NormalizedConfig, Variant } from "../types.js";
import { renderShellValue, runCommandVector, runShellCommand, shellQuote } from "../utils/command.js";
import { renderTemplate, renderTemplateList } from "../utils/template.js";

export class ClaudeCommandError extends Error {
  constructor(
    message: string,
    readonly details: {
      command: string;
      exitCode: number | null;
      timedOut: boolean;
      outputTail: string;
    },
  ) {
    super(message);
    this.name = "ClaudeCommandError";
  }
}

export class ClaudeRunner {
  constructor(private readonly config: NormalizedConfig) {}

  async runVariant(input: {
    variant: Variant;
    sessionId: string;
    logDir: string;
    cwd?: string;
    prompt?: string;
    onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
    onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  }): Promise<void> {
    const vars = {
      prompt: input.prompt ?? input.variant.prompt,
      model: this.config.claude.model,
      outputFormat: this.config.claude.outputFormat,
      permissionMode: this.config.claude.permissionMode,
      variantId: input.variant.id,
      variantName: input.variant.name,
      sessionId: input.sessionId,
      port: input.variant.port,
    };
    const logPath = path.join(input.logDir, `${input.variant.id}.claude.log`);
    const cwd = input.cwd ?? input.variant.worktreePath;

    if (this.config.claude.command) {
      const command = renderTemplate(this.config.claude.command, Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, renderShellValue(value)])));
      const result = await runShellCommand(command, {
        cwd,
        env: this.config.claude.env,
        timeoutMs: this.config.claude.timeoutMs,
        logPath,
        onSpawn: input.onSpawn,
        onExit: input.onExit,
      });
      if (result.exitCode !== 0) throwClaudeError(result);
      return;
    }

    const args = renderTemplateList(this.config.claude.args ?? [], vars);
    const result = await runCommandVector(this.config.claude.bin, args, {
      cwd,
      env: this.config.claude.env,
      timeoutMs: this.config.claude.timeoutMs,
      logPath,
      onSpawn: input.onSpawn,
      onExit: input.onExit,
    });
    if (result.exitCode !== 0) throwClaudeError(result, [this.config.claude.bin, ...args.map(shellQuote)].join(" "));
  }
}

function throwClaudeError(result: CommandResult, command = result.command): never {
  const output = result.stderr || result.stdout;
  const tail = output.length > 4000 ? output.slice(output.length - 4000) : output;
  const authHint = /not logged in|please run|login|authenticate|api key|unauthorized/i.test(output)
    ? "Claude Code CLI needs authentication. Run `claude` once to sign in, or set ANTHROPIC_API_KEY for non-interactive environments."
    : undefined;
  const interrupted = result.exitCode === 130 || result.exitCode === 143 || /\bSIG(INT|TERM|HUP)\b/i.test(output);
  const message = [
    interrupted ? "Claude command interrupted." : result.timedOut ? "Claude command timed out." : `Claude command failed with exit code ${result.exitCode}.`,
    "See the variant claude log for full output.",
    authHint,
  ].filter(Boolean).join("\n");
  throw new ClaudeCommandError(message, {
    command,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
    outputTail: tail.trim(),
  });
}

export function formatClaudeErrorForDebug(error: ClaudeCommandError): string {
  return [
    error.message,
    error.details.command,
    error.details.outputTail,
  ].filter(Boolean).join("\n");
}

export function isInterruptedClaudeError(error: unknown): boolean {
  return error instanceof ClaudeCommandError && (error.details.exitCode === 130 || error.details.exitCode === 143);
}
