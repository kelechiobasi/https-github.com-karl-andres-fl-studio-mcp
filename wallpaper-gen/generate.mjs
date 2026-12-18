// Makes the wallpapers, one at a time, on this computer's graphics card.
//
//   node generate.mjs                     all 2,000 (100 per category)
//   node generate.mjs --per-category 2    a quick pilot: the first 2 of each category
//   node generate.mjs --only cars,space   just these categories
//   node generate.mjs --limit 5           stop after 5 new images
//
// Safe to close at any time: finished images are kept and the next run
// carries on with the ones still missing. To stop after the current image,
// create a file called STOP in the output folder.

import { appendFileSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, outPaths } from './lib/config.mjs';
import { buildPrompts, interleave } from './lib/prompts.mjs';
import { RollingAverage, etaText, formatDuration } from './lib/progress.mjs';
import { baseUrl, isUp, startServer, txt2img, waitUntilUp } from './lib/sd.mjs';

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--per-category') opts.perCategory = Number(argv[++i]);
    else if (a === '--only') opts.only = argv[++i].split(',').map((s) => s.trim());
    else if (a === '--limit') opts.limit = Number(argv[++i]);
    else if (a === '--tools') opts.tools = argv[++i];
    else throw new Error(`unknown option ${a}`);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const cfg = loadConfig(opts.tools);
const paths = outPaths(cfg.outDir);
for (const dir of [paths.raw, paths.qc]) mkdirSync(dir, { recursive: true });
rmSync(paths.stop, { force: true });
rmSync(join(paths.raw, '.complete'), { force: true });

const log = (line) => {
  const stamped = `${new Date().toISOString().slice(0, 19).replace('T', ' ')}  ${line}`;
  console.log(stamped);
  appendFileSync(paths.log, stamped + '\n');
};

const perCategory = opts.perCategory ?? cfg.perCategory;
const all = interleave(buildPrompts({ perCategory, only: opts.only }));
writeFileSync(join(cfg.outDir, 'prompts.json'), JSON.stringify(all, null, 1));
const pending = all.filter((job) => !existsSync(join(paths.raw, `${job.id}.png`)));
const queue = opts.limit ? pending.slice(0, opts.limit) : pending;

process.title = 'Vivid Walls - making wallpapers';
log(`${all.length} wallpapers planned, ${all.length - pending.length} already made, ${queue.length} to make now.`);
if (queue.length === 0) {
  log('Nothing to do.');
  process.exit(0);
}

const base = baseUrl(cfg.port);
let server = null;

async function ensureServer() {
  if (await isUp(base)) return;
  log('Starting the image generator and loading the AI models (the first picture takes longer)...');
  server = startServer(cfg, join(cfg.outDir, 'sd-server.log'));
  await waitUntilUp(base, server);
  log('Image generator is running.');
}

function stopServer() {
  if (server && server.exitCode === null) server.kill();
}
process.on('SIGINT', () => {
  log('Stopped by Ctrl+C.');
  stopServer();
  process.exit(130);
});
process.on('exit', stopServer);

const writeStatus = (status) => writeFileSync(paths.status, JSON.stringify({ ...status, updated: new Date().toISOString() }, null, 1));

await ensureServer();
const avg = new RollingAverage(20);
let made = 0;
let failuresInARow = 0;

for (let i = 0; i < queue.length; i++) {
  if (existsSync(paths.stop)) {
    log('STOP file found: stopping. Run again to carry on.');
    break;
  }
  const job = queue[i];
  const started = Date.now();
  try {
    const png = await txt2img(base, job, cfg);
    const target = join(paths.raw, `${job.id}.png`);
    writeFileSync(`${target}.tmp`, png);
    renameSync(`${target}.tmp`, target);
    const ms = Date.now() - started;
    writeFileSync(join(paths.raw, `${job.id}.json`), JSON.stringify({ ...job, width: cfg.width, height: cfg.height, steps: cfg.steps, ms }, null, 1));
    avg.add(ms);
    made++;
    failuresInARow = 0;
    const left = queue.length - i - 1;
    log(`[${i + 1}/${queue.length}] ${job.id} done in ${formatDuration(ms)}. ${etaText(avg.value, left)}`);
    writeStatus({ state: 'running', made, total: queue.length, last: job.id, avgSeconds: Math.round(avg.value / 1000), left });
  } catch (err) {
    failuresInARow++;
    log(`[${i + 1}/${queue.length}] ${job.id} FAILED: ${err.message}`);
    if (failuresInARow >= 3) {
      log('Three failures in a row: stopping. See sd-server.log in the output folder.');
      writeStatus({ state: 'failed', made, total: queue.length, error: err.message });
      process.exit(1);
    }
    stopServer();
    await ensureServer();
    i--; // try the same image again
  }
}

const complete = all.every((job) => existsSync(join(paths.raw, `${job.id}.png`)));
if (complete) writeFileSync(join(paths.raw, '.complete'), new Date().toISOString());
writeStatus({ state: complete ? 'complete' : 'stopped', made, total: queue.length });
log(complete ? `All ${all.length} wallpapers are made.` : `Made ${made} this run. Run again to carry on.`);
stopServer();
process.exit(0);
