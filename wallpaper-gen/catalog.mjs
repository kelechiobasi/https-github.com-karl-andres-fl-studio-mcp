// Writes site/catalog.json from the finished wallpapers, leaving out any id
// listed in qc/rejected.txt.
//
//   node catalog.mjs

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES } from './lib/categories.mjs';
import { buildCatalog, parseRejected } from './lib/catalog.mjs';
import { loadConfig, outPaths } from './lib/config.mjs';

const toolsIdx = process.argv.indexOf('--tools');
const cfg = loadConfig(toolsIdx >= 0 ? process.argv[toolsIdx + 1] : undefined);
const paths = outPaths(cfg.outDir);
mkdirSync(paths.site, { recursive: true });

const metas = existsSync(paths.meta)
  ? readdirSync(paths.meta)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(readFileSync(join(paths.meta, f), 'utf8')))
      // Only wallpapers whose files are all present.
      .filter((m) => existsSync(join(paths.walls, m.id, 'thumb.webp')) && existsSync(join(paths.walls, m.id, '4k.jpg')))
  : [];
const rejected = parseRejected(existsSync(paths.rejected) ? readFileSync(paths.rejected, 'utf8') : '');
const covers = existsSync(paths.covers) ? JSON.parse(readFileSync(paths.covers, 'utf8')) : {};

const catalog = buildCatalog({ metas, categories: CATEGORIES.map((c) => c.id), rejected, covers });
const target = join(paths.site, 'catalog.json');
writeFileSync(`${target}.tmp`, JSON.stringify(catalog));
renameSync(`${target}.tmp`, target);

console.log(`catalog.json: ${catalog.items.length} wallpapers in ${catalog.categories.length} categories (${rejected.size} rejected).`);
for (const c of catalog.categories) console.log(`  ${c.id.padEnd(13)} ${String(c.count).padStart(4)}`);
