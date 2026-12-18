import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { buildCatalog, parseRejected } from '../lib/catalog.mjs';
import { defaults } from '../lib/config.mjs';
import { dHash, esrganArgs, hamming, hex, makeVariants } from '../lib/images.mjs';
import { RollingAverage, etaText, formatDuration } from '../lib/progress.mjs';
import { serverArgs, txt2img } from '../lib/sd.mjs';
import { contentType, resolveSafe } from '../lib/serve.mjs';

test('formatDuration and eta', () => {
  assert.equal(formatDuration(12_400), '12 s');
  assert.equal(formatDuration(249_000), '4 m 09 s');
  assert.equal(formatDuration(3_900_000), '1 h 05 m');
  assert.equal(etaText(60_000, 90), 'about 1 h 30 m left');
  assert.equal(etaText(0, 5), '');
  const avg = new RollingAverage(2);
  avg.add(10);
  avg.add(20);
  avg.add(30);
  assert.equal(avg.value, 25);
});

test('parseRejected ignores comments and blank lines', () => {
  const set = parseRejected('cars-001\n# a note\n\nspace-004  # text in the sky\r\n');
  assert.deepEqual([...set], ['cars-001', 'space-004']);
});

test('buildCatalog orders, filters and picks covers', () => {
  const meta = (id, c) => ({ id, c, w: 2160, h: 4680, col: '#112233', t: ['x'], bytes: {} });
  const catalog = buildCatalog({
    metas: [meta('space-002', 'space'), meta('cars-002', 'cars'), meta('cars-001', 'cars'), meta('space-001', 'space'), meta('odd-001', 'odd')],
    categories: ['cars', 'nature', 'space'],
    rejected: new Set(['space-001']),
    covers: { cars: 'cars-002', space: 'space-001' },
    generated: '2026-12-18T00:00:00.000Z',
  });
  assert.equal(catalog.version, 1);
  assert.deepEqual(catalog.items.map((i) => i.id), ['cars-001', 'cars-002', 'space-002']);
  assert.deepEqual(catalog.categories, [
    { id: 'cars', count: 2, cover: 'cars-002' },
    { id: 'space', count: 1, cover: 'space-002' },
  ]);
  assert.deepEqual(catalog.files, { thumb: 'thumb.webp', 1080: '1080.jpg', 1440: '1440.jpg', '4k': '4k.jpg' });
  assert.deepEqual(Object.keys(catalog.items[0]), ['id', 'c', 'w', 'h', 'col', 't']);
});

test('resolveSafe keeps requests inside the folder', () => {
  const root = join(tmpdir(), 'site');
  assert.equal(resolveSafe(root, '/'), join(root, 'catalog.json'));
  assert.equal(resolveSafe(root, '/w/cars-001/4k.jpg?x=1'), join(root, 'w', 'cars-001', '4k.jpg'));
  for (const bad of ['/../secret.txt', '/w/../../x', '/%2e%2e/x', '/..%2fx', '/w/%00x', '/a\\..\\..\\x', '/%E0%A4%A']) {
    assert.equal(resolveSafe(root, bad), null, bad);
  }
  assert.equal(contentType('a/b/4k.jpg'), 'image/jpeg');
  assert.equal(contentType('thumb.webp'), 'image/webp');
  assert.equal(contentType('catalog.json'), 'application/json; charset=utf-8');
  assert.equal(contentType('noext'), 'application/octet-stream');
});

test('server and upscaler arguments', () => {
  const cfg = defaults('/tools');
  const args = serverArgs(cfg);
  assert.deepEqual(args.slice(0, 2), ['--diffusion-model', join('/tools', 'models', 'z_image_turbo-Q4_K.gguf')]);
  assert.ok(args.includes('--offload-to-cpu'));
  assert.deepEqual(args.slice(args.indexOf('--listen-port'), args.indexOf('--listen-port') + 2), ['--listen-port', '1234']);
  const e = esrganArgs(cfg, 'in.png', 'out.png');
  assert.deepEqual(e.slice(0, 6), ['-i', 'in.png', '-o', 'out.png', '-n', 'realesrgan-x4plus']);
  assert.ok(!e.includes('-g'), 'auto GPU passes no -g');
  assert.ok(esrganArgs({ ...cfg, esrganGpu: 1 }, 'a', 'b').join(' ').includes('-g 1'));
});

test('txt2img sends the job and decodes the PNG', async () => {
  const png = await sharp({ create: { width: 8, height: 16, channels: 3, background: '#336699' } }).png().toBuffer();
  let sent;
  const fakeFetch = async (url, init) => {
    sent = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ images: [png.toString('base64')] }), { status: 200 });
  };
  const cfg = { ...defaults('/tools') };
  const out = await txt2img('http://x', { prompt: 'p', seed: 42 }, cfg, fakeFetch);
  assert.equal(sent.url, 'http://x/sdapi/v1/txt2img');
  assert.deepEqual(sent.body, { prompt: 'p', seed: 42, width: 768, height: 1664, steps: 8, cfg_scale: 1, batch_size: 1 });
  assert.ok(out.equals(png));

  const bad = async () => new Response('{"error":"boom"}', { status: 500 });
  await assert.rejects(txt2img('http://x', { prompt: 'p', seed: 1 }, cfg, bad), /answered 500/);
  const notPng = async () => new Response(JSON.stringify({ images: [Buffer.from('hello').toString('base64')] }), { status: 200 });
  await assert.rejects(txt2img('http://x', { prompt: 'p', seed: 1 }, cfg, notPng), /not a PNG/);
});

test('makeVariants writes all sizes; dHash spots near-duplicates', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wallgen-'));
  try {
    const src = join(dir, 'src.png');
    // A gradient with a few shapes, at the 4x size of a 768 x 1664 render.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="3072" height="6656">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1a6e"/><stop offset="1" stop-color="#f0a040"/></linearGradient></defs>
      <rect width="3072" height="6656" fill="url(#g)"/>
      <circle cx="700" cy="1500" r="500" fill="#ffffff"/><circle cx="2300" cy="4800" r="900" fill="#102010"/>
      <rect x="200" y="5600" width="1200" height="600" fill="#c02060"/></svg>`;
    await sharp(Buffer.from(svg)).png().toFile(src);

    const { bytes, color } = await makeVariants(src, join(dir, 'out'));
    for (const [key, name, width, height] of [
      ['full', '4k.jpg', 2160, 4680],
      ['qhd', '1440.jpg', 1440, 3120],
      ['fhd', '1080.jpg', 1080, 2340],
      ['thumb', 'thumb.webp', 360, 780],
    ]) {
      const m = await sharp(join(dir, 'out', name)).metadata();
      assert.deepEqual([m.width, m.height], [width, height], name);
      assert.equal(bytes[key], statSync(join(dir, 'out', name)).size);
    }
    assert.match(color, /^#[0-9a-f]{6}$/);

    const a = await dHash(src);
    const b = await dHash(join(dir, 'out', '1080.jpg'));
    assert.ok(hamming(a, b) <= 4, 'the same picture at another size hashes alike');
    const flipped = join(dir, 'flip.png');
    await sharp(src).flop().toFile(flipped);
    assert.ok(hamming(a, await dHash(flipped)) > 20, 'a different picture hashes differently');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.equal(hex(255, 0, 15.6), '#ff0010');
});
