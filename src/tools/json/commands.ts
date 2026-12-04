import * as vscode from 'vscode';
import { minifyJson, unescapeJsonString } from './transforms';

export function registerJsonCommands(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand('oh-my-vsc.json.minify', () => transformEditorText('minify', minifyJson)),
        vscode.commands.registerCommand('oh-my-vsc.json.escape', () => transformEditorText('escape', JSON.stringify)),
        vscode.commands.registerCommand('oh-my-vsc.json.unescape', () => transformEditorText('unescape', unescapeJsonString))
    );
}

async function transformEditorText(action: string, transform: (text: string) => string): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        void vscode.window.showInformationMessage('Open a text editor to use JSON commands.');
        return;
    }

    const { document } = editor;
    const ranges: vscode.Range[] = editor.selections.filter(selection => !selection.isEmpty);
    if (ranges.length === 0) {
        ranges.push(new vscode.Range(new vscode.Position(0, 0), document.lineAt(document.lineCount - 1).range.end));
    }

    try {
        const edits = ranges.flatMap(range => {
            const original = document.getText(range);
            const replacement = transform(original);
            return original === replacement ? [] : [{ range, replacement }];
        });
        if (edits.length && !(await editor.edit(builder => {
            for (const { range, replacement } of edits) {
                builder.replace(range, replacement);
            }
        }))) {
            throw new Error('VS Code could not apply the edit.');
        }
    } catch (error) {
        void vscode.window.showErrorMessage('Could not ' + action + ' JSON. ' + error);
    }
}
