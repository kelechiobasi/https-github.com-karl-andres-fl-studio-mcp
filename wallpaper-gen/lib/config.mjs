// Where the generator, models and output live, and the generation settings.
//
// Defaults assume the tools were set up in a `wallgen` folder in the home
// directory. A `config.json` in that folder overrides any key here, so
// settings can be tuned on the machine without changing this code.

import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const OUTPUT = {
  // Final wallpaper sizes (9:19.5, the shape of most current phones).
  full: { name: '4k.jpg', width: 2160, height: 4680, quality: 85 },
  qhd: { name: '1440.jpg', width: 1440, height: 3120, quality: 85 },
  fhd: { name: '1080.jpg', width: 1080, height: 2340, quality: 85 },
  thumb: { name: 'thumb.webp', width: 360, height: 780, quality: 72 },
};

export function defaults(toolsDir = process.env.WALLGEN_HOME || join(homedir(), 'wallgen')) {
  const models = join(toolsDir, 'models');
  return {
    toolsDir,
    outDir: join(toolsDir, 'out'),
    sdServer: join(toolsDir, 'bin', 'sd-cuda', 'sd-server.exe'),
    diffusionModel: join(models, 'z_image_turbo-Q4_K.gguf'),
    llm: join(models, 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf'),
    vae: join(models, 'ae.safetensors'),
    // Low-memory options for a 6 GB graphics card.
    sdArgs: ['--offload-to-cpu', '--diffusion-fa', '--vae-tiling'],
    port: 1234,
    // 768 x 1664 is 9:19.5; a 4x upscale and a downscale give 2160 x 4680.
    width: 768,
    height: 1664,
    steps: 8,
    cfgScale: 1.0,
    esrgan: join(toolsDir, 'bin', 'realesrgan', 'realesrgan-ncnn-vulkan.exe'),
    esrganModel: 'realesrgan-x4plus',
    esrganGpu: 'auto',
    esrganTile: 256,
    perCategory: 100,
  };
}

/** Defaults merged with `config.json` from the tools folder, if there is one. */
export function loadConfig(toolsDir) {
  const base = defaults(toolsDir);
  const file = join(base.toolsDir, 'config.json');
  if (!existsSync(file)) return base;
  const overrides = JSON.parse(readFileSync(file, 'utf8'));
  return { ...base, ...overrides };
}

/** Standard folders inside the output folder. */
export function outPaths(outDir) {
  return {
    raw: join(outDir, 'raw'),
    up: join(outDir, 'up'),
    site: join(outDir, 'site'),
    walls: join(outDir, 'site', 'w'),
    meta: join(outDir, 'meta'),
    qc: join(outDir, 'qc'),
    log: join(outDir, 'log.txt'),
    status: join(outDir, 'status.json'),
    stop: join(outDir, 'STOP'),
    rejected: join(outDir, 'qc', 'rejected.txt'),
    covers: join(outDir, 'qc', 'covers.json'),
  };
}
