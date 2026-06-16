import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { ParsedArgv } from "../utils/args.js";
import { getBooleanFlag, getStringFlag } from "../utils/args.js";
import { Logger } from "../utils/logger.js";
import { pathExists } from "../utils/fs.js";

const tsConfig = `type StylesIteratorConfig = {
  agent?: "cursor" | "codex";
  count?: number;
  concurrency?: number;
  basePort?: number;
  includeBaseline?: boolean;
  requireClean?: boolean;
  worktreeRoot?: string;
  cursor?: {
    bin?: string;
    command?: string;
    args?: string[];
    model?: string;
    outputFormat?: string;
    timeoutMs?: number;
    env?: Record<string, string>;
  };
  codex?: {
    bin?: string;
    command?: string;
    args?: string[];
    model?: string;
    reasoningEffort?: string;
    sandbox?: "read-only" | "workspace-write" | "danger-full-access" | string;
    approvalPolicy?: "untrusted" | "on-request" | "never" | string;
    timeoutMs?: number;
    env?: Record<string, string>;
  };
  app?: {
    prepareCommand?: string;
    devCommand?: string;
    url?: string;
    healthPath?: string;
    readinessTimeoutMs?: number;
    env?: Record<string, string>;
  };
  checks?: {
    commands?: string[];
    allowFailure?: boolean;
    timeoutMs?: number;
  };
  prompt?: {
    base?: string;
    variants?: string[];
  };
  routes?: string[];
  viewports?: Array<{ name: string; width: number; height: number }>;
  files?: {
    include?: string[];
    exclude?: string[];
  };
  guards?: {
    allowPackageChanges?: boolean;
    allowLockfileChanges?: boolean;
    forbiddenGlobs?: string[];
    maxFilesChanged?: number;
  };
  harness?: {
    host?: string;
    port?: number;
    open?: boolean;
    mode?: "iframe";
    persistServersOnExit?: boolean;
    autoRefresh?: boolean;
    autoRefreshIntervalMs?: number;
    gridColumns?: "auto" | number;
  };
};

export default {
  count: 3,
  concurrency: 3,
  basePort: 47000,
  includeBaseline: true,
  agent: "codex",

  cursor: {
    bin: "agent",
    model: "Composer 2.5",
    outputFormat: "stream-json",
    timeoutMs: 10 * 60_000,
    // command: "agent -p --trust --model {model} --output-format {outputFormat} {prompt}",
  },

  codex: {
    bin: "codex",
    model: "gpt-5.4",
    reasoningEffort: "low",
    sandbox: "workspace-write",
    approvalPolicy: "never",
    timeoutMs: 10 * 60_000,
    // Use this instead if your Codex CLI shape differs:
    // command: "codex exec --model {model} --config 'model_reasoning_effort=\\"{reasoningEffort}\\"' --config 'approval_policy=\\"{approvalPolicy}\\"' --sandbox {sandbox} --color never {prompt}",
  },

  app: {
    prepareCommand: "pnpm install --frozen-lockfile",
    devCommand: "pnpm dev --port {port}",
    url: "http://127.0.0.1:{port}",
    healthPath: "/",
    readinessTimeoutMs: 90_000,
  },

  checks: {
    commands: ["pnpm lint", "pnpm typecheck"],
    allowFailure: true,
  },

  routes: ["/"],
  viewports: [
    { name: "desktop", width: 1440, height: 1000 },
    { name: "laptop", width: 1280, height: 900 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "mobile", width: 390, height: 844 },
  ],

  prompt: {
    base: \`
Generate one strong UI direction for this app.
Focus on visual design only.
Do not change product behavior, routes, APIs, auth, database code, or tests.
Keep changes small enough to review.
    \`,
    variants: [
      "Minimal Swiss SaaS",
      "Maximalist neon chaos — tons of color, crazy visuals, borderline psychotic",
      "Dark premium Linear-style",
      "Warm editorial landing page",
      "Playful startup aesthetic",
      "Enterprise dashboard polish",
      "Bold high-contrast marketing UI",
    ],
  },

  files: {
    include: ["src/**/*", "app/**/*", "components/**/*", "styles/**/*", "pages/**/*"],
    exclude: ["**/node_modules/**", "**/.next/**", "**/dist/**", "**/build/**"],
  },

  guards: {
    allowPackageChanges: false,
    allowLockfileChanges: false,
    forbiddenGlobs: ["**/.env*", "**/migrations/**", "**/prisma/**", "**/supabase/**", "**/drizzle/**", "**/api/**"],
    maxFilesChanged: 80,
  },

  harness: {
    host: "127.0.0.1",
    port: 8787,
    open: true,
    persistServersOnExit: false,
    autoRefresh: false,
    autoRefreshIntervalMs: 10_000,
    gridColumns: "auto",
  },
} satisfies StylesIteratorConfig;
`;

const mjsConfig = `export default {
  count: 3,
  concurrency: 3,
  basePort: 47000,
  includeBaseline: true,
  agent: "codex",
  cursor: {
    bin: "agent",
    model: "Composer 2.5",
    outputFormat: "stream-json",
    timeoutMs: 10 * 60_000,
  },
  codex: {
    bin: "codex",
    model: "gpt-5.4",
    reasoningEffort: "low",
    sandbox: "workspace-write",
    approvalPolicy: "never",
    timeoutMs: 10 * 60_000,
  },
  app: {
    prepareCommand: "pnpm install --frozen-lockfile",
    devCommand: "pnpm dev --port {port}",
    url: "http://127.0.0.1:{port}",
    healthPath: "/",
  },
  checks: { commands: ["pnpm lint", "pnpm typecheck"], allowFailure: true },
  routes: ["/"],
  harness: {
    autoRefresh: false,
    autoRefreshIntervalMs: 10_000,
    gridColumns: "auto",
  },
  prompt: {
    base: "Generate one strong UI direction. Focus on visual design only.",
    variants: [
      "Minimal Swiss SaaS",
      "Maximalist neon chaos — tons of color, crazy visuals, borderline psychotic",
      "Dark premium Linear-style",
      "Warm editorial landing page",
      "Playful startup aesthetic",
      "Enterprise dashboard polish",
      "Bold high-contrast marketing UI",
    ],
  },
};
`;

export async function initCommand(argv: ParsedArgv, log = new Logger()): Promise<void> {
  const format = getStringFlag(argv.flags, ["format"], "ts");
  const force = getBooleanFlag(argv.flags, ["force", "f"], false);
  const fileName = format === "mjs" ? "styles-iterator.config.mjs" : "styles-iterator.config.ts";
  const target = path.resolve(process.cwd(), fileName);

  if ((await pathExists(target)) && !force) {
    throw new Error(`${fileName} already exists. Pass --force to overwrite.`);
  }

  await fs.writeFile(target, format === "mjs" ? mjsConfig : tsConfig, "utf8");
  log.info(`Created ${fileName}`);
}
