# Vivid Walls wallpaper generator

Makes the app's wallpapers on your own computer's graphics card, then turns
them into the files the app downloads. Every picture is an original made from
a written description (prompt), so you're free to use it commercially.

## What it uses

| Part | What it is | Licence |
| --- | --- | --- |
| [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp) | Runs the AI picture model | MIT |
| [Z-Image Turbo](https://github.com/Tongyi-MAI/Z-Image) (`leejet/Z-Image-Turbo-GGUF`, Q4_K) | The AI picture model | Apache 2.0 |
| Qwen3-4B-Instruct-2507 (`unsloth/...-GGUF`, Q4_K_M) | Reads the prompt for the picture model | Apache 2.0 |
| FLUX.1 VAE (`ae.safetensors`) | Turns the model's output into pixels | Apache 2.0 |
| [Real-ESRGAN ncnn Vulkan](https://github.com/xinntao/Real-ESRGAN) | AI upscaler for the 4K size | BSD-3-Clause |
| [sharp](https://sharp.pixelplumbing.com/) | Resizing and compression | Apache 2.0 |

The tools live in a `wallgen` folder in your home folder (on Windows,
`C:\Users\<you>\wallgen`):

```
wallgen\
  bin\sd-cuda\         stable-diffusion.cpp (NVIDIA build, with its runtime DLLs)
  bin\realesrgan\      Real-ESRGAN
  models\              the three model files
  config.json          optional: overrides any setting in lib/config.mjs
  out\                 everything the scripts make (see below)
```

Set `WALLGEN_HOME` to use another folder.

## How a wallpaper is made

1. **Prompt.** `lib/categories.mjs` holds 25 scene ideas per category, plus
   lighting, colour and framing options. `lib/prompts.mjs` combines them into
   100 different prompts per category (2,000 in all), each with a fixed seed, so
   the same list comes out every time.
2. **Generate** (`generate.mjs`): the picture model draws each prompt at
   768 x 1664 (the 9:19.5 shape of current phones), 8 steps.
3. **Finish** (`finish.mjs`): Real-ESRGAN upscales 4x, then the result is resized to
   - `4k.jpg` 2160 x 4680
   - `1440.jpg` 1440 x 3120
   - `1080.jpg` 1080 x 2340
   - `thumb.webp` 360 x 780 for the app's grid
4. **Check** (`sheets.mjs`): contact sheets of 18 labelled pictures for a
   person to look over, plus `qc/flags.txt` listing near-duplicates and
   nearly blank pictures. Put the id of any picture to leave out in
   `out/qc/rejected.txt`, one per line.
5. **Catalog** (`catalog.mjs`): writes `out/site/catalog.json`, the one file the
   app reads.

## Running it

Install the one dependency once: `npm install`.

```
node generate.mjs --per-category 2   # pilot: the first 2 of every category
node generate.mjs                    # everything still missing (all 2,000)
node finish.mjs --watch              # in a second window: upscale as pictures arrive
node sheets.mjs                      # contact sheets in out/qc/sheets
node catalog.mjs                     # out/site/catalog.json
node serve.mjs                       # share out/site on Wi-Fi to test the app
```

Every script can be closed at any time and carries on where it stopped. To stop
after the current picture, create an empty file called `STOP` in `out`.

`generate.mjs` starts `sd-server` itself, keeps the models loaded between
pictures, and writes progress to `out/log.txt` and `out/status.json`.

## Output

```
out\
  raw\<id>.png, <id>.json      each picture as generated, with its prompt and seed
  meta\<id>.json               size, average colour and tags of finished pictures
  site\catalog.json            what the app reads
  site\w\<id>\4k.jpg ...       what the app downloads
  qc\sheets\, qc\flags.txt     quality-check material
  qc\rejected.txt              ids to leave out of the catalog
```

Upload the whole `site` folder to the web host; the app's
`EXPO_PUBLIC_CATALOG_URL` points at it.

## Tests

`npm test` checks the prompt list (no brand names, real places or franchises,
no repeats, varied lighting) and runs the whole pipeline end to end against a
stand-in image generator.
