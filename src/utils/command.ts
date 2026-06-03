import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { CommandResult } from "../types.js";
import { ensureDir } from "./fs.js";
import { terminateProcess } from "./process.js";

export interface RunCommandOptions {
  cwd: string;
  env?: Record<string, string | undefined>;
  timeoutMs?: number;
  logPath?: string;
  shell?: boolean;
  input?: string;
  detached?: boolean;
  onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
}

const commandPids = new Set<number>();

export async function runShellCommand(command: string, options: RunCommandOptions): Promise<CommandResult> {
  const started = Date.now();
  let stdout = "";
  let stderr = "";
  let timedOut = false;
  let logFileReady = false;

  if (options.logPath) {
    await ensureDir(path.dirname(options.logPath));
    await fs.writeFile(options.logPath, `# ${command}\n# cwd: ${options.cwd}\n\n`, "utf8");
    logFileReady = true;
  }

  return await new Promise<CommandResult>((resolve) => {
    const detached = options.detached ?? process.platform !== "win32";
    const child = spawn(command, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      shell: options.shell ?? true,
      stdio: [options.input ? "pipe" : "ignore", "pipe", "pipe"],
      detached,
    });
    if (child.pid) commandPids.add(child.pid);
    if (child.pid) void options.onSpawn?.({ pid: child.pid, command, cwd: options.cwd, logPath: options.logPath });

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (options.timeoutMs && options.timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        if (child.pid) void terminateProcess(child.pid);
      }, options.timeoutMs);
    }

    if (options.input && child.stdin) {
      child.stdin.write(options.input);
      child.stdin.end();
    }

    const appendLog = async (chunk: string): Promise<void> => {
      if (!logFileReady || !options.logPath) return;
      try {
        await fs.appendFile(options.logPath, chunk, "utf8");
      } catch {
        // Logs are best effort.
      }
    };

    child.stdout?.on("data", (buffer: unknown) => {
      const chunk = String(buffer);
      stdout += chunk;
      void appendLog(chunk);
    });

    child.stderr?.on("data", (buffer: unknown) => {
      const chunk = String(buffer);
      stderr += chunk;
      void appendLog(chunk);
    });

    child.on("error", (error: Error) => {
      stderr += `${error.message}\n`;
      if (child.pid) commandPids.delete(child.pid);
      if (child.pid) void options.onExit?.({ pid: child.pid, command, cwd: options.cwd, logPath: options.logPath });
    });

    child.on("close", (exitCode: number | null, signal: string | null) => {
      if (timer) clearTimeout(timer);
      if (child.pid) commandPids.delete(child.pid);
      if (child.pid) void options.onExit?.({ pid: child.pid, command, cwd: options.cwd, logPath: options.logPath });
      resolve({
        command,
        cwd: options.cwd,
        exitCode,
        signal,
        stdout,
        stderr,
        durationMs: Date.now() - started,
        timedOut,
      });
    });
  });
}

export async function runCommandVector(bin: string, args: string[], options: RunCommandOptions): Promise<CommandResult> {
  const started = Date.now();
  const printable = [bin, ...args.map(shellQuote)].join(" ");
  let stdout = "";
  let stderr = "";
  let timedOut = false;
  let logFileReady = false;

  if (options.logPath) {
    await ensureDir(path.dirname(options.logPath));
    await fs.writeFile(options.logPath, `# ${printable}\n# cwd: ${options.cwd}\n\n`, "utf8");
    logFileReady = true;
  }

  return await new Promise<CommandResult>((resolve) => {
    const detached = options.detached ?? process.platform !== "win32";
    const child = spawn(bin, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      shell: false,
      stdio: [options.input ? "pipe" : "ignore", "pipe", "pipe"],
      detached,
    });
    if (child.pid) commandPids.add(child.pid);
    if (child.pid) void options.onSpawn?.({ pid: child.pid, command: printable, cwd: options.cwd, logPath: options.logPath });

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (options.timeoutMs && options.timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        if (child.pid) void terminateProcess(child.pid);
      }, options.timeoutMs);
    }

    if (options.input && child.stdin) {
      child.stdin.write(options.input);
      child.stdin.end();
    }

    const appendLog = async (chunk: string): Promise<void> => {
      if (!logFileReady || !options.logPath) return;
      try {
        await fs.appendFile(options.logPath, chunk, "utf8");
      } catch {
        // Logs are best effort.
      }
    };

    child.stdout?.on("data", (buffer: unknown) => {
      const chunk = String(buffer);
      stdout += chunk;
      void appendLog(chunk);
    });

    child.stderr?.on("data", (buffer: unknown) => {
      const chunk = String(buffer);
      stderr += chunk;
      void appendLog(chunk);
    });

    child.on("error", (error: Error) => {
      stderr += `${error.message}\n`;
      if (child.pid) commandPids.delete(child.pid);
      if (child.pid) void options.onExit?.({ pid: child.pid, command: printable, cwd: options.cwd, logPath: options.logPath });
    });

    child.on("close", (exitCode: number | null, signal: string | null) => {
      if (timer) clearTimeout(timer);
      if (child.pid) commandPids.delete(child.pid);
      if (child.pid) void options.onExit?.({ pid: child.pid, command: printable, cwd: options.cwd, logPath: options.logPath });
      resolve({
        command: printable,
        cwd: options.cwd,
        exitCode,
        signal,
        stdout,
        stderr,
        durationMs: Date.now() - started,
        timedOut,
      });
    });
  });
}

export function shellQuote(value: string): string {
  if (/^[a-zA-Z0-9_/@%+=:,.-]+$/.test(value)) return value;
  return `'${value.replaceAll("'", "'\\''")}'`;
}

export function renderShellValue(value: string | number | boolean | undefined): string {
  return shellQuote(value === undefined ? "" : String(value));
}

export async function terminateCommandProcesses(): Promise<void> {
  const pids = [...commandPids];
  await Promise.all(pids.map((pid) => terminateProcess(pid)));
}

export function tail(input: string, maxChars = 4000): string {
  if (input.length <= maxChars) return input;
  return input.slice(input.length - maxChars);
}
