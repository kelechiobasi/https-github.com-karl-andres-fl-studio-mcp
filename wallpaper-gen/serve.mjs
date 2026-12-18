// Serves the finished wallpapers on the local network so the app can be
// tried on a phone before anything is uploaded.
//
//   node serve.mjs            port 8080
//   node serve.mjs --port 9000

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { loadConfig, outPaths } from './lib/config.mjs';
import { contentType, resolveSafe } from './lib/serve.mjs';

const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const port = portIdx >= 0 ? Number(args[portIdx + 1]) : 8080;
const toolsIdx = args.indexOf('--tools');
const cfg = loadConfig(toolsIdx >= 0 ? args[toolsIdx + 1] : undefined);
const root = outPaths(cfg.outDir).site;

const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  const file = resolveSafe(root, req.url ?? '/');
  let stat;
  try {
    stat = file ? statSync(file) : null;
  } catch {
    stat = null;
  }
  if (!stat?.isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
    return;
  }
  res.writeHead(200, {
    'content-type': contentType(file),
    'content-length': stat.size,
    'cache-control': file.endsWith('.json') ? 'no-cache' : 'public, max-age=86400',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  process.title = 'Vivid Walls - wallpaper server';
  const addrs = Object.values(networkInterfaces())
    .flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
  console.log(`Serving ${root}`);
  for (const a of addrs) console.log(`  http://${a}:${port}/`);
  console.log('Keep this window open while testing the app. Close it to stop.');
});
