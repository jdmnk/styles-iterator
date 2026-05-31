import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { ensureDir } from "./fs.js";

export interface ManagedProcess {
  pid: number;
  command: string;
  cwd: string;
  logPath: string;
  stop: () => Promise<void>;
}

const managedPids = new Set<number>();

export async function spawnManagedProcess(input: {
  command: string;
  cwd: string;
  env?: Record<string, string | undefined>;
  logPath: string;
}): Promise<ManagedProcess> {
  await ensureDir(path.dirname(input.logPath));
  await fs.writeFile(input.logPath, `# ${input.command}\n# cwd: ${input.cwd}\n\n`, "utf8");

  const out = await fs.open(input.logPath, "a");
  const err = await fs.open(input.logPath, "a");
  const child = spawn(input.command, {
    cwd: input.cwd,
    env: { ...process.env, ...input.env },
    shell: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", out.fd, err.fd],
  });

  child.unref();
  void out.close().catch(() => undefined);
  void err.close().catch(() => undefined);

  if (!child.pid) throw new Error(`Failed to start command: ${input.command}`);
  managedPids.add(child.pid);
  child.once("close", () => managedPids.delete(child.pid));
  child.once("error", () => managedPids.delete(child.pid));

  return {
    pid: child.pid,
    command: input.command,
    cwd: input.cwd,
    logPath: input.logPath,
    stop: async () => terminateProcess(child.pid),
  };
}

export async function terminateProcess(pid: number): Promise<void> {
  if (!Number.isFinite(pid) || pid <= 0) return;
  managedPids.delete(pid);

  if (process.platform === "win32") {
    await new Promise<void>((resolve) => {
      const killer = spawn("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
      killer.on("close", () => resolve());
      killer.on("error", () => resolve());
    });
    return;
  }

  try {
    process.kill(-pid, "SIGTERM");
  } catch {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      return;
    }
  }
}

export async function terminateManagedProcesses(): Promise<void> {
  const pids = [...managedPids];
  await Promise.all(pids.map((pid) => terminateProcess(pid)));
}

export function isProbablyRunning(pid: number | undefined): boolean {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
