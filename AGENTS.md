# Oh My VSC Project Guide

Oh My VSC is a personal toolbox extension for desktop VS Code. Independent tools are organized by domain and packaged into a single VSIX. User-facing installation and usage docs live in [README.md](README.md) and `docs/`.

This file is the single source of truth for architecture, conventions, and verification workflows.

## Architecture & Module Boundaries

- **Thin entrypoint**: `src/extension.ts` only invokes `register<Domain>Tools(context)` for each tool domain.
- **Domain isolation**: Group features under `src/tools/<domain>/`. Check existing domains before creating a new one.
- **Domain entrypoint**: Each domain exports `register<Domain>Tools(context: ExtensionContext): void` from `src/tools/<domain>/index.ts` and pushes all disposables (commands, providers, listeners, timers) into `context.subscriptions`.
- **Pure logic separation**: Keep parsing, formatting, and transformation logic in standalone modules that do not import `vscode` (see `src/tools/json/transforms.ts` and `src/tools/path/format.ts`), so they can be unit tested directly with `node --test`.
- **Shared utilities**: If multiple domains genuinely need shared code, place it under `src/shared/`. Tool domains must never import from another tool domain.
- **Reference examples**: Follow `src/tools/json/` (multi-feature domain) and `src/tools/path/` (compact command domain).

## Naming & Contribution Conventions

- **Language**: Use English consistently across all UI text, commands, notifications, comments, `README.md`, `docs/`, and `AGENTS.md`.
- **File names**: Use `kebab-case.ts` for source files, `test/<domain>.test.cjs` for unit tests, and `docs/<domain>.md` for user docs.
- **Public commands**:
  - ID: `oh-my-vsc.<domain>.<action>` (domain in `kebab-case`, action in `camelCase`).
  - Category: `Oh My VSC`.
  - Title: `<Domain>: <Action>` (e.g., `JSON: Minify`, `Path: Copy Active File Path`).
  - Every public command must be declared in `package.json` under `contributes.commands` and registered with the exact same ID in code.
- **Internal commands** (not user-facing, e.g., hover links):
  - ID: `_oh-my-vsc.<domain>.<name>`.
  - Do not declare internal commands in `package.json`.
- **Settings** (when needed): Prefix with `oh-my-vsc.<domain>.<setting>` and provide sensible defaults so every tool works out of the box.
- **Storage & state keys**:
  - `workspaceState` / `globalState` keys: `<domain>.<key>` (or existing domain-scoped prefix).
  - `globalStorageUri` subdirectories: `<domain>-<feature>`.
- **Activation events**:
  - VS Code 1.74+ activates contributed commands automatically; do not add `onCommand:*` entries.
  - Only add `activationEvents` (such as `onLanguage:*` or `onStartupFinished`) when a feature must trigger passively without a command, and keep startup work minimal.

## Guardrails (Do Not)

- **Zero runtime dependencies by default**: Do not add packages to `dependencies` in `package.json` without explicit user approval. Keep the build on plain `tsc` rather than introducing bundlers unless strictly needed.
- **No cross-domain imports**: `src/tools/<domainA>/` must never import from `src/tools/<domainB>/`.
- **No untested pure logic**: Do not bury non-trivial string/path/data logic inside VS Code command handlers where `node --test` cannot reach it.
- **No undocumented features**: Do not add or rename user-facing commands without updating `package.json`, `docs/<domain>.md`, and the Usage table in `README.md`.

## Checklist for Adding a New Tool Domain

1. Create `src/tools/<domain>/index.ts` exporting `register<Domain>Tools(context)`.
2. Extract pure logic into separate `vscode`-free files in `src/tools/<domain>/`.
3. Register the domain in `src/extension.ts`.
4. Declare public commands (and any required `activationEvents` or settings) in `package.json`.
5. Add unit tests in `test/<domain>.test.cjs`.
6. Add user documentation in `docs/<domain>.md` and link it in the `README.md` Usage table.
7. Run `npm test` (runs TypeScript compilation, unit tests, and `test/manifest.test.cjs` contract checks).
8. Press `F5` in VS Code to verify interactive behavior in an Extension Development Host.

## Build, Test, and Packaging

- **Runtime**: Node.js 22 or newer (`npm ci` to install dev dependencies; update `package-lock.json` whenever dependencies change).
- **Test**: `npm test` compiles `src/` to `out/` and automatically discovers and runs all `test/*.test.cjs` files via `node --test`, including manifest and architecture contract checks in `test/manifest.test.cjs`.
- **Package**: When changing packaging, manifest fields, or runtime assets, run `npm run package`, verify `package.json` `files` covers all required outputs, and test installing the generated `.vsix` in a clean VS Code profile.
- **VS Code API compatibility**: Keep all VS Code API usage compatible with `engines.vscode` in `package.json`. If a newer API is required, update `engines.vscode`, `@types/vscode`, and the minimum version note in `README.md` together.
