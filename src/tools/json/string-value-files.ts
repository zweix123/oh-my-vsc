import { createHash, randomUUID } from 'node:crypto';
import * as vscode from 'vscode';

interface WriteBackSource {
    uri: string;
    offset: number;
    length: number;
    hash: string;
}

function hash(text: string): string {
    return createHash('sha256').update(text, 'utf16le').digest('hex');
}

function openTabUris(): Set<string> {
    const uris = new Set<string>();
    for (const group of vscode.window.tabGroups.all) {
        for (const { input } of group.tabs) {
            if (input instanceof vscode.TabInputText || input instanceof vscode.TabInputCustom || input instanceof vscode.TabInputNotebook) {
                uris.add(input.uri.toString());
            } else if (input instanceof vscode.TabInputTextDiff || input instanceof vscode.TabInputNotebookDiff) {
                uris.add(input.original.toString());
                uris.add(input.modified.toString());
            }
        }
    }
    return uris;
}

export function registerStringValueFiles(context: vscode.ExtensionContext) {
    const directory = vscode.Uri.joinPath(context.globalStorageUri, 'json-string-value-inline');
    const stateKey = 'jsonStringValueInline.files';
    const saved = context.workspaceState.get<Record<string, WriteBackSource | null>>(stateKey, {});
    const files = new Map(Object.entries(saved));
    const persist = () => context.workspaceState.update(stateKey, Object.fromEntries(files));
    let pending = Promise.resolve();
    let cleanupTimer: NodeJS.Timeout | undefined;

    // A close after Save must wait for every already-saved version to reach its source.
    function enqueue(operation: () => Promise<void>) {
        const result = pending.then(operation);
        pending = result.catch(() => {});
        return result;
    }

    async function remove(key: string) {
        try {
            await vscode.workspace.fs.delete(vscode.Uri.parse(key));
        } catch (error) {
            if (!(error instanceof vscode.FileSystemError && error.code === 'FileNotFound')) {
                throw error;
            }
        }
        files.delete(key);
        await persist();
    }

    function scheduleCleanup() {
        if (!files.size) {
            return;
        }
        // Moving a tab between groups may deliver its close and open separately.
        clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(() => {
            void enqueue(async () => {
                let open = openTabUris();
                for (const key of files.keys()) {
                    if (open.has(key)) {
                        continue;
                    }
                    try {
                        await remove(key);
                    } catch (error) {
                        void vscode.window.showWarningMessage('Could not delete the inline file. ' + error);
                    }
                    open = openTabUris();
                }
            });
        }, 150);
    }

    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument(preview => {
            const key = preview.uri.toString();
            if (!files.get(key)) {
                return;
            }
            const text = preview.getText();
            void enqueue(async () => {
                const source = files.get(key);
                if (!source) {
                    return;
                }
                await writeBack(source, text);
                await persist();
            }).catch(error => {
                void vscode.window.showErrorMessage('Could not write back the JSON string. ' + error);
            });
        }),
        vscode.window.tabGroups.onDidChangeTabs(event => {
            if (event.closed.length || event.changed.length) {
                scheduleCleanup();
            }
        }),
        vscode.window.tabGroups.onDidChangeTabGroups(event => {
            if (event.closed.length) {
                scheduleCleanup();
            }
        }),
        { dispose: () => clearTimeout(cleanupTimer) }
    );
    scheduleCleanup();

    return (text: string, target?: { document: vscode.TextDocument; range: vscode.Range }) => {
        const source = target ? {
            uri: target.document.uri.toString(),
            offset: target.document.offsetAt(target.range.start),
            length: target.document.getText(target.range).length,
            hash: hash(target.document.getText())
        } : null;
        const uri = vscode.Uri.joinPath(directory, randomUUID() + (source ? '.txt' : '.json'));
        const key = uri.toString();
        return enqueue(async () => {
            await vscode.workspace.fs.createDirectory(directory);
            files.set(key, source);
            try {
                await persist();
                await vscode.workspace.fs.writeFile(uri, Buffer.from(text, 'utf8'));
                const document = await vscode.workspace.openTextDocument(uri);
                await vscode.window.showTextDocument(document, { preview: false, viewColumn: vscode.ViewColumn.Beside });
            } catch (error) {
                await remove(key);
                throw error;
            }
        });
    };
}

async function writeBack(source: WriteBackSource, text: string) {
    if (!openTabUris().has(source.uri)) {
        throw new Error('The source tab was closed.');
    }
    const document = await vscode.workspace.openTextDocument(vscode.Uri.parse(source.uri));
    const before = document.getText();
    if (hash(before) !== source.hash) {
        throw new Error('The source document changed. Reopen the string from the JSON editor.');
    }
    const literal = JSON.stringify(text);
    const end = source.offset + source.length;
    if (before.slice(source.offset, end) === literal) {
        return;
    }
    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, new vscode.Range(document.positionAt(source.offset), document.positionAt(end)), literal);
    if (!(await vscode.workspace.applyEdit(edit))) {
        throw new Error('VS Code could not apply the edit to the source document.');
    }
    source.length = literal.length;
    source.hash = hash(before.slice(0, source.offset) + literal + before.slice(end));
}
