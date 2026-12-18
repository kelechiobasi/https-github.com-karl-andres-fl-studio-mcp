// Image work: the 4K upscale, the smaller download sizes and thumbnails,
// and the measurements used for quality checks.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { OUTPUT } from './config.mjs';

/** Arguments for realesrgan-ncnn-vulkan. */
export function esrganArgs(cfg, input, output) {
  const args = ['-i', input, '-o', output, '-n', cfg.esrganModel, '-s', '4', '-f', 'png', '-m', join(dirname(cfg.esrgan), 'models')];
  if (cfg.esrganTile) args.push('-t', String(cfg.esrganTile));
  if (cfg.esrganGpu !== undefined && cfg.esrganGpu !== 'auto') args.push('-g', String(cfg.esrganGpu));
  return args;
}

/** Upscale `input` 4x into `output` with Real-ESRGAN. */
export function runEsrgan(cfg, input, output) {
  return new Promise((resolve, reject) => {
    const child = spawn(cfg.esrgan, esrganArgs(cfg, input, output), { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.on('data', (d) => (err = (err + d).slice(-2000)));
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0 && existsSync(output)) resolve();
      else reject(new Error(`upscaler failed (exit ${code}): ${err.trim().split('\n').slice(-3).join(' | ')}`));
    });
  });
}

/** Plain Lanczos 4x upscale: a fallback when Real-ESRGAN is not available. */
export async function resizeUpscale(input, output) {
  const { width, height } = await sharp(input).metadata();
  await sharp(input).resize(width * 4, height * 4, { kernel: 'lanczos3' }).png().toFile(output);
}

export const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

async function writeAtomic(pipeline, target) {
  await pipeline.toFile(`${target}.tmp`);
  renameSync(`${target}.tmp`, target);
  return statSync(target).size;
}

/**
 * From one large image, write the 4K, 1440p and 1080p JPEGs and the WebP
 * thumbnail into `destDir`. Returns their byte sizes and the average colour.
 */
export async function makeVariants(src, destDir, sizes = OUTPUT) {
  mkdirSync(destDir, { recursive: true });
  const input = sharp(src, { limitInputPixels: 64_000_000 });
  const bytes = {};
  for (const [key, size] of Object.entries(sizes)) {
    const resized = input.clone().resize(size.width, size.height, { fit: 'cover', kernel: 'lanczos3' });
    const encoded = size.name.endsWith('.webp')
      ? resized.webp({ quality: size.quality, effort: 5 })
      : resized.jpeg({ quality: size.quality, mozjpeg: true, progressive: true, chromaSubsampling: '4:2:0' });
    bytes[key] = await writeAtomic(encoded, join(destDir, size.name));
  }
  const { channels } = await sharp(join(destDir, sizes.thumb.name)).stats();
  return { bytes, color: hex(channels[0].mean, channels[1].mean, channels[2].mean) };
}

/** 64-bit difference hash, as 16 hex digits: near-identical images get near-identical hashes. */
export async function dHash(src) {
  const px = await sharp(src).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
  let bits = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) bits = (bits << 1n) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1n : 0n);
  }
  return bits.toString(16).padStart(16, '0');
}

/** Number of differing bits between two dHash strings. */
export function hamming(a, b) {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
}

/** Mean and spread of brightness (0-255); a tiny spread means a blank image. */
export async function brightness(src) {
  const { channels } = await sharp(src).greyscale().resize(64, 128, { fit: 'fill' }).stats();
  return { mean: channels[0].mean, stdev: channels[0].stdev };
}
