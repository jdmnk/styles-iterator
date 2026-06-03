import * as path from "node:path";
import type { NormalizedConfig } from "../types.js";
import { runShellCommand } from "../utils/command.js";
import { spawnManagedProcess, type ManagedProcess } from "../utils/process.js";
import { renderTemplate } from "../utils/template.js";
import { sleep } from "../utils/time.js";

export interface StartedDevServer {
  process: ManagedProcess;
  url: string;
  port: number;
}

export async function runPrepareCommand(input: {
  cwd: string;
  config: NormalizedConfig;
  variantId: string;
  sessionId: string;
  port: number;
  logDir: string;
  onSpawn?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
  onExit?: (process: { pid: number; command: string; cwd: string; logPath?: string }) => void | Promise<void>;
}): Promise<void> {
  const commandTemplate = input.config.app.prepareCommand;
  if (!commandTemplate) return;
  const command = renderTemplate(commandTemplate, {
    variantId: input.variantId,
    sessionId: input.sessionId,
    port: input.port,
  });
  const result = await runShellCommand(command, {
    cwd: input.cwd,
    env: input.config.app.env,
    timeoutMs: 10 * 60_000,
    logPath: path.join(input.logDir, `${input.variantId}.prepare.log`),
    onSpawn: input.onSpawn,
    onExit: input.onExit,
  });
  if (result.exitCode !== 0) {
    throw new Error([`Prepare command failed for ${input.variantId}: ${command}`, result.stderr.trim(), result.stdout.trim()].filter(Boolean).join("\n"));
  }
}

export async function startDevServer(input: {
  cwd: string;
  config: NormalizedConfig;
  variantId: string;
  sessionId: string;
  port: number;
  logDir: string;
  onSpawn?: (process: { pid: number; command: string; cwd: string; logPath: string }) => void | Promise<void>;
  onExit?: (process: { pid: number; command: string; cwd: string; logPath: string }) => void | Promise<void>;
}): Promise<StartedDevServer> {
  const vars = {
    variantId: input.variantId,
    sessionId: input.sessionId,
    port: input.port,
  };
  const command = renderTemplate(input.config.app.devCommand, vars);
  const url = renderTemplate(input.config.app.url, vars);
  const process = await spawnManagedProcess({
    command,
    cwd: input.cwd,
    env: { ...input.config.app.env, PORT: String(input.port) },
    logPath: path.join(input.logDir, `${input.variantId}.dev.log`),
    onSpawn: input.onSpawn,
    onExit: input.onExit,
  });

  try {
    await waitForReady(joinUrl(url, input.config.app.healthPath), input.config.app.readinessTimeoutMs);
  } catch (error) {
    await process.stop();
    throw error;
  }
  return { process, url, port: input.port };
}

export async function waitForReady(url: string, timeoutMs: number): Promise<void> {
  const started = Date.now();
  let lastError = "";

  while (Date.now() - started < timeoutMs) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2_500);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (response.status < 500) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await sleep(750);
  }

  throw new Error(`Timed out waiting for ${url}.${lastError ? ` Last error: ${lastError}` : ""}`);
}

export function joinUrl(base: string, suffix: string): string {
  if (!suffix || suffix === "/") return base;
  const url = new URL(base);
  const basePath = url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname;
  const suffixPath = suffix.startsWith("/") ? suffix : `/${suffix}`;
  url.pathname = `${basePath}${suffixPath}` || "/";
  return url.href;
}

export function routeUrl(base: string, route: string): string {
  const url = new URL(base);
  const routePath = route.startsWith("/") ? route : `/${route}`;
  url.pathname = routePath;
  return url.href;
}
