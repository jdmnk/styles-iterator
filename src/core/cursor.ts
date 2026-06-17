import * as path from "node:path";
import type { CommandResult, NormalizedConfig, Variant } from "../types.js";
import { renderShellValue, runCommandVector, runShellCommand, shellQuote } from "../utils/command.js";
import { sleep } from "../utils/time.js";
import { renderTemplate, renderTemplateList } from "../utils/template.js";

export class CursorCommandError extends Error {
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
    this.name = "CursorCommandError";
  }
}

export class CursorRunner {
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
      model: this.config.cursor.model,
      outputFormat: this.config.cursor.outputFormat,
      variantId: input.variant.id,
      variantName: input.variant.name,
      sessionId: input.sessionId,
      port: input.variant.port,
    };
    const logPath = path.join(input.logDir, `${input.variant.id}.cursor.log`);
    const cwd = input.cwd ?? input.variant.worktreePath;

    if (this.config.cursor.command) {
      const command = renderTemplate(this.config.cursor.command, Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, renderShellValue(value)])));
      const result = await runCursorWithRetry(async () => {
        await waitForCursorLaunchSlot();
        return await runShellCommand(command, {
          cwd,
          env: this.config.cursor.env,
          timeoutMs: this.config.cursor.timeoutMs,
          logPath,
          onSpawn: input.onSpawn,
          onExit: input.onExit,
        });
      });
      if (result.exitCode !== 0) throwCursorError(result.command, result.exitCode, result.timedOut, result.stderr || result.stdout);
      return;
    }

    const args = renderTemplateList(this.config.cursor.args ?? [], vars);
    const result = await runCursorWithRetry(async () => {
      await waitForCursorLaunchSlot();
      return await runCommandVector(this.config.cursor.bin, args, {
        cwd,
        env: this.config.cursor.env,
        timeoutMs: this.config.cursor.timeoutMs,
        logPath,
        onSpawn: input.onSpawn,
        onExit: input.onExit,
      });
    });
    if (result.exitCode !== 0) throwCursorError([this.config.cursor.bin, ...args.map(shellQuote)].join(" "), result.exitCode, result.timedOut, result.stderr || result.stdout);
  }
}

let cursorLaunchQueue: Promise<void> = Promise.resolve();
let nextCursorLaunchAt = 0;

async function waitForCursorLaunchSlot(): Promise<void> {
  const queued = cursorLaunchQueue.catch(() => undefined).then(async () => {
    const waitMs = Math.max(0, nextCursorLaunchAt - Date.now());
    if (waitMs > 0) await sleep(waitMs);
    nextCursorLaunchAt = Date.now() + cursorLaunchStaggerMs();
  });
  cursorLaunchQueue = queued;
  await queued;
}

function cursorLaunchStaggerMs(): number {
  const raw = Number(process.env.STYLES_ITERATOR_CURSOR_LAUNCH_STAGGER_MS);
  if (Number.isFinite(raw) && raw >= 0) return Math.floor(raw);
  return 1_500;
}

async function runCursorWithRetry(run: () => Promise<CommandResult>): Promise<CommandResult> {
  const first = await run();
  if (!isCursorConfigRace(first)) return first;
  await sleep(2_000);
  return await run();
}

function isCursorConfigRace(result: CommandResult): boolean {
  if (result.exitCode === 0 || result.timedOut) return false;
  const output = `${result.stderr}\n${result.stdout}`;
  return isCursorConfigRaceOutput(output);
}

function isCursorConfigRaceOutput(output: string): boolean {
  return /ENOENT/.test(output) && /cli-config\.json\.tmp/.test(output) && /cli-config\.json/.test(output);
}

function throwCursorError(command: string, exitCode: number | null, timedOut: boolean, output: string): never {
  const tail = output.length > 4000 ? output.slice(output.length - 4000) : output;
  const trustHint = /Workspace Trust Required/i.test(output)
    ? "Cursor Agent asked for workspace trust. Add --trust to cursor.args or cursor.command for non-interactive styles-iterator runs."
    : undefined;
  const cursorConfigRaceHint = isCursorConfigRaceOutput(output)
    ? "Cursor Agent hit a shared ~/.cursor/cli-config.json race. styles-iterator already retried once; increase STYLES_ITERATOR_CURSOR_LAUNCH_STAGGER_MS or lower concurrency if it persists."
    : undefined;
  const interrupted = exitCode === 130 || exitCode === 143 || /\bSIG(INT|TERM|HUP)\b/i.test(output);
  const message = [
    interrupted ? "Cursor command interrupted." : timedOut ? "Cursor command timed out." : `Cursor command failed with exit code ${exitCode}.`,
    "See the variant cursor log for full output.",
    trustHint,
    cursorConfigRaceHint,
  ].filter(Boolean).join("\n");
  throw new CursorCommandError(message, {
    command,
    exitCode,
    timedOut,
    outputTail: tail.trim(),
  });
}

export function formatCursorErrorForDebug(error: CursorCommandError): string {
  return [
    error.message,
    error.details.command,
    error.details.outputTail,
  ].filter(Boolean).join("\n");
}

export function isInterruptedCursorError(error: unknown): boolean {
  return error instanceof CursorCommandError && (error.details.exitCode === 130 || error.details.exitCode === 143);
}
