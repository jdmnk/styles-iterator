import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import type { NormalizedConfig, RuntimeContext, StylesIteratorConfig } from "./types.js";
import { normalizeConfig } from "./defaults.js";
import { pathExists } from "./utils/fs.js";

const configNames = [
  "styles-iterator.config.ts",
  "styles-iterator.config.mjs",
  "styles-iterator.config.js",
  "styles-iterator.config.cjs",
  "styles-iterator.config.json",
  "style-iterator.config.ts",
  "style-iterator.config.mjs",
  "style-iterator.config.js",
  "style-iterator.config.cjs",
  "style-iterator.config.json",
];

export async function findConfigPath(repoRoot: string, explicitPath?: string, searchStart = repoRoot): Promise<string | undefined> {
  if (explicitPath) {
    const absolute = path.isAbsolute(explicitPath) ? explicitPath : path.resolve(searchStart, explicitPath);
    if (!(await pathExists(absolute))) throw new Error(`Config file not found: ${absolute}`);
    return absolute;
  }

  for (const directory of searchDirectories(repoRoot, searchStart)) {
    for (const name of configNames) {
      const candidate = path.join(directory, name);
      if (await pathExists(candidate)) return candidate;
    }
  }

  return undefined;
}

export async function loadConfig(repoRoot: string, explicitPath?: string, searchStart = repoRoot): Promise<{ config: NormalizedConfig; configPath?: string }> {
  const configPath = await findConfigPath(repoRoot, explicitPath, searchStart);
  if (!configPath) return { config: normalizeConfig() };

  const raw = await loadRawConfig(configPath);
  return { config: normalizeConfig(raw), configPath };
}

export async function loadRuntimeContext(repoRoot: string, explicitConfigPath?: string, searchStart = process.cwd()): Promise<RuntimeContext> {
  const { config, configPath } = await loadConfig(repoRoot, explicitConfigPath, searchStart);
  const projectRoot = configPath && isInsideOrEqual(repoRoot, configPath) ? path.dirname(configPath) : repoRoot;
  const relative = normalizeRelativePath(path.relative(repoRoot, projectRoot));
  return { repoRoot, projectRoot, projectRelativePath: relative || undefined, config, configPath };
}

function searchDirectories(repoRoot: string, searchStart: string): string[] {
  const resolvedRoot = path.resolve(repoRoot);
  let current = path.resolve(searchStart);
  if (!isInsideOrEqual(resolvedRoot, current)) current = resolvedRoot;

  const directories: string[] = [];
  while (isInsideOrEqual(resolvedRoot, current)) {
    directories.push(current);
    if (current === resolvedRoot) break;
    current = path.dirname(current);
  }
  return directories;
}

function isInsideOrEqual(parent: string, child: string): boolean {
  const relative = path.relative(path.resolve(parent), path.resolve(child));
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function normalizeRelativePath(value: string): string {
  return value.split(path.sep).filter(Boolean).join("/");
}

async function loadRawConfig(configPath: string): Promise<StylesIteratorConfig> {
  if (configPath.endsWith(".json")) {
    return JSON.parse(await fs.readFile(configPath, "utf8")) as StylesIteratorConfig;
  }

  if (configPath.endsWith(".ts") && !(globalThis as { Bun?: unknown }).Bun) {
    return await loadTypeScriptConfigWithTranspile(configPath);
  }

  const imported = await importFresh(configPath);
  return normalizeLoadedModule(imported, configPath);
}

async function loadTypeScriptConfigWithTranspile(configPath: string): Promise<StylesIteratorConfig> {
  const source = await fs.readFile(configPath, "utf8");
  const ts = await tryImportTypeScript();
  if (!ts) {
    throw new Error([
      `Cannot load TypeScript config under Node without the \`typescript\` package: ${configPath}`,
      "Install dependencies for this repo, run with Bun, or use styles-iterator.config.mjs.",
    ].join("\n"));
  }

  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: configPath,
  }).outputText;

  const tempDir = path.join(os.tmpdir(), "styles-iterator-config", randomUUID());
  await fs.mkdir(tempDir, { recursive: true });
  const tempPath = path.join(tempDir, "config.mjs");
  await fs.writeFile(tempPath, output, "utf8");

  try {
    const imported = await importFresh(tempPath);
    return normalizeLoadedModule(imported, configPath);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function tryImportTypeScript(): Promise<any | undefined> {
  try {
    const packageName = "typescript";
    return await import(packageName);
  } catch {
    return undefined;
  }
}

async function importFresh(filePath: string): Promise<unknown> {
  const url = pathToFileURL(filePath);
  url.searchParams.set("t", `${Date.now()}`);
  return await import(url.href);
}

function normalizeLoadedModule(moduleValue: unknown, configPath: string): StylesIteratorConfig {
  const mod = moduleValue as { default?: unknown; config?: unknown };
  const exported = mod.default ?? mod.config ?? moduleValue;
  const value = typeof exported === "function" ? exported() : exported;
  if (!value || typeof value !== "object") throw new Error(`Config must export an object: ${configPath}`);
  return value as StylesIteratorConfig;
}
