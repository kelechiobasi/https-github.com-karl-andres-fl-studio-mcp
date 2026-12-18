// Builds catalog.json, the one file the app reads to find every wallpaper.
// Image addresses follow a fixed pattern: <base>w/<id>/<file>, where <file>
// comes from the catalog's `files` map.

import { OUTPUT } from './config.mjs';

export const CATALOG_VERSION = 1;

/** Read a rejected-list text file: one id per line, # starts a comment. */
export function parseRejected(text) {
  return new Set(
    (text ?? '')
      .split(/\r?\n/)
      .map((line) => line.replace(/#.*/, '').trim())
      .filter(Boolean),
  );
}

/**
 * @param metas      per-wallpaper metadata written by finish.mjs
 * @param categories ordered category ids
 * @param rejected   ids to leave out
 * @param covers     optional { categoryId: wallpaperId } choices of cover image
 */
export function buildCatalog({ metas, categories, rejected = new Set(), covers = {}, generated = new Date().toISOString() }) {
  const known = new Set(categories);
  const kept = metas
    .filter((m) => known.has(m.c) && !rejected.has(m.id))
    .sort((a, b) => categories.indexOf(a.c) - categories.indexOf(b.c) || a.id.localeCompare(b.id));

  const cats = categories
    .map((id) => {
      const items = kept.filter((m) => m.c === id);
      if (items.length === 0) return null;
      const cover = items.some((m) => m.id === covers[id]) ? covers[id] : items[0].id;
      return { id, count: items.length, cover };
    })
    .filter(Boolean);

  return {
    version: CATALOG_VERSION,
    generated,
    files: { thumb: OUTPUT.thumb.name, 1080: OUTPUT.fhd.name, 1440: OUTPUT.qhd.name, '4k': OUTPUT.full.name },
    categories: cats,
    items: kept.map((m) => ({ id: m.id, c: m.c, w: m.w, h: m.h, col: m.col, t: m.t })),
  };
}
