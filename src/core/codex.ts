import * as path from "node:path";
import type { CommandResult, NormalizedConfig, Variant } from "../types.js";
import { renderShellValue, runCommandVector, runShellCommand, shellQuote } from "../utils/command.js";
import { renderTemplate, renderTemplateList } from "../utils/template.js";

export class CodexCommandError extends Error {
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
    this.name = "CodexCommandError";
  }
}

export class CodexRunner {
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
      model: this.config.codex.model,
      reasoningEffort: this.config.codex.reasoningEffort,
      sandbox: this.config.codex.sandbox,
      approvalPolicy: this.config.codex.approvalPolicy,
      variantId: input.variant.id,
      variantName: input.variant.name,
      sessionId: input.sessionId,
      port: input.variant.port,
    };
    const logPath = path.join(input.logDir, `${input.variant.id}.codex.log`);
    const cwd = input.cwd ?? input.variant.worktreePath;

    if (this.config.codex.command) {
      const command = renderTemplate(this.config.codex.command, Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, renderShellValue(value)])));
      const result = await runShellCommand(command, {
        cwd,
        env: this.config.codex.env,
        timeoutMs: this.config.codex.timeoutMs,
        logPath,
        onSpawn: input.onSpawn,
        onExit: input.onExit,
      });
      if (result.exitCode !== 0) throwCodexError(result);
      return;
    }

    const args = renderTemplateList(this.config.codex.args ?? [], vars);
    const result = await runCommandVector(this.config.codex.bin, args, {
      cwd,
      env: this.config.codex.env,
      timeoutMs: this.config.codex.timeoutMs,
      logPath,
      onSpawn: input.onSpawn,
      onExit: input.onExit,
    });
    if (result.exitCode !== 0) throwCodexError(result, [this.config.codex.bin, ...args.map(shellQuote)].join(" "));
  }
}

function throwCodexError(result: CommandResult, command = result.command): never {
  const output = result.stderr || result.stdout;
  const tail = output.length > 4000 ? output.slice(output.length - 4000) : output;
  const authHint = /not logged in|login|auth|api key/i.test(output)
    ? "Codex CLI needs authentication. Run `codex login` once, or configure API-key auth for non-interactive environments."
    : undefined;
  const interrupted = result.exitCode === 130 || result.exitCode === 143 || /\bSIG(INT|TERM|HUP)\b/i.test(output);
  const message = [
    interrupted ? "Codex command interrupted." : result.timedOut ? "Codex command timed out." : `Codex command failed with exit code ${result.exitCode}.`,
    "See the variant codex log for full output.",
    authHint,
  ].filter(Boolean).join("\n");
  throw new CodexCommandError(message, {
    command,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
    outputTail: tail.trim(),
  });
}

export function formatCodexErrorForDebug(error: CodexCommandError): string {
  return [
    error.message,
    error.details.command,
    error.details.outputTail,
  ].filter(Boolean).join("\n");
}

export function isInterruptedCodexError(error: unknown): boolean {
  return error instanceof CodexCommandError && (error.details.exitCode === 130 || error.details.exitCode === 143);
}
