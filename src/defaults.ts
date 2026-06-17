import type { NormalizedConfig, StylesIteratorConfig } from "./types.js";

const defaultVariantNames = [
  "Minimal Swiss SaaS",
  "Neo-brutalist chaos — tons of color, crazy visuals, borderline psychotic",
  "Dark elegant — high-craft and refined, soft depth, restrained accent, no pure black",
  "Warm editorial landing page",
  "Playful startup aesthetic",
  "Enterprise dashboard polish",
  "Bold high-contrast marketing UI",
  "Calm productivity app polish",
  "Luxury fintech dashboard",
];

export function normalizeConfig(input: StylesIteratorConfig = {}): NormalizedConfig {
  const count = Math.max(1, Math.floor(input.count ?? 3));
  const variants = input.prompt?.variants?.length ? input.prompt.variants : defaultVariantNames;

  return {
    agent: input.agent ?? "claude",
    count,
    concurrency: Math.max(1, Math.floor(input.concurrency ?? Math.min(3, count))),
    basePort: input.basePort ?? 47000,
    includeBaseline: input.includeBaseline ?? true,
    requireClean: input.requireClean ?? true,
    worktreeRoot: input.worktreeRoot,
    cursor: {
      bin: input.cursor?.bin ?? "agent",
      command: input.cursor?.command,
      args: input.cursor?.args ?? ["-p", "--trust", "--model", "{model}", "--output-format", "{outputFormat}", "{prompt}"],
      model: input.cursor?.model ?? "Composer 2.5",
      outputFormat: input.cursor?.outputFormat ?? "stream-json",
      timeoutMs: input.cursor?.timeoutMs ?? 10 * 60_000,
      env: input.cursor?.env,
    },
    codex: {
      bin: input.codex?.bin ?? "codex",
      command: input.codex?.command,
      args: input.codex?.args ?? [
        "exec",
        "--model",
        "{model}",
        "--config",
        "model_reasoning_effort=\"{reasoningEffort}\"",
        "--config",
        "approval_policy=\"{approvalPolicy}\"",
        "--sandbox",
        "{sandbox}",
        "--color",
        "never",
        "{prompt}",
      ],
      model: input.codex?.model ?? "gpt-5.4",
      reasoningEffort: input.codex?.reasoningEffort ?? "low",
      sandbox: input.codex?.sandbox ?? "workspace-write",
      approvalPolicy: input.codex?.approvalPolicy ?? "never",
      timeoutMs: input.codex?.timeoutMs ?? 10 * 60_000,
      env: input.codex?.env,
    },
    claude: {
      bin: input.claude?.bin ?? "claude",
      command: input.claude?.command,
      args: input.claude?.args ?? [
        "-p",
        "--model",
        "{model}",
        "--permission-mode",
        "{permissionMode}",
        "--output-format",
        "{outputFormat}",
        "{prompt}",
      ],
      model: input.claude?.model ?? "haiku",
      outputFormat: input.claude?.outputFormat ?? "text",
      permissionMode: input.claude?.permissionMode ?? "acceptEdits",
      timeoutMs: input.claude?.timeoutMs ?? 10 * 60_000,
      env: input.claude?.env,
    },
    app: {
      prepareCommand: input.app?.prepareCommand,
      devCommand: input.app?.devCommand ?? "pnpm dev --port {port}",
      url: input.app?.url ?? "http://127.0.0.1:{port}",
      healthPath: input.app?.healthPath ?? "/",
      readinessTimeoutMs: input.app?.readinessTimeoutMs ?? 90_000,
      env: input.app?.env,
    },
    checks: {
      commands: input.checks?.commands ?? [],
      allowFailure: input.checks?.allowFailure ?? true,
      timeoutMs: input.checks?.timeoutMs ?? 5 * 60_000,
    },
    prompt: {
      base: input.prompt?.base ?? [
        "Generate one strong UI direction for this app.",
        "Focus on visual design and presentational code.",
        "Do not change product behavior, routes, APIs, auth, database code, or tests unless explicitly required for styling.",
        "Keep changes reviewable and coherent across the configured routes.",
      ].join("\n"),
      variants,
    },
    routes: input.routes?.length ? input.routes : ["/"],
    viewports: input.viewports?.length
      ? input.viewports
      : [
          { name: "desktop", width: 1440, height: 1000 },
          { name: "laptop", width: 1280, height: 900 },
          { name: "tablet", width: 768, height: 1024 },
          { name: "mobile", width: 390, height: 844 },
        ],
    files: {
      include: input.files?.include ?? ["app/**/*", "src/**/*", "components/**/*", "styles/**/*", "pages/**/*"],
      exclude: input.files?.exclude ?? ["**/node_modules/**", "**/.next/**", "**/dist/**", "**/build/**"],
    },
    guards: {
      allowPackageChanges: input.guards?.allowPackageChanges ?? false,
      allowLockfileChanges: input.guards?.allowLockfileChanges ?? false,
      forbiddenGlobs: input.guards?.forbiddenGlobs ?? [
        "**/.env*",
        "**/migrations/**",
        "**/prisma/**",
        "**/supabase/**",
        "**/drizzle/**",
        "**/auth/**",
        "**/api/**",
      ],
      maxFilesChanged: input.guards?.maxFilesChanged ?? 80,
    },
    harness: {
      host: input.harness?.host ?? "127.0.0.1",
      port: input.harness?.port ?? 8787,
      open: input.harness?.open ?? true,
      mode: input.harness?.mode ?? "iframe",
      persistServersOnExit: input.harness?.persistServersOnExit ?? false,
      autoRefresh: input.harness?.autoRefresh ?? false,
      autoRefreshIntervalMs: normalizeRefreshInterval(input.harness?.autoRefreshIntervalMs),
      gridColumns: normalizeGridColumns(input.harness?.gridColumns ?? 2),
    },
  };
}

function normalizeRefreshInterval(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 10_000;
  return Math.max(1_000, Math.floor(value));
}

function normalizeGridColumns(value: "auto" | number | undefined): "auto" | number {
  if (value === "auto" || value === undefined) return "auto";
  if (typeof value !== "number" || !Number.isFinite(value)) return "auto";
  return Math.min(6, Math.max(1, Math.floor(value)));
}
