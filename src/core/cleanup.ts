import type { SessionManifest } from "../types.js";
import { removeIfExists } from "../utils/fs.js";
import { terminateProcess } from "../utils/process.js";
import { deleteBranch, removeWorktree } from "./git.js";

export async function cleanupSession(input: {
  manifest: SessionManifest;
  deleteBranches?: boolean;
  purgeState?: boolean;
}): Promise<void> {
  const pids = [
    input.manifest.baseline?.runtime?.pid,
    ...input.manifest.variants.map((variant) => variant.runtime?.pid),
  ].filter((pid): pid is number => typeof pid === "number");

  await Promise.all(pids.map((pid) => terminateProcess(pid)));

  for (const variant of input.manifest.variants) {
    await removeWorktree(input.manifest.repoRoot, variant.worktreePath);
    if (input.deleteBranches) await deleteBranch(input.manifest.repoRoot, variant.branchName);
  }

  if (input.purgeState) await removeIfExists(input.manifest.stateDir);
}
