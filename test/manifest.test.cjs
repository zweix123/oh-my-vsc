const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const rootDir = path.resolve(__dirname, '..');
const toolsDir = path.join(rootDir, 'src', 'tools');
const docsDir = path.join(rootDir, 'docs');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

function listToolDomains() {
    return fs.readdirSync(toolsDir, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .sort();
}

function collectTsFiles(dir) {
    const files = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectTsFiles(fullPath));
        } else if (entry.isFile() && entry.name.endsWith('.ts')) {
            files.push(fullPath);
        }
    }
    return files;
}

test('contributed commands follow naming, category, and domain-prefixed title conventions', () => {
    const commands = pkg.contributes?.commands ?? [];
    const domains = new Set(listToolDomains());
    const seen = new Set();

    for (const item of commands) {
        assert.ok(!seen.has(item.command), `Duplicate command ID in package.json: ${item.command}`);
        seen.add(item.command);

        const match = /^oh-my-vsc\.([a-z][a-z0-9-]*)\.([a-z][a-zA-Z0-9]*)$/.exec(item.command);
        assert.ok(match, `Invalid command ID format: ${item.command}`);
        assert.ok(domains.has(match[1]), `Command domain "${match[1]}" has no matching src/tools/${match[1]}/ directory`);
        assert.equal(item.category, 'Oh My VSC', `Command "${item.command}" must use category "Oh My VSC"`);
        assert.match(item.title, /^[A-Za-z0-9 ]+: .+/, `Command title "${item.title}" must use "<Domain>: <Action>" format`);
    }
});

test('declared commands match source registrations and internal commands stay private', () => {
    const declared = new Set((pkg.contributes?.commands ?? []).map(item => item.command));
    const publicInSource = new Set();
    const internalInSource = new Set();

    for (const file of collectTsFiles(toolsDir)) {
        const content = fs.readFileSync(file, 'utf8');
        for (const match of content.matchAll(/['"](_?oh-my-vsc\.[^'"]+)['"]/g)) {
            const id = match[1];
            if (id.startsWith('_oh-my-vsc.')) {
                internalInSource.add(id);
            } else {
                publicInSource.add(id);
            }
        }
    }

    assert.deepEqual([...publicInSource].sort(), [...declared].sort());

    for (const id of internalInSource) {
        assert.ok(!declared.has(id), `Internal command "${id}" must not be declared in package.json`);
        assert.match(
            id,
            /^_oh-my-vsc\.[a-z][a-z0-9-]*\.[a-z][a-zA-Z0-9.]*$/,
            `Invalid internal command ID format: ${id}`
        );
    }
});

test('each tool domain has an index entrypoint, user doc, and no cross-domain imports', () => {
    const domains = listToolDomains();

    for (const domain of domains) {
        const domainDir = path.join(toolsDir, domain);
        assert.ok(
            fs.existsSync(path.join(domainDir, 'index.ts')),
            `Missing entrypoint: src/tools/${domain}/index.ts`
        );
        assert.ok(
            fs.existsSync(path.join(docsDir, `${domain}.md`)),
            `Missing user documentation: docs/${domain}.md`
        );

        for (const file of collectTsFiles(domainDir)) {
            const content = fs.readFileSync(file, 'utf8');
            for (const match of content.matchAll(/from\s+['"](\.\.[^'"]+)['"]/g)) {
                const resolved = path.resolve(path.dirname(file), match[1]);
                const relToTools = path.relative(toolsDir, resolved);
                if (!relToTools.startsWith('..')) {
                    const targetDomain = relToTools.split(path.sep)[0];
                    assert.equal(
                        targetDomain,
                        domain,
                        `Cross-domain import from "${domain}" to "${targetDomain}" in ${path.relative(rootDir, file)}`
                    );
                }
            }
        }
    }
});
