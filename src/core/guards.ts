import type { NormalizedConfig, VariantGuardResult } from "../types.js";

const lockfileNames = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "bun.lock"]);

export function evaluateGuards(changedFiles: string[], config: NormalizedConfig): VariantGuardResult {
  const messages: string[] = [];

  if (changedFiles.length === 0) return { status: "failed", messages: ["Variant produced no file changes."] };

  if (config.guards.maxFilesChanged > 0 && changedFiles.length > config.guards.maxFilesChanged) {
    messages.push(`Changed ${changedFiles.length} files, above maxFilesChanged=${config.guards.maxFilesChanged}.`);
  }

  if (!config.guards.allowPackageChanges) {
    const packages = changedFiles.filter((file) => baseName(file) === "package.json");
    if (packages.length) messages.push(`Package manifest changes are not allowed: ${packages.join(", ")}.`);
  }

  if (!config.guards.allowLockfileChanges) {
    const lockfiles = changedFiles.filter((file) => lockfileNames.has(baseName(file)));
    if (lockfiles.length) messages.push(`Lockfile changes are not allowed: ${lockfiles.join(", ")}.`);
  }

  const forbidden = changedFiles.filter((file) => config.guards.forbiddenGlobs.some((glob) => matchesGlob(file, glob)));
  if (forbidden.length) messages.push(`Forbidden paths changed: ${forbidden.join(", ")}.`);

  return { status: messages.length ? "failed" : "passed", messages };
}

function normalize(file: string): string {
  return file.replace(/\\/g, "/");
}

function baseName(file: string): string {
  return normalize(file).split("/").at(-1) ?? file;
}

function matchesGlob(file: string, glob: string): boolean {
  const normalizedFile = normalize(file);
  const normalizedGlob = normalize(glob);
  const regex = globToRegex(normalizedGlob);
  return regex.test(normalizedFile);
}

function globToRegex(glob: string): RegExp {
  let out = "^";
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i];
    const next = glob[i + 1];
    const afterNext = glob[i + 2];
    if (char === "*" && next === "*" && afterNext === "/") {
      out += "(?:.*/)?";
      i += 2;
      continue;
    }
    if (char === "*" && next === "*") {
      out += ".*";
      i += 1;
      continue;
    }
    if (char === "*") {
      out += "[^/]*";
      continue;
    }
    if (char === "?") {
      out += "[^/]";
      continue;
    }
    out += escapeRegex(char ?? "");
  }
  out += "$";
  return new RegExp(out);
}

function escapeRegex(input: string): string {
  return input.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}
