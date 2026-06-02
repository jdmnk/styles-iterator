# styles-iterator

Generate, run, and visually compare AI-produced UI variants in isolated Git worktrees.

`styles-iterator` is for frontend developers and product teams using Cursor who want to explore several visual directions for a real app without mixing speculative AI changes into the main worktree.

```bash
styles-iterator run --count 6 --concurrency 3 "Make the app feel more premium, modern, and conversion-focused"
```

Example CLI surface:

```text
styles-iterator

Generate multiple AI-produced UI variants in isolated git worktrees, run them on separate ports, and compare them visually in a local browser harness.

Usage:
  styles-iterator init [--format ts|mjs] [--force]
  styles-iterator doctor [--config <path>]
  styles-iterator run [prompt] [--count 6] [--concurrency 3] [--model "Composer 2.5"] [--no-open] [--no-serve]
  styles-iterator list [--session <id>]
  styles-iterator diff <variant-id> [--session <id>]
  styles-iterator accept <variant-id> [--strategy cherry-pick|squash|apply] [--session <id>] [--cleanup]
  styles-iterator cleanup [session-id] [--delete-branches] [--purge]
```

## Status

This repository is ready for source installs. The npm package is not published yet, so do not use `npm install -g styles-iterator` until a release has been published and verified.

Fastest path from a cloned checkout:

```bash
pnpm install --frozen-lockfile && pnpm build && node dist/cli.js --help
```

Requirements:

- Node.js 20.11 or newer
- pnpm 10
- Git
- Cursor CLI available as `cursor-agent`, or a custom command configured in `styles-iterator.config.*`

## What It Does

The CLI will:

1. require a clean base Git worktree by default
2. create one branch and Git worktree per variant
3. run Cursor CLI against each worktree using `Composer 2.5` by default
4. run configured checks such as lint and typecheck
5. commit each successful variant on its own branch
6. run each variant on its own local port
7. open a local harness with baseline and variants side by side
8. let you accept a winner with `cherry-pick`, `squash`, or patch application

## Install From Source

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm link --global
```

Then verify the linked CLI:

```bash
styles-iterator --help
styles-iterator --version
```

To run without linking:

```bash
node dist/cli.js --help
```

## Initialize Config

```bash
styles-iterator init
```

This writes `styles-iterator.config.ts`.
The generated TypeScript config includes a local config type, so editor type-checking works even when `styles-iterator` is installed globally or linked from source instead of added to the target repo's dependencies.

For plain Node environments that cannot import TypeScript config files directly, use:

```bash
styles-iterator init --format mjs
```

## Example Config

```ts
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
};
```

## Commands

```bash
styles-iterator init [--format ts|mjs] [--force]
styles-iterator doctor [--config <path>]
styles-iterator run [prompt] [--count 6] [--concurrency 3] [--model "Composer 2.5"] [--no-open] [--no-serve]
styles-iterator list [--session <id>]
styles-iterator diff <variant-id> [--session <id>]
styles-iterator accept <variant-id> [--strategy cherry-pick|squash|apply] [--session <id>] [--cleanup]
styles-iterator cleanup [session-id] [--delete-branches] [--purge]
```

## Cursor CLI Configuration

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

## App Server Configuration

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

## Visual Harness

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

## Accepting A Variant

```bash
styles-iterator accept v03
```

Default strategy is `cherry-pick`.

Other strategies:

```bash
styles-iterator accept v03 --strategy squash
styles-iterator accept v03 --strategy apply
```

## Cleanup And Removal

Stop servers and remove worktrees:

```bash
styles-iterator cleanup
```

Also delete generated branches and local session state:

```bash
styles-iterator cleanup --delete-branches --purge
```

Unlink a source install:

```bash
pnpm unlink --global styles-iterator
```

Remove generated local state manually if needed:

```bash
rm -rf .styles-iterator
```

## Validate This Repo

```bash
pnpm run check
```

Before publishing a package:

```bash
npm publish --dry-run
```

## Safety Model

`styles-iterator` intentionally isolates generated changes in Git worktrees, but Cursor still runs with access to the files inside each worktree and may execute commands depending on your Cursor CLI permissions. Run this only in repositories and environments you trust.

The default guard rails fail variants that change:

- `package.json`
- lockfiles
- `.env*`
- migrations, database, auth, or API-looking paths
- more than 80 files

You can relax those in config when needed.

## Project Links

- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [License](LICENSE)
