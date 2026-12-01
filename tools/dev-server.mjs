// Small static server for local development and for previewing the build.
// Usage: node tools/dev-server.mjs [root]   (root defaults to the project folder)
//
// It mirrors how a static host serves this multi-page site: folders resolve to
// their index.html, folder URLs without a trailing slash are redirected (so the
// pages' relative asset paths keep working) and unknown paths get 404.html.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const root = resolve(projectRoot, process.argv[2] ?? '.');
const port = Number(process.env.PORT ?? 5173);

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.glb': 'model/gltf-binary',
};

// Source and tooling folders are never served, so the dev server behaves like the deployed site.
const blocked = ['node_modules', '.git', 'tools', 'tests', 'dist'];

const fileInfo = async (path) => {
    try {
        return await stat(path);
    } catch {
        return null;
    }
};

const send = (response, status, path, size) => {
    response.writeHead(status, {
        'Content-Type': mimeTypes[extname(path)] ?? 'application/octet-stream',
        'Content-Length': size,
        'Cache-Control': 'no-cache',
    });
    createReadStream(path).pipe(response);
};

const notFound = async (response) => {
    const page = resolve(root, '404.html');
    const info = await fileInfo(page);
    if (info?.isFile()) return send(response, 404, page, info.size);
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
};

createServer(async (request, response) => {
    let pathname;
    try {
        pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
        response.writeHead(400).end('Bad request');
        return;
    }

    const filePath = resolve(root, `.${pathname}`);
    const relative = filePath.slice(root.length + 1).split(sep);
    if ((filePath !== root && !filePath.startsWith(root + sep)) || (root === projectRoot && blocked.includes(relative[0]))) {
        return notFound(response);
    }

    const info = await fileInfo(filePath);
    if (info?.isDirectory()) {
        if (!pathname.endsWith('/')) {
            const url = new URL(request.url, 'http://localhost');
            response.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
            return;
        }
        const index = resolve(filePath, 'index.html');
        const indexInfo = await fileInfo(index);
        return indexInfo?.isFile() ? send(response, 200, index, indexInfo.size) : notFound(response);
    }
    if (info?.isFile() && extname(filePath) !== '.scss') return send(response, 200, filePath, info.size);
    return notFound(response);
}).listen(port, '127.0.0.1', () => {
    console.log(`Digi Proxy: http://localhost:${port}/ (serving ${root})`);
});
