import * as fs from "node:fs/promises";
import * as fssync from "node:fs";
import * as path from "node:path";

export async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

export function pathExistsSync(target: string): boolean {
  return fssync.existsSync(target);
}

export async function ensureDir(target: string): Promise<void> {
  await fs.mkdir(target, { recursive: true });
}

export async function writeJson(target: string, value: unknown): Promise<void> {
  await ensureDir(path.dirname(target));
  await fs.writeFile(target, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function writeTextAtomic(target: string, value: string): Promise<void> {
  await ensureDir(path.dirname(target));
  const temp = path.join(path.dirname(target), `.${path.basename(target)}.${process.pid}.${Date.now()}.tmp`);
  await fs.writeFile(temp, value, "utf8");
  await fs.rename(temp, target);
}

export async function readJson<T>(target: string): Promise<T> {
  return JSON.parse(await fs.readFile(target, "utf8")) as T;
}

export async function removeIfExists(target: string): Promise<void> {
  await fs.rm(target, { recursive: true, force: true });
}

export async function readTextIfExists(target: string): Promise<string | undefined> {
  try {
    return await fs.readFile(target, "utf8");
  } catch {
    return undefined;
  }
}

export async function copyFileIfExists(source: string, destination: string): Promise<boolean> {
  if (!(await pathExists(source))) return false;
  await ensureDir(path.dirname(destination));
  await fs.copyFile(source, destination);
  return true;
}
