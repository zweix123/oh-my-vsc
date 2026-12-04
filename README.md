# Oh My VSC

## Overview

Oh My VSC is a personal toolbox extension for desktop VS Code that bundles everyday editing utilities into a single extension.

## Install

Requires desktop VS Code 1.74 or newer. Press `F1` to open the Command Palette, choose **Extensions: Install from VSIX...**, and select the `.vsix` package.

### Build from Source

With Node.js 22 or newer, run the following commands from the repository root:

```sh
npm ci
npm run package -- --out oh-my-vsc.vsix
```

The package is written to the repository root. You can also install it from the same directory with `code --install-extension ./oh-my-vsc.vsix`.

## Usage

| Tool | Description |
| --- | --- |
| [JSON Tools](docs/json.md) | Inspect and write back JSON string values on hover, minify JSON, and escape or unescape text. |
| [Path Tools](docs/path.md) | Copy the active file's absolute or workspace-relative path with cursor line number or selection line range. |

## Develop

With Node.js 22 or newer, run `npm ci` in the repository root. Open the repository in VS Code and press `F5` to compile and launch an Extension Development Host. Run `npm test` to compile and execute all unit and contract tests.

Tools live by domain under `src/tools/` and are registered in `src/extension.ts`. When adding a tool, add user docs under `docs/` and update the Usage table above. See [AGENTS.md](AGENTS.md) for architecture, naming, and contribution conventions.
