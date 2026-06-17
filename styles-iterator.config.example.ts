type StylesIteratorConfig = {
  agent?: "cursor" | "codex" | "claude";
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
  claude?: {
    bin?: string;
    command?: string;
    args?: string[];
    model?: string;
    outputFormat?: string;
    permissionMode?: string;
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
  agent: "claude",

  cursor: {
    bin: "agent",
    model: "Composer 2.5",
    outputFormat: "stream-json",
    timeoutMs: 10 * 60_000,
    // Use this instead if your Cursor Agent CLI shape differs:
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
    // command: "codex exec --model {model} --config 'model_reasoning_effort=\"{reasoningEffort}\"' --config 'approval_policy=\"{approvalPolicy}\"' --sandbox {sandbox} --color never {prompt}",
  },

  // Used when agent: "claude". Defaults to a cheap, fast model for iterative styling.
  // The "haiku" alias always resolves to the current Haiku; pin a full id if you prefer.
  claude: {
    bin: "claude",
    model: "haiku",
    outputFormat: "text",
    permissionMode: "acceptEdits",
    timeoutMs: 10 * 60_000,
    // Use this instead if your Claude Code CLI shape differs:
    // command: "claude -p --model {model} --permission-mode {permissionMode} --output-format {outputFormat} {prompt}",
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
    base: `
Generate one strong UI direction for this app.
Focus on visual design only.
Do not change product behavior, routes, APIs, auth, database code, or tests.
Keep changes small enough to review.
    `,
    variants: [
      "Minimal Swiss SaaS",
      "Neo-brutalist chaos — tons of color, crazy visuals, borderline psychotic",
      "Dark elegant — high-craft and refined, soft depth, restrained accent, no pure black",
      "Warm editorial landing page",
      "Playful startup aesthetic",
      "Enterprise dashboard polish",
      "Bold high-contrast marketing UI",
    ],
  },

  files: {
    include: [
      "src/**/*",
      "app/**/*",
      "components/**/*",
      "styles/**/*",
      "pages/**/*",
    ],
    exclude: ["**/node_modules/**", "**/.next/**", "**/dist/**", "**/build/**"],
  },

  guards: {
    allowPackageChanges: false,
    allowLockfileChanges: false,
    forbiddenGlobs: [
      "**/.env*",
      "**/migrations/**",
      "**/prisma/**",
      "**/supabase/**",
      "**/drizzle/**",
      "**/api/**",
    ],
    maxFilesChanged: 80,
  },

  harness: {
    host: "127.0.0.1",
    port: 8787,
    open: true,
    persistServersOnExit: false,
    autoRefresh: false,
    autoRefreshIntervalMs: 10_000,
    gridColumns: 2,
  },
} satisfies StylesIteratorConfig;
