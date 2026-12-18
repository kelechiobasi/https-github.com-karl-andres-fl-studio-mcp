// Quality check helpers.
//
//   node sheets.mjs                 contact sheets of every generated wallpaper
//   node sheets.mjs --only cars     just one category (comma-separate several)
//
// Writes qc/sheets/<category>-<page>.jpg (18 labelled pictures each) and
// qc/flags.txt, which lists near-duplicates and nearly blank pictures.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { CATEGORIES } from './lib/categories.mjs';
import { loadConfig, outPaths } from './lib/config.mjs';
import { brightness, dHash, hamming } from './lib/images.mjs';

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null;
const toolsIdx = args.indexOf('--tools');
const cfg = loadConfig(toolsIdx >= 0 ? args[toolsIdx + 1] : undefined);
const paths = outPaths(cfg.outDir);
const sheetsDir = join(paths.qc, 'sheets');
mkdirSync(sheetsDir, { recursive: true });

const TILE_W = 180;
const TILE_H = 390;
const LABEL_H = 24;
const COLS = 6;
const ROWS = 3;
const PER_SHEET = COLS * ROWS;

const label = (text) =>
  Buffer.from(
    `<svg width="${TILE_W}" height="${LABEL_H}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#000"/>` +
      `<text x="6" y="17" font-family="Arial, Helvetica, sans-serif" font-size="15" fill="#fff">${text}</text></svg>`,
  );

// Cache of hashes and brightness so re-runs are quick.
const cacheFile = join(paths.qc, 'measures.json');
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};

const all = readdirSync(paths.raw)
  .filter((f) => f.endsWith('.png'))
  .map((f) => f.slice(0, -4))
  .sort();

const flags = [];
for (const cat of CATEGORIES) {
  if (only && !only.includes(cat.id)) continue;
  const ids = all.filter((id) => id.startsWith(`${cat.id}-`));
  if (ids.length === 0) continue;

  const measures = [];
  for (const id of ids) {
    const file = join(paths.raw, `${id}.png`);
    const mtime = statSync(file).mtimeMs;
    if (cache[id]?.mtime !== mtime) cache[id] = { mtime, dhash: await dHash(file), ...(await brightness(file)) };
    measures.push({ id, ...cache[id] });
    if (cache[id].stdev < 10) flags.push(`${id}  nearly blank (brightness spread ${cache[id].stdev.toFixed(1)})`);
  }
  for (let i = 0; i < measures.length; i++) {
    for (let j = i + 1; j < measures.length; j++) {
      const d = hamming(measures[i].dhash, measures[j].dhash);
      if (d <= 6) flags.push(`${measures[i].id} and ${measures[j].id}  look almost the same (distance ${d})`);
    }
  }

  for (let page = 0; page * PER_SHEET < ids.length; page++) {
    const chunk = ids.slice(page * PER_SHEET, (page + 1) * PER_SHEET);
    const composites = [];
    for (const [n, id] of chunk.entries()) {
      const left = (n % COLS) * TILE_W;
      const top = Math.floor(n / COLS) * (TILE_H + LABEL_H);
      composites.push({ input: label(id), left, top });
      const tile = await sharp(join(paths.raw, `${id}.png`)).resize(TILE_W, TILE_H, { fit: 'cover' }).toBuffer();
      composites.push({ input: tile, left, top: top + LABEL_H });
    }
    const out = join(sheetsDir, `${cat.id}-${String(page + 1).padStart(2, '0')}.jpg`);
    await sharp({ create: { width: COLS * TILE_W, height: ROWS * (TILE_H + LABEL_H), channels: 3, background: '#202020' } })
      .composite(composites)
      .jpeg({ quality: 80 })
      .toFile(out);
  }
  console.log(`${cat.id}: ${ids.length} pictures, ${Math.ceil(ids.length / PER_SHEET)} sheet(s)`);
}

writeFileSync(cacheFile, JSON.stringify(cache));
writeFileSync(join(paths.qc, 'flags.txt'), flags.join('\n') + (flags.length ? '\n' : ''));
console.log(flags.length ? `${flags.length} flag(s) written to qc/flags.txt` : 'No automatic flags.');
