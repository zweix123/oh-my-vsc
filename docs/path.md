# Path Tools

Open the file you want to reference, press `F1` to open the Command Palette, and run one of the commands below:

- **Oh My VSC: Path: Copy Active File Path** copies the absolute path.
- **Oh My VSC: Path: Copy Relative Path of Active File** copies the workspace-relative path (falls back to the absolute path when the file is outside the workspace).

Both commands append 1-based line numbers to the path. For example, with a workspace-relative path, a cursor on line 12 copies `src/extension.ts:12`, and a selection covering lines 12 to 15 copies `src/extension.ts:12-15`.

When multiple cursors or selections are active, the range spans from the first touched line to the last. If a selection ends at column 0 of the following line, that trailing line is not included.
