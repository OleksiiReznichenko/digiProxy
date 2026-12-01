// Prepares the static site for hosting: copies the pages, compiled CSS, scripts
// and assets into dist/ (without SCSS sources or tooling) and verifies that
// every local file referenced by the HTML and CSS exists in the output.
import { cp, rm, mkdir, readdir, stat } from 'node:fs/promises';
import { resolve, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSite } from './site-check.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const dist = resolve(root, 'dist');

const entries = ['index.html', '404.html', '_headers', 'assets', 'pages', 'shared'];
const skip = (path) => extname(path) === '.scss' || path.split(sep).includes('scss');

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
for (const entry of entries) {
    await cp(resolve(root, entry), resolve(dist, entry), {
        recursive: true,
        filter: (source) => !skip(relative(root, source)),
    });
}

const countFiles = async (dir) => {
    let files = 0;
    let bytes = 0;
    for (const item of await readdir(dir, { withFileTypes: true })) {
        const path = resolve(dir, item.name);
        if (item.isDirectory()) {
            const nested = await countFiles(path);
            files += nested.files;
            bytes += nested.bytes;
        } else {
            files += 1;
            bytes += (await stat(path)).size;
        }
    }
    return { files, bytes };
};

const errors = await checkSite(dist);
if (errors.length) {
    console.error(`Build output has ${errors.length} problem(s):\n${errors.join('\n')}`);
    process.exit(1);
}

const { files, bytes } = await countFiles(dist);
console.log(`Built dist/ with ${files} files (${(bytes / 1024 / 1024).toFixed(1)} MB). All local references resolve.`);
