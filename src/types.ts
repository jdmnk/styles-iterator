export type VariantStatus =
  | "pending"
  | "preparing"
  | "generating"
  | "guarding"
  | "checking"
  | "committing"
  | "serving"
  | "ready"
  | "failed"
  | "skipped";

export type CheckStatus = "pending" | "passed" | "failed" | "skipped";

export type AcceptStrategy = "cherry-pick" | "squash" | "apply";

export type AgentKind = "cursor" | "codex" | "claude";

export type HarnessMode = "iframe";

export interface Viewport {
  name: string;
  width: number;
  height: number;
}

export interface CursorConfig {
  /** Executable to run when `command` is not provided. */
  bin?: string;
  /** Full shell command. Template values are shell-quoted. Supports {prompt}, {model}, {outputFormat}, {variantId}, {variantName}, {sessionId}. */
  command?: string;
  /** Argument vector used with `bin`. Supports the same templates. */
  args?: string[];
  model?: string;
  outputFormat?: string;
  timeoutMs?: number;
  env?: Record<string, string>;
}

export interface CodexConfig {
  /** Executable to run when `command` is not provided. */
  bin?: string;
  /** Full shell command. Template values are shell-quoted. Supports {prompt}, {model}, {reasoningEffort}, {sandbox}, {approvalPolicy}, {variantId}, {variantName}, {sessionId}. */
  command?: string;
  /** Argument vector used with `bin`. Supports the same templates. */
  args?: string[];
  model?: string;
  reasoningEffort?: string;
  sandbox?: "read-only" | "workspace-write" | "danger-full-access" | string;
  approvalPolicy?: "untrusted" | "on-request" | "never" | string;
  timeoutMs?: number;
  env?: Record<string, string>;
}

export interface ClaudeConfig {
  /** Executable to run when `command` is not provided. */
  bin?: string;
  /** Full shell command. Template values are shell-quoted. Supports {prompt}, {model}, {outputFormat}, {permissionMode}, {variantId}, {variantName}, {sessionId}. */
  command?: string;
  /** Argument vector used with `bin`. Supports the same templates. */
  args?: string[];
  model?: string;
  outputFormat?: string;
  /** Claude Code permission mode, e.g. "acceptEdits", "bypassPermissions", "default", "plan". */
  permissionMode?: string;
  timeoutMs?: number;
  env?: Record<string, string>;
}

export interface AppConfig {
  /** Optional command run in each worktree before generation/serving, e.g. `pnpm install --frozen-lockfile`. */
  prepareCommand?: string;
  /** Command used to start each variant. Supports {port}, {variantId}, {sessionId}. */
  devCommand?: string;
  /** URL used by the harness. Supports {port}, {variantId}, {sessionId}. */
  url?: string;
  healthPath?: string;
  readinessTimeoutMs?: number;
  env?: Record<string, string>;
}

export interface ChecksConfig {
  commands?: string[];
  allowFailure?: boolean;
  timeoutMs?: number;
}

export interface PromptConfig {
  base?: string;
  variants?: string[];
}

export interface FilesConfig {
  include?: string[];
  exclude?: string[];
}

export interface GuardConfig {
  allowPackageChanges?: boolean;
  allowLockfileChanges?: boolean;
  forbiddenGlobs?: string[];
  maxFilesChanged?: number;
}

export interface HarnessConfig {
  host?: string;
  port?: number;
  open?: boolean;
  mode?: HarnessMode;
  persistServersOnExit?: boolean;
  autoRefresh?: boolean;
  autoRefreshIntervalMs?: number;
  gridColumns?: "auto" | number;
}

export interface StylesIteratorConfig {
  agent?: AgentKind;
  count?: number;
  concurrency?: number;
  basePort?: number;
  includeBaseline?: boolean;
  requireClean?: boolean;
  worktreeRoot?: string;
  cursor?: CursorConfig;
  codex?: CodexConfig;
  claude?: ClaudeConfig;
  app?: AppConfig;
  checks?: ChecksConfig;
  prompt?: PromptConfig;
  routes?: string[];
  viewports?: Viewport[];
  files?: FilesConfig;
  guards?: GuardConfig;
  harness?: HarnessConfig;
}

export interface NormalizedConfig {
  agent: AgentKind;
  count: number;
  concurrency: number;
  basePort: number;
  includeBaseline: boolean;
  requireClean: boolean;
  worktreeRoot?: string;
  cursor: Required<Pick<CursorConfig, "bin" | "model" | "outputFormat" | "timeoutMs">> & Omit<CursorConfig, "bin" | "model" | "outputFormat" | "timeoutMs">;
  codex: Required<Pick<CodexConfig, "bin" | "model" | "reasoningEffort" | "sandbox" | "approvalPolicy" | "timeoutMs">> & Omit<CodexConfig, "bin" | "model" | "reasoningEffort" | "sandbox" | "approvalPolicy" | "timeoutMs">;
  claude: Required<Pick<ClaudeConfig, "bin" | "model" | "outputFormat" | "permissionMode" | "timeoutMs">> & Omit<ClaudeConfig, "bin" | "model" | "outputFormat" | "permissionMode" | "timeoutMs">;
  app: Required<Pick<AppConfig, "devCommand" | "url" | "healthPath" | "readinessTimeoutMs">> & Omit<AppConfig, "devCommand" | "url" | "healthPath" | "readinessTimeoutMs">;
  checks: Required<Pick<ChecksConfig, "commands" | "allowFailure" | "timeoutMs">>;
  prompt: Required<Pick<PromptConfig, "base" | "variants">>;
  routes: string[];
  viewports: Viewport[];
  files: Required<FilesConfig>;
  guards: Required<GuardConfig>;
  harness: Required<Pick<HarnessConfig, "host" | "port" | "open" | "mode" | "persistServersOnExit" | "autoRefresh" | "autoRefreshIntervalMs" | "gridColumns">>;
}

export interface CommandResult {
  command: string;
  cwd: string;
  exitCode: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
}

export interface VariantCheckResult {
  command: string;
  status: CheckStatus;
  exitCode: number | null;
  durationMs: number;
  stdoutTail: string;
  stderrTail: string;
}

export interface VariantGuardResult {
  status: "passed" | "failed" | "skipped";
  messages: string[];
}

export interface VariantRuntime {
  pid?: number;
  port?: number;
  url?: string;
  readyAt?: string;
  logPath?: string;
}

export interface VariantProgress {
  changedCount: number;
}

export type SessionProcessKind = "cursor" | "codex" | "claude" | "prepare" | "check" | "dev-server";

export interface SessionProcess {
  id: string;
  kind: SessionProcessKind;
  pid: number;
  command: string;
  cwd: string;
  startedAt: string;
  variantId?: string;
  logPath?: string;
}

export interface Variant {
  id: string;
  name: string;
  prompt: string;
  branchName: string;
  worktreePath: string;
  port: number;
  url: string;
  status: VariantStatus;
  diffStat?: string;
  changedFiles?: string[];
  summary?: string;
  commitSha?: string;
  acceptedAt?: string;
  acceptedStrategy?: AcceptStrategy;
  checks?: VariantCheckResult[];
  guard?: VariantGuardResult;
  runtime?: VariantRuntime;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  iterationCount?: number;
  lastInstruction?: string;
  progress?: VariantProgress;
}

export interface BaselineRuntime {
  id: "baseline";
  name: string;
  rootPath: string;
  port: number;
  url: string;
  status: "pending" | "serving" | "ready" | "failed" | "skipped";
  runtime?: VariantRuntime;
  error?: string;
}

export interface SessionManifest {
  id: string;
  repoRoot: string;
  repoName: string;
  projectRelativePath?: string;
  baseCommit: string;
  baseBranch: string;
  createdAt: string;
  updatedAt: string;
  stateDir: string;
  worktreeRoot: string;
  configPath?: string;
  harnessUrl?: string;
  baseline?: BaselineRuntime;
  variants: Variant[];
  activeProcesses?: SessionProcess[];
}

export interface RuntimeContext {
  repoRoot: string;
  projectRoot: string;
  projectRelativePath?: string;
  config: NormalizedConfig;
  configPath?: string;
}
