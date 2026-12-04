import * as vscode from 'vscode';
import { findStringLiteral } from './string-literal';
import { registerStringValueFiles } from './string-value-files';

const openCommand = '_oh-my-vsc.json.stringValueInline.open';
type OpenMode = 'independent' | 'writeBack';

interface StringValueLocation {
    uri: string;
    version: number;
    line: number;
    character: number;
}

export function registerJsonStringValueInline(context: vscode.ExtensionContext): void {
    const openFile = registerStringValueFiles(context);

    context.subscriptions.push(
        vscode.languages.registerHoverProvider('json', {
            provideHover(document, position) {
                const match = getStringValueAtPosition(document, position);
                if (!match) {
                    return;
                }

                const location: StringValueLocation = {
                    uri: document.uri.toString(),
                    version: document.version,
                    line: position.line,
                    character: position.character
                };
                const link = (label: string, mode: OpenMode) => {
                    const args = encodeURIComponent(JSON.stringify([location, mode]));
                    return `[${label}](<command:${openCommand}?${args}>)`;
                };
                const preview = new vscode.MarkdownString().appendCodeblock(match.text, 'text');
                const actions = new vscode.MarkdownString(link('Open', 'independent') + ' | ' + link('Open With Write Back', 'writeBack'));
                actions.isTrusted = { enabledCommands: [openCommand] };

                return new vscode.Hover([preview, actions], match.range);
            }
        }),
        vscode.commands.registerCommand(openCommand, async (location: StringValueLocation, mode: OpenMode) => {
            if (!location || (mode !== 'independent' && mode !== 'writeBack')) {
                return;
            }
            try {
                const document = vscode.workspace.textDocuments.find(candidate =>
                    candidate.uri.toString() === location.uri && candidate.version === location.version);
                const match = document?.languageId === 'json'
                    ? getStringValueAtPosition(document, new vscode.Position(location.line, location.character))
                    : undefined;
                if (!document || !match) {
                    void vscode.window.showInformationMessage('Hover over the JSON string value again to open it.');
                    return;
                }

                await openFile(match.text, mode === 'writeBack' ? { document, range: match.range } : undefined);
            } catch (error) {
                void vscode.window.showErrorMessage('Could not open the JSON string. ' + error);
            }
        })
    );
}

function getStringValueAtPosition(document: vscode.TextDocument, position: vscode.Position) {
    const line = document.lineAt(position.line).text;
    const match = findStringLiteral(line, position.character);
    if (!match) {
        return;
    }

    let following = line.slice(match.end).trimStart();
    for (let index = position.line + 1; !following && index < document.lineCount; index++) {
        following = document.lineAt(index).text.trimStart();
    }
    if (following.startsWith(':')) {
        return;
    }

    return {
        text: match.text,
        range: new vscode.Range(position.line, match.start, position.line, match.end)
    };
}
