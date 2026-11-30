#!/usr/bin/env node
/**
 * ds-manifest.mjs — keep _ds_manifest.json in step with the repo between
 * Claude Design syncs. It refreshes the parts that drift:
 *   · components  ← the export list in the _ds_bundle.js header
 *   · tokens      ← tokens.css (the single source), plus any other file's tokens already listed
 *   · fonts       ← @font-face now lives in tokens.css
 *   · cards       ← every page with an @dsCard comment
 *
 *   node scripts/ds-manifest.mjs          # rewrite _ds_manifest.json
 *   node scripts/ds-manifest.mjs --check  # exit 1 if it is stale
 */
import { readFileSync, writeFileSync, globSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const MANIFEST = '_ds_manifest.json';
const before = read(MANIFEST);
const m = JSON.parse(before);

/* components — mirror the bundle header */
const bundle = read('_ds_bundle.js');
const header = JSON.parse(bundle.match(/@ds-bundle: (\{.*?\}) \*\//s)[1]);
m.components = header.components.map(({ name, sourcePath }) => ({ name, sourcePath }));

/* tokens — tokens.css in file order; keep other files' entries (glitch.css etc.) */
const kindOf = (name, value, prev) => prev ||
  (/^--(font|text|fw|lh|ls)-/.test(name) ? 'font'
    : /^--sp-/.test(name) ? 'spacing'
    : /^--radius/.test(name) ? 'radius'
    : /^(#|rgba?\(|hsla?\(|oklch\(|var\(--)/i.test(value) && !/^--(dur|ease|t-)/.test(name) ? 'color'
    : 'other');
const prevKind = new Map(m.tokens.map(t => [t.name, t.kind]));
const rootBlocks = read('tokens.css').replace(/\/\*[\s\S]*?\*\//g, '').match(/:root\s*\{[^}]*\}/g) || [];
const fromTokens = rootBlocks.flatMap(b => [...b.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)]).map(([, name, value]) => ({
  name, value: value.trim(), kind: kindOf(name, value.trim(), prevKind.get(name)), definedIn: 'tokens.css',
}));
const inTokens = new Set(fromTokens.map(t => t.name));
// tokens that still live in another file (scoped vars such as --chk, --t-a, --wg-*) stay listed
const stillThere = t => read(t.definedIn).includes(t.name + ':');
const others = m.tokens.filter(t => !inTokens.has(t.name) && t.definedIn !== 'tokens.css' && stillThere(t));
m.tokens = [...fromTokens, ...others];

/* fonts — declared in tokens.css now */
for (const f of m.fonts || []) f.cssPath = 'tokens.css';
for (const f of m.brandFonts || []) f.path = 'tokens.css';
if (!m.globalCssPaths.includes('tokens.css')) m.globalCssPaths.unshift('tokens.css');

/* cards — every page carrying an @dsCard comment */
const attr = (s, k) => (s.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
m.cards = globSync('**/*.html', { cwd: ROOT })
  .filter(p => !/^(node_modules|dist|vendor|research|uploads|scraps)\//.test(p))
  .sort()
  .flatMap(path => {
    const meta = read(path).match(/@dsCard\s+([\s\S]*?)\s*-->/);
    if (!meta) return [];
    const card = { path, group: attr(meta[1], 'group'), viewport: attr(meta[1], 'viewport'), subtitle: attr(meta[1], 'subtitle'), name: attr(meta[1], 'name') };
    for (const k of Object.keys(card)) if (card[k] == null) delete card[k];
    return [card];
  });

const next = JSON.stringify(m);
if (process.argv.includes('--check')) {
  if (next !== before.trim()) { console.error(`${MANIFEST} is out of date — run: node scripts/ds-manifest.mjs`); process.exit(1); }
  console.log(`${MANIFEST} current (${m.components.length} exports, ${m.tokens.length} tokens, ${m.cards.length} cards)`);
} else {
  writeFileSync(join(ROOT, MANIFEST), next);
  console.log(`${MANIFEST}: ${m.components.length} exports, ${m.tokens.length} tokens, ${m.cards.length} cards`);
}
