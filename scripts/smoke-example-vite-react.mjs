import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureRoot = path.join(repoRoot, "examples", "vite-react");
const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "styles-iterator-vite-react-"));
const examplesRoot = path.join(tempRoot, "examples");
const appRoot = path.join(examplesRoot, "vite-react");
const fakeAgentPath = path.join(tempRoot, "fake-agent.mjs");

try {
  await fs.mkdir(examplesRoot, { recursive: true });
  await fs.cp(fixtureRoot, appRoot, { recursive: true, filter: copyFixtureEntry });
  await fs.writeFile(fakeAgentPath, fakeAgentSource(), "utf8");
  await run("git", ["init"], tempRoot);
  await run("git", ["config", "user.email", "styles-iterator@example.local"], tempRoot);
  await run("git", ["config", "user.name", "styles-iterator smoke"], tempRoot);
  await run("git", ["add", "."], tempRoot);
  await run("git", ["commit", "-m", "initial fixture"], tempRoot);

  await fs.writeFile(path.join(examplesRoot, "styles-iterator.config.mjs"), configSource(fakeAgentPath), "utf8");
  await run("node", [path.join(repoRoot, "dist", "cli.js"), "run", "--count", "1", "--concurrency", "1", "--no-serve"], appRoot);

  const manifest = await readLatestManifest(tempRoot);
  if (manifest.projectRelativePath !== "examples") throw new Error(`Expected projectRelativePath examples, got ${manifest.projectRelativePath}.`);
  const variant = manifest.variants[0];
  if (!variant?.commitSha) throw new Error("Expected generated variant to have a commit.");
  if (variant.status !== "ready") throw new Error(`Expected variant status ready, got ${variant.status}.`);
  const logPath = path.join(manifest.stateDir, "logs", `${variant.id}.codex.log`);
  const log = await fs.readFile(logPath, "utf8");
  if (!log.includes("fake-agent completed")) throw new Error("Expected fake agent output in codex log.");
  process.stdout.write(`ok ${variant.id} ${variant.commitSha.slice(0, 8)}\n`);
} finally {
  if (!process.env.STYLES_ITERATOR_KEEP_SMOKE_DIR) {
    await fs.rm(tempRoot, { recursive: true, force: true }).catch(() => undefined);
  } else {
    process.stdout.write(`kept ${tempRoot}\n`);
  }
}

async function run(command, args, cwd) {
  try {
    return await execFileAsync(command, args, { cwd, maxBuffer: 20 * 1024 * 1024 });
  } catch (error) {
    const stdout = error.stdout ? `\nstdout:\n${error.stdout}` : "";
    const stderr = error.stderr ? `\nstderr:\n${error.stderr}` : "";
    throw new Error(`${command} ${args.join(" ")} failed.${stdout}${stderr}`);
  }
}

async function copyFixtureEntry(source) {
  const relative = path.relative(fixtureRoot, source);
  if (!relative) return true;
  const parts = relative.split(path.sep);
  if (parts.includes("node_modules") || parts.includes("dist") || parts.includes(".vite")) return false;
  const stat = await fs.lstat(source);
  return stat.isDirectory() || stat.isFile();
}

async function readLatestManifest(root) {
  const sessionsRoot = path.join(root, ".styles-iterator", "sessions");
  const entries = await fs.readdir(sessionsRoot, { withFileTypes: true });
  const sessionIds = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().reverse();
  if (!sessionIds.length) throw new Error("No smoke session was created.");
  return JSON.parse(await fs.readFile(path.join(sessionsRoot, sessionIds[0], "manifest.json"), "utf8"));
}

function configSource(agentPath) {
  return `export default {
  agent: "codex",
  count: 1,
  concurrency: 1,
  includeBaseline: false,
  codex: {
    command: "node ${agentPath} {prompt}",
    timeoutMs: 60_000,
  },
  app: {
    devCommand: "npm --prefix vite-react run dev -- --host 127.0.0.1 --port {port}",
  },
  checks: {
    commands: [],
  },
  files: {
    include: ["vite-react/src/**/*"],
    exclude: ["**/node_modules/**", "**/dist/**"],
  },
  prompt: {
    base: "Make a small visual-only fixture change.",
    variants: ["Smoke fixture polish"],
  },
};
`;
}

function fakeAgentSource() {
  return `import * as fs from "node:fs/promises";

const prompt = process.argv.slice(2).join(" ");
await fs.appendFile("vite-react/src/styles.css", "\\n/* smoke fixture polish */\\n.hero { border-top: 4px solid #171717; }\\n", "utf8");
await fs.writeFile(".styles-iterator-summary.md", [
  "# Smoke fixture polish",
  "",
  "- Design direction: deterministic fixture change",
  "- Files changed: vite-react/src/styles.css",
  "- Tradeoffs: fake agent keeps smoke test fast",
  "",
].join("\\n"), "utf8");
process.stdout.write("fake-agent completed\\n");
process.stdout.write(prompt.slice(0, 120) + "\\n");
`;
}
