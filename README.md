# styles-iterator

`styles-iterator` is a local CLI for quickly generating several UI/style variants of an app with Cursor, running each variant in an isolated Git worktree, and comparing them visually in a browser harness.

It is designed for this workflow:

```bash
styles-iterator run \
  --count 6 \
  --concurrency 3 \
  "Make the app feel more premium, modern, and conversion-focused"
```

The CLI will:

1. require a clean base Git worktree by default
2. create one branch and Git worktree per variant
3. run Cursor CLI against each worktree using `Composer 2.5` by default
4. run configured checks such as lint/typecheck
5. commit each successful variant on its own branch
6. run each variant on its own local port
7. open a local harness with baseline and variants side by side
8. let you accept a winner with `cherry-pick`, `squash`, or patch application

## Install from source

```bash
pnpm install
pnpm build
pnpm link --global
```

Or run directly from the built repo:

```bash
node dist/cli.js --help
```

## Initialize config

```bash
styles-iterator init
```

This writes `styles-iterator.config.ts`.

For plain Node environments that cannot import TypeScript config files directly, use:

```bash
styles-iterator init --format mjs
```

## Example config

```ts
import type { StylesIteratorConfig } from "styles-iterator";

export default {
  count: 6,
  concurrency: 3,
  basePort: 47000,
  includeBaseline: true,

  cursor: {
    bin: "cursor-agent",
    model: "Composer 2.5",
    outputFormat: "stream-json",
    timeoutMs: 10 * 60_000,
  },

  app: {
    prepareCommand: "pnpm install --frozen-lockfile",
    devCommand: "pnpm dev -- --host 127.0.0.1 --port {port} --strictPort",
    url: "http://127.0.0.1:{port}",
    healthPath: "/",
  },

  checks: {
    commands: ["pnpm lint", "pnpm typecheck"],
    allowFailure: true,
  },

  routes: ["/", "/pricing", "/dashboard"],
} satisfies StylesIteratorConfig;
```

## Commands

```bash
styles-iterator init [--format ts|mjs] [--force]
styles-iterator doctor [--config <path>]
styles-iterator run [prompt] [--count 6] [--concurrency 3] [--no-open]
styles-iterator list [--session <id>]
styles-iterator diff <variant-id> [--session <id>]
styles-iterator accept <variant-id> [--strategy cherry-pick|squash|apply]
styles-iterator cleanup [session-id] [--delete-branches] [--purge]
```

## Cursor CLI configuration

The default command is equivalent to:

```bash
cursor-agent -p --model "Composer 2.5" --output-format stream-json "<prompt>"
```

If your installed Cursor CLI uses a different command shape, configure it explicitly:

```ts
export default {
  cursor: {
    command: "cursor-agent -p --model {model} --output-format {outputFormat} {prompt}",
    model: "Composer 2.5",
  },
};
```

Values inserted into `cursor.command` are shell-quoted automatically, so multiline prompts and model names with spaces are safe in the template form above.

Supported template variables include:

```text
{prompt}
{model}
{outputFormat}
{variantId}
{variantName}
{sessionId}
{port}
```

## App server configuration

Each variant gets a deterministic port:

```text
basePort + variantIndex
```

By default:

```text
v01 -> 47000
v02 -> 47001
v03 -> 47002
baseline -> 47000 + count
```

Configure your dev command with `{port}`:

```ts
export default {
  app: {
    devCommand: "pnpm dev -- --host 127.0.0.1 --port {port} --strictPort",
    url: "http://127.0.0.1:{port}",
    healthPath: "/",
  },
};
```

## Visual harness

The harness starts at `http://127.0.0.1:8787` by default. It shows:

- baseline app, when enabled
- all successful variants
- route selector
- viewport selector
- zoom control for fitting large viewports
- ready-only filtering
- iframe previews
- diff stat
- Cursor summary
- accept button per committed variant with `cherry-pick`, `squash`, or `apply`

Iframes are fast and simple, but some apps block framing with `X-Frame-Options` or CSP. In those cases, use the `Open` link in each card.

When accepting from the live harness, the baseline dev server is stopped before the selected variant is applied so the baseline preview cannot silently change underneath the comparison.

## Accepting a variant

```bash
styles-iterator accept v03
```

Default strategy is `cherry-pick`.

Other strategies:

```bash
styles-iterator accept v03 --strategy squash
styles-iterator accept v03 --strategy apply
```

## Cleanup

Stop servers and remove worktrees:

```bash
styles-iterator cleanup
```

Also delete generated branches and local session state:

```bash
styles-iterator cleanup --delete-branches --purge
```

## Safety model

`styles-iterator` intentionally isolates generated changes in Git worktrees, but Cursor still runs with access to the files inside each worktree and may execute commands depending on your Cursor CLI permissions. Run this only in repositories and environments you trust.

The default guard rails fail variants that change:

- `package.json`
- lockfiles
- `.env*`
- migrations/database/auth/API-looking paths
- more than 80 files

You can relax those in config when needed.
