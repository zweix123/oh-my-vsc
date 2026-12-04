export interface LineSelection {
    start: { line: number; character: number };
    end: { line: number; character: number };
}

export function formatLineRange(selections: readonly LineSelection[]): string {
    if (selections.length === 0) {
        throw new Error('At least one selection is required.');
    }

    let firstLine = Infinity;
    let lastLine = 0;
    for (const { start, end } of selections) {
        firstLine = Math.min(firstLine, start.line);
        const lastSelectedLine = end.character === 0 && end.line > start.line ? end.line - 1 : end.line;
        lastLine = Math.max(lastLine, lastSelectedLine);
    }

    return firstLine === lastLine ? String(firstLine + 1) : `${firstLine + 1}-${lastLine + 1}`;
}

export function normalizePathSeparator(
    filePath: string,
    currentSeparator: string,
    preferredSeparator?: string
): string {
    if (preferredSeparator === '/' || preferredSeparator === '\\') {
        return filePath.split(currentSeparator).join(preferredSeparator);
    }
    return filePath;
}

export function formatPathWithLines(
    filePath: string,
    selections: readonly LineSelection[],
    currentSeparator: string,
    preferredSeparator?: string
): string {
    const normalizedPath = normalizePathSeparator(filePath, currentSeparator, preferredSeparator);
    return `${normalizedPath}:${formatLineRange(selections)}`;
}
