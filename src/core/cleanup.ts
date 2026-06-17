import type { SessionManifest } from "../types.js";
import { removeIfExists } from "../utils/fs.js";
import { terminateProcess } from "../utils/process.js";
import { deleteBranch, removeWorktree } from "./git.js";
import { clearActiveProcesses, getStateRoot, loadSessions, saveSession } from "./session.js";

export async function cleanupRepositoryProcesses(repoRoot: string): Promise<{ sessions: number; processes: number }> {
  let sessions = 0;
  let processes = 0;
  for (const manifest of await loadSessions(repoRoot)) {
    const stopped = await stopSessionProcesses(manifest);
    if (stopped > 0) {
      sessions += 1;
      processes += stopped;
    }
  }
  return { sessions, processes };
}

export async function cleanupAllSessions(input: {
  repoRoot: string;
  deleteBranches?: boolean;
  purgeState?: boolean;
}): Promise<{ sessions: number }> {
  const sessions = await loadSessions(input.repoRoot);
  for (const manifest of sessions) {
    await cleanupSession({ manifest, deleteBranches: input.deleteBranches, purgeState: input.purgeState });
  }
  if (input.purgeState) {
    // Remove the whole .styles-iterator directory, including any orphaned worktrees or
    // session state left behind by interrupted runs.
    await removeIfExists(getStateRoot(input.repoRoot));
  }
  return { sessions: sessions.length };
}

export async function cleanupSession(input: {
  manifest: SessionManifest;
  deleteBranches?: boolean;
  purgeState?: boolean;
}): Promise<void> {
  await stopSessionProcesses(input.manifest);

  for (const variant of input.manifest.variants) {
    await removeWorktree(input.manifest.repoRoot, variant.worktreePath);
    if (input.deleteBranches) await deleteBranch(input.manifest.repoRoot, variant.branchName);
  }

  if (input.purgeState) {
    await removeIfExists(input.manifest.stateDir);
  } else {
    await saveSession(input.manifest);
  }
}

export async function stopSessionProcesses(manifest: SessionManifest): Promise<number> {
  const pids = uniqueNumbers([
    ...(manifest.activeProcesses ?? []).map((process) => process.pid),
    manifest.baseline?.runtime?.pid,
    ...manifest.variants.map((variant) => variant.runtime?.pid),
  ]);

  await Promise.all(pids.map((pid) => terminateProcess(pid)));
  if (manifest.baseline?.runtime) {
    manifest.baseline.runtime = undefined;
    if (manifest.baseline.status === "ready" || manifest.baseline.status === "serving") {
      manifest.baseline.status = "skipped";
    }
  }
  for (const variant of manifest.variants) {
    if (variant.runtime) {
      variant.runtime = undefined;
      if (variant.status === "serving") variant.status = "ready";
    }
    if (variant.status === "preparing" || variant.status === "generating" || variant.status === "checking") {
      variant.status = "failed";
      variant.error = variant.error ?? "Stopped during process cleanup.";
    }
  }
  await clearActiveProcesses(manifest);
  await saveSession(manifest);
  return pids.length;
}

function uniqueNumbers(values: Array<number | undefined>): number[] {
  return [...new Set(values.filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value > 0))];
}
