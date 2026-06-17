import * as path from "node:path";
import type { Logger } from "../utils/logger.js";
import { runPool } from "../utils/pool.js";
import { terminateProcess } from "../utils/process.js";
import { renderTemplate } from "../utils/template.js";
import { nowIso } from "../utils/time.js";
import type { NormalizedConfig, SessionManifest, SessionProcessKind } from "../types.js";
import { startDevServer } from "./devServer.js";
import { addActiveProcess, clearActiveProcesses, removeActiveProcess, saveSession } from "./session.js";

export async function startRuntimeServers(input: {
  session: SessionManifest;
  config: NormalizedConfig;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, config, logDir, log } = input;

  if (session.baseline && config.includeBaseline) {
    try {
      session.baseline.status = "serving";
      session.baseline.error = undefined;
      await saveSession(session);
      const target = createDevServerTarget({
        config,
        sessionId: session.id,
        variantId: "baseline",
        cwd: session.baseline.rootPath,
        port: session.baseline.port,
        logDir,
      });
      const tracker = withSpawnLogging(processTracker(session, "dev-server", "baseline"), log.child("baseline"));
      logDevServerStart(log.child("baseline"), target);
      const started = await startDevServer({
        cwd: target.cwd,
        config,
        variantId: "baseline",
        sessionId: session.id,
        port: target.port,
        logDir,
        ...tracker,
      });
      session.baseline.url = started.url;
      session.baseline.runtime = { pid: started.process.pid, port: started.port, url: started.url, readyAt: nowIso(), logPath: started.process.logPath };
      session.baseline.status = "ready";
      await saveSession(session);
      log.info(`baseline ready at ${log.url(started.url)}`);
    } catch (error) {
      session.baseline.status = "failed";
      session.baseline.error = formatError(error);
      await saveSession(session);
      log.warn(`baseline failed: ${session.baseline.error}`);
    }
  } else if (session.baseline && session.baseline.runtime) {
    session.baseline.runtime = undefined;
    session.baseline.status = "skipped";
    await saveSession(session);
  }

  const runnable = session.variants.filter((variant) => variant.commitSha);
  await runPool(runnable, config.concurrency, async (variant) => {
    await startVariantDevServer({ session, variant, config, logDir, log });
    return variant;
  });
}

export async function startVariantDevServer(input: {
  session: SessionManifest;
  variant: SessionManifest["variants"][number];
  config: NormalizedConfig;
  logDir: string;
  log: Logger;
}): Promise<void> {
  const { session, variant, config, logDir } = input;
  const childLog = input.log.child(variant.id);
  try {
    variant.status = "serving";
    variant.error = undefined;
    await saveSession(session);
    const target = createDevServerTarget({
      config,
      sessionId: session.id,
      variantId: variant.id,
      cwd: variantProjectPath(session, variant.worktreePath),
      port: variant.port,
      logDir,
    });
    const tracker = withSpawnLogging(processTracker(session, "dev-server", variant.id), childLog);
    logDevServerStart(childLog, target);
    const started = await startDevServer({
      cwd: target.cwd,
      config,
      variantId: variant.id,
      sessionId: session.id,
      port: target.port,
      logDir,
      ...tracker,
    });
    variant.url = started.url;
    variant.runtime = { pid: started.process.pid, port: started.port, url: started.url, readyAt: nowIso(), logPath: started.process.logPath };
    variant.status = "ready";
    await saveSession(session);
    childLog.info(`serving at ${childLog.url(started.url)}`);
  } catch (error) {
    variant.status = "failed";
    variant.error = formatError(error);
    await saveSession(session);
    childLog.error(variant.error);
  }
}

export async function stopRuntimeServers(session: SessionManifest): Promise<void> {
  const pids = [session.baseline?.runtime?.pid, ...session.variants.map((variant) => variant.runtime?.pid)]
    .filter((pid): pid is number => typeof pid === "number");
  await Promise.all(pids.map((pid) => terminateProcess(pid)));
  if (session.baseline?.runtime) {
    session.baseline.runtime = undefined;
    if (session.baseline.status === "ready" || session.baseline.status === "serving") session.baseline.status = "skipped";
  }
  for (const variant of session.variants) {
    if (!variant.runtime) continue;
    variant.runtime = undefined;
    if (variant.status === "serving") variant.status = "ready";
  }
  await saveSession(session);
  await clearActiveProcesses(session);
}

export async function stopBaselineServerBeforeAccept(session: SessionManifest): Promise<void> {
  const pid = session.baseline?.runtime?.pid;
  if (!pid) return;
  await terminateProcess(pid);
  if (session.baseline) {
    session.baseline.runtime = undefined;
    session.baseline.status = "skipped";
  }
  await saveSession(session);
}

export function portsForSession(session: SessionManifest, options: { servingOnly?: boolean } = {}): number[] {
  const variants = options.servingOnly ? session.variants.filter((variant) => variant.commitSha) : session.variants;
  const ports = variants.map((variant) => variant.port);
  if (session.baseline) ports.push(session.baseline.port);
  return ports;
}

export function processTracker(session: SessionManifest, kind: SessionProcessKind, variantId: string): {
  onSpawn: (process: { pid: number; command: string; cwd: string; logPath?: string }) => Promise<void>;
  onExit: (process: { pid: number }) => Promise<void>;
} {
  return {
    onSpawn: async (process) => {
      await addActiveProcess(session, {
        id: `${kind}:${variantId}:${process.pid}`,
        kind,
        pid: process.pid,
        command: process.command,
        cwd: process.cwd,
        logPath: process.logPath,
        variantId,
        startedAt: nowIso(),
      });
    },
    onExit: async (process) => {
      await removeActiveProcess(session, process.pid);
    },
  };
}

function variantProjectPath(session: SessionManifest, worktreePath: string): string {
  return session.projectRelativePath ? path.join(worktreePath, session.projectRelativePath) : worktreePath;
}

function createDevServerTarget(input: {
  config: NormalizedConfig;
  sessionId: string;
  variantId: string;
  cwd: string;
  port: number;
  logDir: string;
}): { command: string; cwd: string; logPath: string; port: number; url: string } {
  const vars = {
    variantId: input.variantId,
    sessionId: input.sessionId,
    port: input.port,
  };
  return {
    command: renderTemplate(input.config.app.devCommand, vars),
    cwd: input.cwd,
    logPath: path.join(input.logDir, `${input.variantId}.dev.log`),
    port: input.port,
    url: renderTemplate(input.config.app.url, vars),
  };
}

function logDevServerStart(log: Logger, target: { command: string; cwd: string; logPath: string; url: string }): void {
  log.info(`starting dev server at ${log.url(target.url)}`);
  log.info(`command: ${log.value(target.command)}`);
  log.info(`cwd: ${log.path(target.cwd)}`);
  log.info(`log: ${log.path(target.logPath)}`);
}

function withSpawnLogging(
  tracker: {
    onSpawn: (process: { pid: number; command: string; cwd: string; logPath?: string }) => Promise<void>;
    onExit: (process: { pid: number }) => Promise<void>;
  },
  log: Logger,
): {
  onSpawn: (process: { pid: number; command: string; cwd: string; logPath?: string }) => Promise<void>;
  onExit: (process: { pid: number }) => Promise<void>;
} {
  return {
    onSpawn: async (process) => {
      log.info(`spawned pid ${process.pid}`);
      await tracker.onSpawn(process);
    },
    onExit: tracker.onExit,
  };
}

function formatError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return process.env.STYLES_ITERATOR_DEBUG ? error.stack || error.message : error.message;
}
