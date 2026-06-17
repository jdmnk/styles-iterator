# Changelog

All notable changes to this project are documented here.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses semantic versioning.

## [Unreleased]

### Added

- Claude Code CLI support as a generator, now the default agent, using a cheap `haiku` model by default.
- In-harness iteration: reroll a variant, continue it with a custom prompt, and add a new variation while the harness is running — no need to restart `serve`.
- Live per-variant progress in the harness (status, changed-file count, rebuilding overlay) and a one-time auto refresh once a preview becomes ready.
- `cleanup --all` to clear every session at once; combined with `--purge` it removes the entire `.styles-iterator` directory, including state left by interrupted runs.
- A cleanup reminder printed when a `run` or `serve` session is interrupted.
- A brand logo, served as the harness favicon and shown in the header.

### Changed

- Redesigned the harness: a deterministic CSS-grid board with a column selector, per-card Focus (full width), Widen/Narrow span controls, and a drag-to-resize corner handle, replacing the previous draggable/resizable windows (and the `gridstack` dependency).
- `styles-iterator init` now derives its output from a single canonical example config instead of duplicated inline templates.

## [0.1.0] - 2026-06-01

### Added

- Initial `styles-iterator` CLI for creating AI-generated UI variants in isolated Git worktrees.
- Local browser harness for comparing baseline and variant apps across routes and viewports.
- Commands for initializing config, running variants, listing sessions, viewing diffs, accepting a winner, cleaning up, and checking the local environment.
- Default guard rails for package files, lockfiles, environment files, migration paths, API-like paths, and large generated changes.
