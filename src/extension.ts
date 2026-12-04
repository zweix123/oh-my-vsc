import type { ExtensionContext } from 'vscode';
import { registerJsonTools } from './tools/json';
import { registerPathTools } from './tools/path';

export function activate(context: ExtensionContext): void {
    registerJsonTools(context);
    registerPathTools(context);
}
