// Starts stable-diffusion.cpp's server and asks it for images.
// The server keeps the models loaded between images, which saves reloading
// several gigabytes from disk for every wallpaper.

import { spawn } from 'node:child_process';
import { openSync } from 'node:fs';
import { dirname } from 'node:path';

export const baseUrl = (port) => `http://127.0.0.1:${port}`;

/** True when something answers HTTP on the server's address. */
export async function isUp(base, fetchFn = fetch) {
  try {
    await fetchFn(`${base}/sdapi/v1/options`, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}

/** Command-line arguments for sd-server. */
export function serverArgs(cfg) {
  return [
    '--diffusion-model', cfg.diffusionModel,
    '--llm', cfg.llm,
    '--vae', cfg.vae,
    '--cfg-scale', String(cfg.cfgScale),
    '--steps', String(cfg.steps),
    '--listen-port', String(cfg.port),
    ...cfg.sdArgs,
  ];
}

/** Launch sd-server in the background, writing its output to `logFile`. */
export function startServer(cfg, logFile) {
  const fd = openSync(logFile, 'a');
  return spawn(cfg.sdServer, serverArgs(cfg), {
    cwd: dirname(cfg.sdServer),
    stdio: ['ignore', fd, fd],
    windowsHide: true,
  });
}

/** Wait until the server answers, or fail if it exits or takes too long. */
export async function waitUntilUp(base, child, timeoutMs = 10 * 60 * 1000) {
  const deadline = Date.now() + timeoutMs;
  let exited = null;
  child?.once('exit', (code) => (exited = code ?? 'signal'));
  while (Date.now() < deadline) {
    if (exited !== null) throw new Error(`the image generator stopped while starting (exit ${exited}); see sd-server.log`);
    if (await isUp(base)) return;
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('the image generator did not start within 10 minutes; see sd-server.log');
}

/** Generate one image and return it as PNG bytes. */
export async function txt2img(base, job, cfg, fetchFn = fetch, timeoutMs = 30 * 60 * 1000) {
  const res = await fetchFn(`${base}/sdapi/v1/txt2img`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      prompt: job.prompt,
      seed: job.seed,
      width: cfg.width,
      height: cfg.height,
      steps: cfg.steps,
      cfg_scale: cfg.cfgScale,
      batch_size: 1,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`generator answered ${res.status}: ${text.slice(0, 300)}`);
  const data = JSON.parse(text);
  const b64 = data.images?.[0];
  if (!b64) throw new Error('generator returned no image');
  const png = Buffer.from(b64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
  if (png.length < 8 || png.readUInt32BE(0) !== 0x89504e47) throw new Error('generator returned something that is not a PNG');
  return png;
}
