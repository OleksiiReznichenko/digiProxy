// Finds broken local references in a static site folder: every src/href in the
// HTML pages and every url() in the stylesheets must point to an existing file.
import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';

const ignoredFolders = new Set(['node_modules', '.git', 'dist', 'tests', 'tools']);

export async function listFiles(dir, extensions, base = dir) {
    const found = [];
    for (const item of await readdir(dir, { withFileTypes: true })) {
        if (ignoredFolders.has(item.name) && dir === base) continue;
        const path = resolve(dir, item.name);
        if (item.isDirectory()) found.push(...await listFiles(path, extensions, base));
        else if (extensions.includes(extname(item.name))) found.push(path);
    }
    return found;
}

const exists = async (path) => {
    try {
        const info = await stat(path);
        if (info.isDirectory()) return exists(resolve(path, 'index.html'));
        return info.isFile();
    } catch {
        return false;
    }
};

const isLocal = (url) => url && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url);

const target = (root, from, url) => {
    const clean = url.split(/[?#]/)[0];
    if (!clean) return null;
    return clean.startsWith('/') ? resolve(root, `.${clean}`) : resolve(dirname(from), clean);
};

export async function checkSite(root) {
    const errors = [];
    const label = (path) => path.slice(root.length + 1).split(sep).join('/');

    for (const page of await listFiles(root, ['.html'])) {
        const html = (await readFile(page, 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
        for (const [, attribute, url] of html.matchAll(/\s(src|href)="([^"]*)"/g)) {
            if (attribute === 'href' && url === '#') {
                errors.push(`${label(page)}: placeholder link href="#"`);
                continue;
            }
            if (!isLocal(url)) continue;
            const path = target(root, page, url);
            if (path && !path.startsWith(root)) errors.push(`${label(page)}: ${url} points outside the site`);
            else if (path && !await exists(path)) errors.push(`${label(page)}: missing ${url}`);
        }
    }

    for (const sheet of await listFiles(root, ['.css'])) {
        const css = await readFile(sheet, 'utf8');
        for (const [, url] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
            if (!isLocal(url) || url.startsWith('data:')) continue;
            const path = target(root, sheet, url);
            if (path && !await exists(path)) errors.push(`${label(sheet)}: missing ${url}`);
        }
    }
    return errors;
}
