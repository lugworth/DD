#!/usr/bin/env node
/**
 * system-index.mjs — rebuild the card list in system/index.html from the
 * @dsCard comment at the top of every preview card and kit page.
 *
 *   node scripts/system-index.mjs          # rewrite the list
 *   node scripts/system-index.mjs --check  # exit 1 if the list is stale
 */
import { readFileSync, writeFileSync, globSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HUB = join(ROOT, 'system/index.html');
const pages = [
  ...globSync('preview/*.html', { cwd: ROOT }),
  ...globSync('ui_kits/*/*.html', { cwd: ROOT }),
].sort();

const attr = (s, k) => (s.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
const cards = pages.map(path => {
  const html = readFileSync(join(ROOT, path), 'utf8');
  const meta = html.match(/@dsCard\s+([\s\S]*?)\s*-->/);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || path;
  let group = meta ? attr(meta[1], 'group') : (path.startsWith('preview/') ? path.split('/')[1].split('-')[0] : 'Kits');
  group = group.replace(/^colors$/i, 'Colors');
  if (/^UI Kit/.test(group) || path.startsWith('ui_kits/')) group = 'Kits';
  return {
    path,
    group,
    name: meta ? attr(meta[1], 'name') : title.replace(/^digidelic — (\w+ · )?/, '').replace(/\b\w/g, ch => ch.toUpperCase()),
    subtitle: (meta && attr(meta[1], 'subtitle')) || '',
    viewport: (meta && attr(meta[1], 'viewport')) || (path.startsWith('preview/') ? '760x560' : '1280x800'),
    // live = renders shipped components from the bundle (directly or via preview/_spec.js)
    live: /DigidelicDesignSystem_da5439|_ds_bundle\.js/.test(html),
  };
}).map(c => ({ ...c, name: c.name.replace(/&amp;/g, '&') }));

const json = JSON.stringify(cards, null, 1).replace(/\n\s*/g, ' ');
const hub = readFileSync(HUB, 'utf8');
const next = hub.replace(/\/\*CARDS-BEGIN\*\/[\s\S]*?\/\*CARDS-END\*\//, `/*CARDS-BEGIN*/${json}/*CARDS-END*/`);

if (process.argv.includes('--check')) {
  if (next !== hub) { console.error('system/index.html is out of date — run: node scripts/system-index.mjs'); process.exit(1); }
  console.log(`system index current (${cards.length} cards)`);
} else {
  writeFileSync(HUB, next);
  console.log(`system index: ${cards.length} cards`);
}
