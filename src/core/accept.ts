import type { AcceptStrategy, SessionManifest } from "../types.js";
import { nowIso } from "../utils/time.js";
import { applyCommitDiff, cherryPick, ensureCleanWorktree, squashMerge } from "./git.js";
import { findVariant, saveSession } from "./session.js";

export async function acceptVariant(input: {
  repoRoot: string;
  manifest: SessionManifest;
  variantId: string;
  strategy: AcceptStrategy;
  allowDirty?: boolean;
}): Promise<string> {
  if (!input.allowDirty) await ensureCleanWorktree(input.repoRoot, { ignorePaths: input.manifest.configPath ? [input.manifest.configPath] : [] });
  const variant = findVariant(input.manifest, input.variantId);
  if (!variant.commitSha) throw new Error(`Variant has no commit to accept: ${variant.id}`);

  if (input.strategy === "cherry-pick") {
    await cherryPick(input.repoRoot, variant.commitSha);
  } else if (input.strategy === "squash") {
    await squashMerge(input.repoRoot, variant.branchName);
  } else if (input.strategy === "apply") {
    await applyCommitDiff(input.repoRoot, input.manifest.baseCommit, variant.commitSha);
  } else {
    throw new Error(`Unknown accept strategy: ${input.strategy}`);
  }

  input.manifest.variants = input.manifest.variants.map((item) =>
    item.id === variant.id
      ? { ...item, status: item.status, summary: appendAccepted(item.summary, input.strategy), acceptedAt: nowIso(), acceptedStrategy: input.strategy }
      : item,
  );
  await saveSession(input.manifest);
  return `Accepted ${variant.id} with ${input.strategy}.`;
}

function appendAccepted(summary: string | undefined, strategy: AcceptStrategy): string {
  const line = `Accepted with ${strategy} at ${new Date().toISOString()}.`;
  return summary ? `${summary}\n\n${line}` : line;
}
