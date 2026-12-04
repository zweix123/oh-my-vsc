export function findStringLiteral(line: string, character: number) {
    let start = -1;

    for (let index = 0; index < line.length; index++) {
        if (start >= 0 && line[index] === '\\') {
            index++;
            continue;
        }
        if (line[index] !== '"') {
            continue;
        }
        if (start < 0) {
            start = index;
            continue;
        }
        if (index < character) {
            start = -1;
            continue;
        }
        if (character < start) {
            return;
        }

        const end = index + 1;
        const literal = line.slice(start, end);
        try {
            const text: string = JSON.parse(literal);
            return { start, end, text };
        } catch {
            // The editor can contain invalid JSON while the user is typing.
        }
        return;
    }
}
