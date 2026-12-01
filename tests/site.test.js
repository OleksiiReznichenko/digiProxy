// Static checks of the pages, scripts and stylesheets.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve, relative } = require('node:path');
const { spawnSync } = require('node:child_process');

const root = resolve(__dirname, '..');
const load = (path) => import(require('node:url').pathToFileURL(resolve(root, path)).href);
const label = (path) => relative(root, path).split('\\').join('/');

// Visible text without tags, comments, scripts and styles.
const visibleText = (html) => html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

test('every local link, script, image and font reference resolves', async () => {
    const { checkSite } = await load('tools/site-check.mjs');
    assert.deepEqual(await checkSite(root), []);
});

test('pages have metadata, allow zooming and load no external scripts', async () => {
    const { listFiles } = await load('tools/site-check.mjs');
    const pages = await listFiles(root, ['.html']);
    assert.ok(pages.length >= 16, `found ${pages.length} pages`);
    for (const page of pages) {
        const html = readFileSync(page, 'utf8');
        const name = label(page);
        assert.match(html, /<html lang="en">/, `${name} declares its language`);
        assert.match(html, /<title>[^<]+\| Digi Proxy|<title>Digi Proxy \|/, `${name} has a title`);
        assert.match(html, /<meta name="description" content="[^"]{20,}">/, `${name} has a description`);
        assert.match(html, /<link rel="icon"/, `${name} has a favicon`);
        assert.doesNotMatch(html, /maximum-scale|user-scalable=no/, `${name} allows zooming`);
        assert.doesNotMatch(html, /<script[^>]+src="(?:https?:)?\/\//, `${name} loads scripts locally`);
        assert.doesNotMatch(html, /href="#"/, `${name} has no placeholder links`);
        assert.doesNotMatch(html, /target="_blank"/, `${name} has no leftover external links`);
    }
});

test('no placeholder data, real addresses or em dashes in visible content', async () => {
    const { listFiles } = await load('tools/site-check.mjs');
    const files = [
        ...await listFiles(root, ['.html']),
        ...(await listFiles(root, ['.js'])).filter((file) => !file.includes('vendor') && !label(file).startsWith('tests/')),
    ];
    for (const file of files) {
        const source = readFileSync(file, 'utf8');
        const text = file.endsWith('.html') ? visibleText(source) : source;
        const name = label(file);
        assert.doesNotMatch(source, /\{hostname\}|lorem ipsum|sed ut perspiciatis/i, `${name} has no placeholder text`);
        assert.doesNotMatch(source, /@(gmail|yahoo|hotmail|outlook|mail)\.(com|ru)/i, `${name} has no real-looking emails`);
        assert.doesNotMatch(source, /dash\.booster\.camp|discord\.gg|t\.me\/|heavens\.pro"/, `${name} has no historical service links`);
        assert.doesNotMatch(text, /\u2014/, `${name} has no em dashes in user-facing text`);
        assert.doesNotMatch(text, /99\.99%|15 Millions|cheapest|pinnacle/i, `${name} makes no unsupported claims`);
    }
});

test('JavaScript files parse', async () => {
    const { listFiles } = await load('tools/site-check.mjs');
    for (const file of await listFiles(root, ['.js', '.mjs'])) {
        const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
        assert.equal(result.status, 0, `${label(file)}: ${result.stderr}`);
    }
});

test('compiled CSS matches the SCSS sources', () => {
    const sass = require('sass');
    const script = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).scripts['build:css'];
    const pairs = [...script.matchAll(/(\S+\.scss):(\S+\.css)/g)];
    assert.ok(pairs.length >= 12);
    for (const [, source, target] of pairs) {
        const compiled = sass.compile(resolve(root, source), { style: 'expanded' }).css.trim();
        const committed = readFileSync(resolve(root, target), 'utf8').trim();
        assert.equal(committed, compiled, `${target} is out of date. Run npm run build:css.`);
    }
});
