export function helpText(): string {
  return `styles-iterator

Generate multiple AI-produced UI variants in isolated git worktrees, run them on separate ports, and compare them visually in a local browser harness.

Usage:
  styles-iterator init [--format ts|mjs] [--force]
  styles-iterator doctor [--config <path>]
  styles-iterator run [prompt] [--agent cursor|codex|claude] [--count 3] [--concurrency 3] [--model <model>] [--no-open] [--no-serve]
  styles-iterator serve [session-id] [--config <path>] [--no-open]
  styles-iterator list [--session <id>]
  styles-iterator diff <variant-id> [--session <id>]
  styles-iterator accept <variant-id> [--strategy cherry-pick|squash|apply] [--session <id>] [--cleanup]
  styles-iterator cleanup [session-id] [--all] [--delete-branches] [--purge]

Common run flags:
  --count, -n          Number of variants
  --concurrency, -j    Parallel agents / dev servers
  --base-port          First app port. Variants use base-port + index
  --route, -r          Add route to compare. Repeatable
  --agent              Generator to run: cursor, codex, or claude
  --model              Model for the selected agent
  --reasoning          Codex reasoning effort, default: low
  --allow-dirty        Do not require a clean base worktree beyond config edits
  --no-baseline        Do not run the baseline app
  --no-open            Do not open the harness automatically
  --no-serve           Generate variants only; skip dev servers and harness

Serve/resume:
  serve starts dev servers and the harness for an existing session without running generation again.
  resume is an alias for serve.
`;
}
