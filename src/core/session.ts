import * as fs from "node:fs/promises";
import * as path from "node:path";
import { randomUUID } from "node:crypto";
import type { NormalizedConfig, SessionManifest, SessionProcess, Variant } from "../types.js";
import { ensureDir, pathExists, readJson, writeTextAtomic } from "../utils/fs.js";
import { slugify } from "../utils/slug.js";
import { renderTemplate } from "../utils/template.js";
import { nowIso, shortTimestamp } from "../utils/time.js";
import { getCurrentBranch, getHeadCommit, getRepoName } from "./git.js";

export function getStateRoot(repoRoot: string): string {
  return path.join(repoRoot, ".styles-iterator");
}

export function getSessionsRoot(repoRoot: string): string {
  return path.join(getStateRoot(repoRoot), "sessions");
}

export function getSessionManifestPath(repoRoot: string, sessionId: string): string {
  return path.join(getSessionsRoot(repoRoot), sessionId, "manifest.json");
}

const saveQueues = new Map<string, Promise<void>>();

export async function createSession(input: {
  repoRoot: string;
  projectRoot?: string;
  projectRelativePath?: string;
  config: NormalizedConfig;
  configPath?: string;
  promptOverride?: string;
}): Promise<SessionManifest> {
  const projectRoot = input.projectRoot ?? input.repoRoot;
  const repoName = await getRepoName(input.repoRoot);
  const id = `${shortTimestamp()}-${randomUUID().slice(0, 8)}`;
  const stateDir = path.join(getSessionsRoot(input.repoRoot), id);
  const worktreeRoot = input.config.worktreeRoot
    ? path.resolve(input.repoRoot, input.config.worktreeRoot.replace("{sessionId}", id))
    : path.join(getStateRoot(input.repoRoot), "worktrees", id);

  const baseCommit = await getHeadCommit(input.repoRoot);
  const baseBranch = await getCurrentBranch(input.repoRoot);
  const variants = createVariants({
    config: input.config,
    sessionId: id,
    worktreeRoot,
    baseCommit,
    promptOverride: input.promptOverride,
  });

  const manifest: SessionManifest = {
    id,
    repoRoot: input.repoRoot,
    repoName,
    projectRelativePath: input.projectRelativePath,
    baseCommit,
    baseBranch,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    stateDir,
    worktreeRoot,
    configPath: input.configPath,
    baseline: input.config.includeBaseline
      ? {
          id: "baseline",
          name: "Baseline",
          rootPath: projectRoot,
          port: input.config.basePort + input.config.count,
          url: renderTemplate(input.config.app.url, {
            port: input.config.basePort + input.config.count,
            variantId: "baseline",
            sessionId: id,
          }),
          status: "pending",
        }
      : undefined,
    variants,
  };

  await ensureDir(stateDir);
  await saveSession(manifest);
  return manifest;
}

function createVariants(input: {
  config: NormalizedConfig;
  sessionId: string;
  worktreeRoot: string;
  baseCommit: string;
  promptOverride?: string;
}): Variant[] {
  const variants: Variant[] = [];
  for (let index = 0; index < input.config.count; index += 1) {
    const name = input.config.prompt.variants[index % input.config.prompt.variants.length] ?? `Variant ${index + 1}`;
    variants.push(buildVariant({
      config: input.config,
      sessionId: input.sessionId,
      worktreeRoot: input.worktreeRoot,
      index,
      name,
      port: input.config.basePort + index,
      promptOverride: input.promptOverride,
    }));
  }
  return variants;
}

export function buildVariant(input: {
  config: NormalizedConfig;
  sessionId: string;
  worktreeRoot: string;
  index: number;
  name: string;
  port: number;
  promptOverride?: string;
}): Variant {
  const id = `v${String(input.index + 1).padStart(2, "0")}-${slugify(input.name, `variant-${input.index + 1}`)}`;
  const branchName = `styles-iterator/${input.sessionId}/${id}`;
  const url = renderTemplate(input.config.app.url, { port: input.port, variantId: id, variantName: input.name, sessionId: input.sessionId });
  const prompt = buildVariantPrompt({
    basePrompt: input.promptOverride || input.config.prompt.base,
    styleDirection: input.name,
    variantId: id,
    routes: input.config.routes,
    filesInclude: input.config.files.include,
    filesExclude: input.config.files.exclude,
  });

  return {
    id,
    name: input.name,
    prompt,
    branchName,
    worktreePath: path.join(input.worktreeRoot, id),
    port: input.port,
    url,
    status: "pending",
  };
}

function buildVariantPrompt(input: {
  basePrompt: string;
  styleDirection: string;
  variantId: string;
  routes: string[];
  filesInclude: string[];
  filesExclude: string[];
}): string {
  return [
    "You are running inside an isolated git worktree created by styles-iterator.",
    "",
    "Goal:",
    input.basePrompt.trim(),
    "",
    "Style direction:",
    input.styleDirection,
    "",
    "Hard constraints:",
    "- Make one coherent UI/style iteration, not several unrelated ideas.",
    "- Prefer presentational components, CSS, design tokens, layout, spacing, typography, and visual copy polish.",
    "- Do not alter product behavior, routes, APIs, database code, auth logic, migrations, package manager config, or tests unless absolutely necessary for styling.",
    "- Do not install dependencies unless the repository already clearly uses the dependency and it is necessary.",
    "- Keep changes reviewable.",
    "- Preserve existing TypeScript and framework conventions.",
    "- At the end, write a concise .styles-iterator-summary.md with design direction, files changed, and tradeoffs.",
    "",
    `Variant id: ${input.variantId}`,
    `Routes to consider: ${input.routes.join(", ")}`,
    `Prefer changing files under: ${input.filesInclude.join(", ")}`,
    `Avoid changing: ${input.filesExclude.join(", ")}`,
  ].join("\n");
}

export function buildRerollPrompt(variant: Variant): string {
  return [
    variant.prompt.trim(),
    "",
    "This is a fresh re-roll of the same style direction.",
    "The previous attempt has been discarded. Explore a distinctly different execution",
    "of this direction rather than repeating the earlier result.",
  ].join("\n");
}

export function buildContinuePrompt(variant: Variant, instruction: string): string {
  return [
    "You are running inside an isolated git worktree created by styles-iterator.",
    "You previously produced this UI variant; its changes are already present in the worktree.",
    "",
    "Style direction:",
    variant.name,
    "",
    "The user wants to refine this variant further. New instruction:",
    instruction.trim(),
    "",
    "Hard constraints:",
    "- Build on the existing changes; do not start over unless the instruction asks for it.",
    "- Keep one coherent UI/style iteration.",
    "- Prefer presentational components, CSS, design tokens, layout, spacing, typography, and visual copy polish.",
    "- Do not alter product behavior, routes, APIs, database code, auth logic, migrations, package manager config, or tests unless absolutely necessary for styling.",
    "- Do not install dependencies unless the repository already clearly uses the dependency and it is necessary.",
    "- Keep changes reviewable and preserve existing TypeScript and framework conventions.",
    "- At the end, update .styles-iterator-summary.md with the current design direction, files changed, and tradeoffs.",
  ].join("\n");
}

export async function saveSession(manifest: SessionManifest): Promise<void> {
  manifest.updatedAt = nowIso();
  const target = path.join(manifest.stateDir, "manifest.json");
  const snapshot = `${JSON.stringify(manifest, null, 2)}\n`;
  const previous = saveQueues.get(target) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(() => writeTextAtomic(target, snapshot));
  saveQueues.set(target, next);
  await next;
  if (saveQueues.get(target) === next) saveQueues.delete(target);
}

export async function addActiveProcess(manifest: SessionManifest, process: SessionProcess): Promise<void> {
  const existing = manifest.activeProcesses ?? [];
  manifest.activeProcesses = [...existing.filter((item) => item.pid !== process.pid && item.id !== process.id), process];
  await saveSession(manifest);
}

export async function removeActiveProcess(manifest: SessionManifest, pid: number): Promise<void> {
  const existing = manifest.activeProcesses ?? [];
  const next = existing.filter((item) => item.pid !== pid);
  if (next.length === existing.length) return;
  manifest.activeProcesses = next.length ? next : undefined;
  await saveSession(manifest);
}

export async function clearActiveProcesses(manifest: SessionManifest): Promise<void> {
  if (!manifest.activeProcesses?.length) return;
  manifest.activeProcesses = undefined;
  await saveSession(manifest);
}

export async function loadSession(repoRoot: string, sessionId?: string): Promise<SessionManifest> {
  const resolved = sessionId ?? (await getLatestSessionId(repoRoot));
  if (!resolved) throw new Error("No styles-iterator session found.");
  const manifestPath = getSessionManifestPath(repoRoot, resolved);
  if (!(await pathExists(manifestPath))) throw new Error(`Session not found: ${resolved}`);
  return await readJson<SessionManifest>(manifestPath);
}

export async function loadSessions(repoRoot: string): Promise<SessionManifest[]> {
  const root = getSessionsRoot(repoRoot);
  if (!(await pathExists(root))) return [];
  const entries = await fs.readdir(root, { withFileTypes: true });
  const sessions: SessionManifest[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const manifestPath = path.join(root, entry.name, "manifest.json");
    if (!(await pathExists(manifestPath))) continue;
    try {
      sessions.push(await readJson<SessionManifest>(manifestPath));
    } catch {
      // Ignore broken sessions.
    }
  }
  sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return sessions;
}

export async function getLatestSessionId(repoRoot: string): Promise<string | undefined> {
  return (await loadSessions(repoRoot))[0]?.id;
}

export function findVariant(manifest: SessionManifest, variantId: string): Variant {
  const variant = manifest.variants.find((item) => item.id === variantId || item.id.startsWith(variantId));
  if (!variant) throw new Error(`Variant not found: ${variantId}`);
  return variant;
}
