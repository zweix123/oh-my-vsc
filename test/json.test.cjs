const assert = require('node:assert/strict');
const { test } = require('node:test');
const { findStringLiteral } = require('../out/tools/json/string-literal');
const { minifyJson, unescapeJsonString } = require('../out/tools/json/transforms');

test('decodes the escaped string under the cursor and returns its full range', () => {
    const prefix = '{"message": ';
    const literal = String.raw`"line\n\"quoted\"\\path\u4e2d"`;
    const line = prefix + literal + ', "other": "plain"}';

    assert.deepEqual(findStringLiteral(line, prefix.length + 10), {
        start: prefix.length,
        end: prefix.length + literal.length,
        text: 'line\n"quoted"\\path中'
    });
});

test('finds plain and empty strings', () => {
    assert.deepEqual(findStringLiteral('"plain"', 2), { start: 0, end: 7, text: 'plain' });
    assert.deepEqual(findStringLiteral('""', 1), { start: 0, end: 2, text: '' });
});

test('ignores the space between strings and invalid literals', () => {
    assert.equal(findStringLiteral(String.raw`["first\n", "second\n"]`, 11), undefined);
    assert.equal(findStringLiteral(String.raw`"invalid\q"`, 3), undefined);
    assert.equal(findStringLiteral('"incomplete', 3), undefined);
});

test('minifies only structural whitespace', () => {
    const literal = String.raw`" a  b \t\n \u0041 \"q\" \\"`;
    const text = ` {\r\n\t"same key": ${literal},\r\n "same key": 9007199254740993, "n": 1e+02 \r\n} `;
    const expected = `{"same key":${literal},"same key":9007199254740993,"n":1e+02}`;

    assert.equal(minifyJson(text), expected);
    assert.equal(minifyJson(` ${literal}\n`), literal);
    assert.throws(() => minifyJson('{"n": 1,}'), SyntaxError);
});

test('unescapes one JSON string and rejects other input', () => {
    const text = ' {"message": "中文", "path": "a\\b"}\r\n';

    assert.equal(unescapeJsonString(JSON.stringify(text)), text);
    assert.equal(unescapeJsonString(' ""\n'), '');
    assert.throws(() => unescapeJsonString('{"message": "text"}'), /Expected a quoted JSON string/);
    assert.throws(() => unescapeJsonString(String.raw`"invalid\q"`), SyntaxError);
});
