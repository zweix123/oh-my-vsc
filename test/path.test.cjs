const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
    formatLineRange,
    formatPathWithLines,
    normalizePathSeparator
} = require('../out/tools/path/format');

test('formats a single cursor line as 1-based', () => {
    assert.equal(
        formatLineRange([{ start: { line: 11, character: 4 }, end: { line: 11, character: 4 } }]),
        '12'
    );
});

test('formats a multi-line selection and excludes trailing line at column 0', () => {
    assert.equal(
        formatLineRange([{ start: { line: 11, character: 0 }, end: { line: 14, character: 5 } }]),
        '12-15'
    );
    assert.equal(
        formatLineRange([{ start: { line: 11, character: 0 }, end: { line: 15, character: 0 } }]),
        '12-15'
    );
    assert.equal(
        formatLineRange([{ start: { line: 11, character: 0 }, end: { line: 12, character: 0 } }]),
        '12'
    );
});

test('merges multiple cursors and selections across the full span', () => {
    assert.equal(
        formatLineRange([
            { start: { line: 20, character: 2 }, end: { line: 22, character: 0 } },
            { start: { line: 4, character: 1 }, end: { line: 6, character: 3 } }
        ]),
        '5-22'
    );
});

test('normalizes path separators only when explicitly configured', () => {
    assert.equal(normalizePathSeparator('src\\tools\\path.ts', '\\', '/'), 'src/tools/path.ts');
    assert.equal(normalizePathSeparator('src/tools/path.ts', '/', '\\'), 'src\\tools\\path.ts');
    assert.equal(normalizePathSeparator('src/tools/path.ts', '/', 'auto'), 'src/tools/path.ts');
    assert.equal(normalizePathSeparator('src/tools/path.ts', '/', undefined), 'src/tools/path.ts');
});

test('combines normalized path and formatted line range', () => {
    assert.equal(
        formatPathWithLines(
            'src\\extension.ts',
            [{ start: { line: 11, character: 0 }, end: { line: 14, character: 2 } }],
            '\\',
            '/'
        ),
        'src/extension.ts:12-15'
    );
});
