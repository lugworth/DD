#!/usr/bin/env node
/**
 * check.mjs — repo integrity checks for the digidelic design system.
 *
 *   npm run check
 *
 * Errors (exit 1):
 *   · a local src / href / url() / @import that points at a file that isn't there
 *   · a kit theme colour whose oklch value disagrees with the hex it claims
 *   · a token in tokens.json whose hex disagrees with the CSS variable of the same name
 *   · a tool folder missing from the tools hub, the shell switcher, the nav, or without a README
 *   · a page without <html lang> or <title>
 * Warnings (reported, never fail):
 *   · a stylesheet or page with an infinite animation and no prefers-reduced-motion guard
 *
 * Working material (research/, uploads/, scraps/), build output (dist/) and
 * vendored code are skipped.
 */
import { readFileSync, existsSync, statSync, globSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = /^(node_modules|dist|vendor|research|uploads|scraps)\//;
const rel = p => relative(ROOT, p);
const read = p => readFileSync(join(ROOT, p), 'utf8');
const files = pat => globSync(pat, { cwd: ROOT }).filter(p => !SKIP.test(p)).sort();

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);
const isRedirect = html => /<meta[^>]+http-equiv=["']?refresh/i.test(html);

/* ── 1 · local references ─────────────────────────────────────────── */
const REMOTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:|blob:)/i;
function exists(fromFile, ref) {
  const clean = ref.split(/[?#]/)[0];
  if (!clean) return true;
  let abs = clean.startsWith('/') ? join(ROOT, clean) : resolve(ROOT, dirname(fromFile), clean);
  try { abs = decodeURIComponent(abs); } catch { /* keep raw */ }
  if (existsSync(abs)) {
    return statSync(abs).isDirectory() ? existsSync(join(abs, 'index.html')) : true;
  }
  return existsSync(abs + '.html');   // vercel cleanUrls / dev server
}
function checkRefs(file, text, { html }) {
  const refs = new Set();
  if (html) {
    for (const m of text.matchAll(/\s(?:src|href|poster)=(["'])([^"']+)\1/g)) refs.add(m[2]);
  }
  for (const m of text.matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/g)) refs.add(m[2]);
  for (const m of text.matchAll(/@import\s+(["'])([^"']+)\1/g))
    if (/^[./]/.test(m[2]) || m[2].endsWith('.css')) refs.add(m[2]);   // skip package imports ("tailwindcss")
  for (let ref of refs) {
    ref = ref.trim();
    if (!ref || REMOTE.test(ref)) continue;
    if (/[${}+]|\\/.test(ref) || ref.includes("'") ) continue;   // built at runtime
    if (ref.startsWith('/dist/') || ref.startsWith('dist/')) continue;   // produced by `npm run build`
    if (/^(?:about|javascript|mailto|tel):/.test(ref)) continue;
    if (!exists(file, ref)) err(file, `missing ${ref}`);
  }
}
const htmlFiles = files('**/*.html');
for (const f of htmlFiles) checkRefs(f, read(f), { html: true });
for (const f of files('**/*.css')) checkRefs(f, read(f), { html: false });
for (const f of ['nav-node.js', ...files('tools/shared/*.js')]) {
  const t = read(f);
  checkRefs(f, t, { html: false });
  for (const m of t.matchAll(/path:\s*'([^']+)'/g)) if (!exists(f, m[1])) err(f, `nav destination missing ${m[1]}`);
}

/* ── 2 · kit theme colours vs their hex comments ───────────────────── */
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(1).padEnd(6, '0').slice(i, i + 2), 16));
function oklch(hex) {
  const [r, g, b] = rgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  let H = Math.atan2(B, A) * 180 / Math.PI; if (H < 0) H += 360;
  return [L, Math.hypot(A, B), H];
}
function closeTo(hex, L, C, H) {
  const [l, c, h] = oklch(hex);
  const dh = Math.abs(((h - H + 540) % 360) - 180);
  return Math.abs(l - L) <= 0.02 && Math.abs(c - C) <= 0.03 && (c < 0.02 || dh <= 6);
}
{
  const f = 'ui_kits/shadcn/globals.css';
  for (const m of read(f).matchAll(/(--[\w-]+):\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)[^)]*\);[^\n]*?(#[0-9a-f]{6})/gi))
    if (!closeTo(m[5], +m[2], +m[3], +m[4])) err(f, `${m[1]} oklch(${m[2]} ${m[3]} ${m[4]}) is not ${m[5]}`);
}
{
  const f = 'ui_kits/daisyui/daisyui-digidelic.css';
  for (const m of read(f).matchAll(/(--[\w-]+):\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+);[^\n]*?(#[0-9a-f]{6})/gi))
    if (!closeTo(m[5], m[2] / 100, +m[3], +m[4])) err(f, `${m[1]} ${m[2]}% ${m[3]} ${m[4]} is not ${m[5]}`);
}

/* ── 3 · tokens.json vs CSS custom properties ─────────────────────── */
{
  const css = read('colors_and_type.css') + read('textures.css');
  const vars = new Map([...css.matchAll(/^\s*(--[\w-]+):\s*(#[0-9a-f]{3,8})\s*;/gim)].map(m => [m[1], m[2].toLowerCase()]));
  const tokens = JSON.parse(read('tokens.json'));
  // known, documented collisions: the duotone teal shares a name with the second-set --teal
  const ALLOW = new Set(['color.duotone.teal']);
  (function walk(node, path) {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$') || typeof v !== 'object') continue;
      const p = [...path, k];
      if (typeof v.$value === 'string' && /^#[0-9a-f]{6}$/i.test(v.$value)) {
        const name = '--' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
        const cssVal = vars.get(name);
        if (cssVal && cssVal !== v.$value.toLowerCase() && !ALLOW.has(p.join('.')) && p[1] !== 'cream')
          err('tokens.json', `${p.join('.')} = ${v.$value} but ${name} = ${cssVal}`);
      } else walk(v, p);
    }
  })(tokens.color, ['color']);
}

/* ── 4 · tool registry ─────────────────────────────────────────────── */
{
  const hub = read('tools/index.html');
  const shell = read('tools/shared/digi-shell.js');
  const nav = read('nav-node.js');
  for (const f of files('tools/*/index.html')) {
    const slug = f.split('/')[1];
    if (slug === 'shared' || isRedirect(read(f))) continue;
    if (!hub.includes(`slug:'${slug}'`)) err('tools/index.html', `tool ${slug} is not listed`);
    if (!shell.includes(`slug: '${slug}'`)) err('tools/shared/digi-shell.js', `tool ${slug} is not in the switcher`);
    if (!nav.includes(`/tools/${slug}/`)) err('nav-node.js', `tool ${slug} has no nav destination`);
    if (!existsSync(join(ROOT, 'tools', slug, 'README.md'))) err(f, 'no README.md');
  }
}

/* ── 5 · page basics ───────────────────────────────────────────────── */
for (const f of htmlFiles) {
  if (f.endsWith('.dc.html')) continue;   // design-canvas scaffolding, not a page
  const t = read(f);
  if (isRedirect(t)) continue;
  if (!/<html[^>]*\blang=/i.test(t)) err(f, 'no <html lang>');
  if (!/<title>[^<]+<\/title>/i.test(t)) err(f, 'no <title>');
}

/* ── 6 · motion guard (warning) ────────────────────────────────────── */
const GUARD = /prefers-reduced-motion/;
for (const f of [...files('**/*.css'), 'nav-node.js', ...htmlFiles]) {
  const t = read(f);
  if (/animation[^;{}]*\binfinite\b/.test(t) && !GUARD.test(t)) warn(f, 'infinite animation without a prefers-reduced-motion guard');
}

/* ── report ────────────────────────────────────────────────────────── */
for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`error ${e}`);
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s) — ${htmlFiles.length} pages checked`);
process.exit(errors.length ? 1 : 0);
