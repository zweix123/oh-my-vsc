# JSON Tools

## JSON String Value Inline

Hover over any string value in a `.json` file to preview its decoded content. Object string values, array string items, and top-level strings are all supported. Try hovering over `"message"` in `{"message":"line 1\nline 2"}` to see it rendered across two lines.

The hover provides two actions:

- **Open** opens a temporary `.json` copy beside the current editor. Saving updates only that copy.
- **Open With Write Back** opens a temporary `.txt` file beside the current editor. Each save escapes the content and writes it back into the source JSON string so you can keep editing. Save the source JSON file to persist it to disk. If the source tab was closed or the source document changed, the extension reports a write-back error.

Temporary files are stored under `json-string-value-inline/` in the extension's global storage directory. Closing the last tab for a temporary file deletes it, including `.txt` files whose write-back failed. Save a copy elsewhere before closing if you want to keep it.

After reloading a VS Code window, restored temporary tabs continue to work. If the source JSON tab is also restored with unchanged content, `.txt` files can still write back.

## Minify, Escape, Unescape

Press `F1` to open the Command Palette and run any of the commands below. Each command operates on active selections, or on the entire document when nothing is selected. The result replaces the original text and can be undone.

- **Oh My VSC: JSON: Minify** removes structural spaces, tabs, and newlines while preserving whitespace inside string values. For example, `{ "message": "a b" }` becomes `{"message":"a b"}`.
- **Oh My VSC: JSON: Escape** encodes the text as a double-quoted JSON string. For example, `{"n":1}` becomes `"{\"n\":1}"`.
- **Oh My VSC: JSON: Unescape** decodes a double-quoted JSON string back to plain text. For example, `"{\"n\":1}"` becomes `{"n":1}`.
