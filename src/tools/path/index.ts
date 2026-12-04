import { sep } from 'node:path';
import * as vscode from 'vscode';
import { formatPathWithLines } from './format';

export function registerPathTools(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand('oh-my-vsc.path.copy', () => copyActiveFilePath(false)),
        vscode.commands.registerCommand('oh-my-vsc.path.copyRelative', () => copyActiveFilePath(true))
    );
}

async function copyActiveFilePath(relative: boolean): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.isUntitled) {
        void vscode.window.showInformationMessage('Open a file in the editor to copy its path with line numbers.');
        return;
    }

    const uri = editor.document.uri;
    const rawPath = relative ? vscode.workspace.asRelativePath(uri, false) : uri.fsPath;
    const separatorSetting = relative ? 'copyRelativePathSeparator' : 'copyPathSeparator';
    const separator = vscode.workspace.getConfiguration('explorer').get<string>(separatorSetting);

    await vscode.env.clipboard.writeText(formatPathWithLines(rawPath, editor.selections, sep, separator));
}
