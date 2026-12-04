import type { ExtensionContext } from 'vscode';
import { registerJsonCommands } from './commands';
import { registerJsonStringValueInline } from './string-value-inline';

export function registerJsonTools(context: ExtensionContext): void {
    registerJsonCommands(context);
    registerJsonStringValueInline(context);
}
