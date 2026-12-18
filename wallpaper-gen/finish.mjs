// Turns each generated picture into the files the app downloads:
// a 4x Real-ESRGAN upscale, then 4K (2160 x 4680), 1440p and 1080p JPEGs and a
// small WebP thumbnail, plus a little JSON file describing it.
//
//   node finish.mjs            finish everything made so far, then exit
//   node finish.mjs --watch    keep going while generate.mjs is still running
//   node finish.mjs --no-esrgan  use a plain resize instead of Real-ESRGAN (testing only)
//
// Safe to close at any time; it carries on where it stopped.

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { OUTPUT, loadConfig, outPaths } from './lib/config.mjs';
import { brightness, dHash, makeVariants, resizeUpscale, runEsrgan } from './lib/images.mjs';
import { RollingAverage, etaText, formatDuration } from './lib/progress.mjs';

const args = process.argv.slice(2);
const watch = args.includes('--watch');
const useEsrgan = !args.includes('--no-esrgan');
const toolsIdx = args.indexOf('--tools');
const cfg = loadConfig(toolsIdx >= 0 ? args[toolsIdx + 1] : undefined);
const paths = outPaths(cfg.outDir);
for (const dir of [paths.raw, paths.up, paths.walls, paths.meta]) mkdirSync(dir, { recursive: true });

const log = (line) => {
  const stamped = `${new Date().toISOString().slice(0, 19).replace('T', ' ')}  ${line}`;
  console.log(stamped);
  appendFileSync(join(cfg.outDir, 'finish-log.txt'), stamped + '\n');
};

process.title = 'Vivid Walls - upscaling to 4K';
if (useEsrgan && !existsSync(cfg.esrgan)) {
  log(`Real-ESRGAN not found at ${cfg.esrgan}. Install it or run with --no-esrgan.`);
  process.exit(1);
}

const pendingIds = () =>
  readdirSync(paths.raw)
    .filter((f) => f.endsWith('.png'))
    .map((f) => f.slice(0, -4))
    .filter((id) => !existsSync(join(paths.meta, `${id}.json`)))
    .sort();

async function finishOne(id) {
  const raw = join(paths.raw, `${id}.png`);
  const up = join(paths.up, `${id}.png`);
  const info = existsSync(join(paths.raw, `${id}.json`)) ? JSON.parse(readFileSync(join(paths.raw, `${id}.json`), 'utf8')) : {};
  if (!existsSync(up)) {
    rmSync(`${up}.part.png`, { force: true });
    if (useEsrgan) await runEsrgan(cfg, raw, `${up}.part.png`);
    else await resizeUpscale(raw, `${up}.part.png`);
    // Rename only once the upscale is complete, so a half-written file is never used.
    renameSync(`${up}.part.png`, up);
  }
  const { bytes, color } = await makeVariants(up, join(paths.walls, id));
  const meta = {
    id,
    c: info.category ?? id.replace(/-\d+$/, ''),
    w: OUTPUT.full.width,
    h: OUTPUT.full.height,
    col: color,
    t: info.tags ?? [],
    bytes,
    dhash: await dHash(raw),
    light: await brightness(raw),
  };
  writeFileSync(join(paths.meta, `${id}.json`), JSON.stringify(meta));
  rmSync(up, { force: true });
}

const avg = new RollingAverage(20);
const failures = new Map(); // id -> failed attempts this run; skipped after two
let done = 0;
log(watch ? 'Upscaling wallpapers as they are made (close this window to stop).' : 'Upscaling the wallpapers made so far.');

while (true) {
  if (existsSync(paths.stop)) {
    log('STOP file found: stopping.');
    break;
  }
  const ids = pendingIds().filter((id) => (failures.get(id) ?? 0) < 2);
  for (const [n, id] of ids.entries()) {
    if (existsSync(paths.stop)) break;
    const started = Date.now();
    try {
      await finishOne(id);
      const ms = Date.now() - started;
      avg.add(ms);
      done++;
      log(`${id} finished in ${formatDuration(ms)} (${done} this run). ${watch ? '' : etaText(avg.value, ids.length - n - 1)}`);
    } catch (err) {
      failures.set(id, (failures.get(id) ?? 0) + 1);
      log(`${id} FAILED: ${err.message}`);
    }
  }
  if (!watch) break;
  if (existsSync(join(paths.raw, '.complete')) && pendingIds().every((id) => (failures.get(id) ?? 0) >= 2)) {
    log('All generated wallpapers are finished.');
    break;
  }
  await new Promise((r) => setTimeout(r, 30_000));
}
log(`Finished ${done} wallpapers this run.`);
