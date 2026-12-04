export function minifyJson(text: string): string {
    // Validate first so removing whitespace preserves the original JSON tokens.
    JSON.parse(text);

    let inString = false;
    return text.replace(/"|\\.|[ \t\r\n]+/g, token => {
        if (token === '"') {
            inString = !inString;
            return token;
        }
        return inString ? token : '';
    });
}

export function unescapeJsonString(text: string): string {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'string') {
        throw new Error('Expected a quoted JSON string.');
    }
    return value;
}
