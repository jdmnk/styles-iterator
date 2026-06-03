import * as path from "node:path";
import type { NormalizedConfig, Variant } from "../types.js";
import { renderShellValue, runCommandVector, runShellCommand, shellQuote } from "../utils/command.js";
import { renderTemplate, renderTemplateList } from "../utils/template.js";

export class CursorRunner {
  constructor(private readonly config: NormalizedConfig) {}

  async runVariant(input: { variant: Variant; sessionId: string; logDir: string }): Promise<void> {
    const vars = {
      prompt: input.variant.prompt,
      model: this.config.cursor.model,
      outputFormat: this.config.cursor.outputFormat,
      variantId: input.variant.id,
      variantName: input.variant.name,
      sessionId: input.sessionId,
      port: input.variant.port,
    };
    const logPath = path.join(input.logDir, `${input.variant.id}.cursor.log`);

    if (this.config.cursor.command) {
      const command = renderTemplate(this.config.cursor.command, Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, renderShellValue(value)])));
      const result = await runShellCommand(command, {
        cwd: input.variant.worktreePath,
        env: this.config.cursor.env,
        timeoutMs: this.config.cursor.timeoutMs,
        logPath,
      });
      if (result.exitCode !== 0) throwCursorError(result.command, result.exitCode, result.timedOut, result.stderr || result.stdout);
      return;
    }

    const args = renderTemplateList(this.config.cursor.args ?? [], vars);
    const result = await runCommandVector(this.config.cursor.bin, args, {
      cwd: input.variant.worktreePath,
      env: this.config.cursor.env,
      timeoutMs: this.config.cursor.timeoutMs,
      logPath,
    });
    if (result.exitCode !== 0) throwCursorError([this.config.cursor.bin, ...args.map(shellQuote)].join(" "), result.exitCode, result.timedOut, result.stderr || result.stdout);
  }
}

function throwCursorError(command: string, exitCode: number | null, timedOut: boolean, output: string): never {
  const tail = output.length > 4000 ? output.slice(output.length - 4000) : output;
  const trustHint = /Workspace Trust Required/i.test(output)
    ? "Cursor Agent asked for workspace trust. Add --trust to cursor.args or cursor.command for non-interactive styles-iterator runs."
    : undefined;
  throw new Error([
    timedOut ? "Cursor command timed out." : `Cursor command failed with exit code ${exitCode}.`,
    trustHint,
    command,
    tail.trim(),
  ].filter(Boolean).join("\n"));
}
