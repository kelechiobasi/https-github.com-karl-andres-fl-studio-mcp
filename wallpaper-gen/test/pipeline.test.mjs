// Runs the real scripts end to end against a stand-in image generator:
// generate -> finish (plain resize) -> catalog -> sheets -> serve.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';

const run = promisify(execFile);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function fakeGenerator() {
  const requests = [];
  const server = createServer(async (req, res) => {
    if (req.url === '/sdapi/v1/options') return res.end('{}');
    let body = '';
    for await (const chunk of req) body += chunk;
    const job = JSON.parse(body);
    requests.push(job);
    const x = 100 + (job.seed % 568);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${job.width}" height="${job.height}"><rect width="100%" height="100%" fill="#203050"/><circle cx="${x}" cy="${400 + (job.seed % 900)}" r="180" fill="#f0c040"/></svg>`;
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ images: [png.toString('base64')] }));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, port: server.address().port, requests };
}

test('generate, finish, catalog, sheets and serve work together', { timeout: 240_000 }, async () => {
  const home = mkdtempSync(join(tmpdir(), 'wallgen-e2e-'));
  const fake = await fakeGenerator();
  const env = { ...process.env, WALLGEN_HOME: home };
  try {
    writeFileSync(join(home, 'config.json'), JSON.stringify({ port: fake.port, sdServer: join(home, 'missing-sd-server.exe') }));
    const out = join(home, 'out');

    // 1. Generate the first wallpaper of three categories.
    const gen = await run(process.execPath, ['generate.mjs', '--per-category', '1', '--only', 'cars,space,amoled'], { cwd: root, env });
    assert.match(gen.stdout, /3 to make now/);
    assert.equal(fake.requests.length, 3);
    assert.deepEqual(fake.requests.map((r) => [r.width, r.height, r.steps, r.cfg_scale]), Array(3).fill([768, 1664, 8, 1]));
    for (const id of ['cars-001', 'space-001', 'amoled-001']) {
      assert.ok(existsSync(join(out, 'raw', `${id}.png`)), id);
      const info = JSON.parse(readFileSync(join(out, 'raw', `${id}.json`), 'utf8'));
      assert.equal(info.id, id);
      assert.ok(info.prompt.length > 100);
    }
    assert.ok(existsSync(join(out, 'raw', '.complete')));
    assert.equal(JSON.parse(readFileSync(join(out, 'status.json'), 'utf8')).state, 'complete');

    // A second run has nothing left to do and sends no requests.
    const again = await run(process.execPath, ['generate.mjs', '--per-category', '1', '--only', 'cars,space,amoled'], { cwd: root, env });
    assert.match(again.stdout, /Nothing to do/);
    assert.equal(fake.requests.length, 3);

    // 2. Finish: upscale (plain resize here) and write every size.
    await run(process.execPath, ['finish.mjs', '--no-esrgan'], { cwd: root, env });
    for (const id of ['cars-001', 'space-001', 'amoled-001']) {
      for (const f of ['4k.jpg', '1440.jpg', '1080.jpg', 'thumb.webp']) assert.ok(existsSync(join(out, 'site', 'w', id, f)), `${id}/${f}`);
      const meta = JSON.parse(readFileSync(join(out, 'meta', `${id}.json`), 'utf8'));
      assert.equal(meta.c, id.split('-')[0]);
      assert.deepEqual([meta.w, meta.h], [2160, 4680]);
      assert.match(meta.col, /^#[0-9a-f]{6}$/);
    }
    assert.deepEqual(readdirSync(join(out, 'up')), [], 'large temporary upscales are deleted');

    // 3. Catalog, with one wallpaper rejected.
    writeFileSync(join(out, 'qc', 'rejected.txt'), 'space-001  # test rejection\n');
    await run(process.execPath, ['catalog.mjs'], { cwd: root, env });
    const catalog = JSON.parse(readFileSync(join(out, 'site', 'catalog.json'), 'utf8'));
    assert.deepEqual(catalog.items.map((i) => i.id), ['cars-001', 'amoled-001']);
    assert.deepEqual(catalog.categories.map((c) => c.id), ['cars', 'amoled']);

    // 4. Contact sheets.
    await run(process.execPath, ['sheets.mjs'], { cwd: root, env });
    assert.deepEqual(readdirSync(join(out, 'qc', 'sheets')).sort(), ['amoled-01.jpg', 'cars-01.jpg', 'space-01.jpg']);

    // 5. Serve over HTTP.
    const port = 20000 + Math.floor(Math.random() * 20000);
    const srv = spawn(process.execPath, ['serve.mjs', '--port', String(port)], { cwd: root, env });
    try {
      await new Promise((resolve, reject) => {
        srv.stdout.on('data', (d) => String(d).includes('Keep this window open') && resolve());
        srv.on('exit', (code) => reject(new Error(`serve exited ${code}`)));
      });
      const base = `http://127.0.0.1:${port}`;
      const cat = await fetch(`${base}/catalog.json`);
      assert.equal(cat.status, 200);
      assert.equal(cat.headers.get('access-control-allow-origin'), '*');
      assert.equal((await cat.json()).items.length, 2);
      const thumb = await fetch(`${base}/w/cars-001/thumb.webp`);
      assert.equal(thumb.headers.get('content-type'), 'image/webp');
      assert.equal((await sharp(Buffer.from(await thumb.arrayBuffer())).metadata()).width, 360);
      assert.equal((await fetch(`${base}/..%2f..%2fconfig.json`)).status, 404);
      assert.equal((await fetch(`${base}/catalog.json`, { method: 'POST' })).status, 405);
    } finally {
      srv.kill();
    }
  } finally {
    fake.server.close();
    rmSync(home, { recursive: true, force: true });
  }
});
