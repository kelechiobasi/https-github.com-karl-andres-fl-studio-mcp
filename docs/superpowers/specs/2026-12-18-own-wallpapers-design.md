# Vivid Walls: own AI-made wallpapers instead of Pexels

Date: 2026-12-18. Replaces the Pexels image source in
`2026-12-18-wallpaper-app-design.md`.

## Why

- Pexels has paused new API keys, and its licence does not allow wallpaper
  apps to hand out its photos as standalone wallpapers. Unsplash and Pixabay
  have the same restriction.
- The owner chose to make original wallpapers on their own laptop
  (RTX 3050 Laptop GPU, 6 GB; 16 GB RAM; Windows) rather than pay an online
  image service.

## Decisions

| Topic | Choice | Reason |
| --- | --- | --- |
| Picture model | Z-Image Turbo, Q4_K GGUF | Apache 2.0, strong photorealism, 8 steps, fits 6 GB with CPU offload |
| Runtime | stable-diffusion.cpp `sd-server`, CUDA 12 build | Runs Z-Image in low VRAM; the server keeps models loaded between pictures |
| Size | 768 x 1664 generated, Real-ESRGAN 4x, resized to 2160 x 4680 | 9:19.5 phone shape; 4K pixel count without the cost of generating at 4K |
| Files per wallpaper | 4K, 1440p, 1080p JPEG and a 360 px WebP thumbnail | The app offers three download sizes; the grid loads tiny thumbnails |
| Amount | 100 per category, 2,000 in all | About a day or two of GPU time; can be extended later |
| Prompts | 25 written scenes per category x lighting x colour x framing, fixed seeds | Variety without repeats; reproducible |
| Legal | No brands, logos, real places, real people or franchise characters in prompts (tested) | Commercial safety; AI-made images carry no third-party licence |
| Quality | Contact sheets reviewed by eye, plus automatic near-duplicate and blank checks; rejects listed in `qc/rejected.txt` | Catch text artefacts, logos, deformities |
| Catalog | One `catalog.json`: categories with counts and covers; items with id, category, size, average colour, tags | The app fetches one file, pages through it locally and searches tags offline |
| Image URLs | `<base>/w/<id>/{thumb.webp,1080.jpg,1440.jpg,4k.jpg}` | Predictable, cache-friendly, no per-item URLs in the catalog |
| Hosting | Local Wi-Fi server for testing; a static host (Cloudflare Pages or R2) for release | Free tiers fit about 7 GB |

## App changes

- Replace the Pexels client and key with a catalog client reading
  `EXPO_PUBLIC_CATALOG_URL`.
- Category screens page through the catalog locally; search matches tags.
- The resolution filter is replaced by a choice of download size in the
  viewer: 4K, 1440p or 1080p.
- Remove the Pexels credit; mention in the listing that wallpapers are AI-made
  originals.

## Risks

- Slow internet (about 0.4 MB/s) makes the 7.4 GB setup take hours, and
  uploading about 7 GB of wallpapers will be slow too.
- Long GPU runs on a laptop: keep it plugged in, lid open, vents clear.
- AI pictures can't be copyrighted, so others could copy them.
