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
 *   · a tool page that doesn't load tokens.css + rack.css, or whose code/name drifts between shell and nav
 *   · a :root block outside tokens.css that defines a colour token as a raw hex (aliases via var() are fine)
 *   · components/core.js ramps or tailwind.config.js colours that disagree with tokens.css
 *   · _ds_bundle.js out of date: a component export missing, or a source hash that no longer matches
 *   · system/index.html card list or _ds_manifest.json out of date (their generators' --check)
 *   · an asset path that breaks at a page's live URL (Vercel cleanUrls drops the trailing slash)
 *   · a page without <html lang> or <title>
 * Warnings (reported, never fail):
 *   · a stylesheet or page with an infinite animation and no prefers-reduced-motion guard
 *
 * Working material (research/, uploads/, scraps/), build output (dist/) and
 * vendored code are skipped.
 */
import { readFileSync, existsSync, statSync, globSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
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

/* tokens.css — the single source. Map of --name → resolved lowercase value. */
const TOKENS = (() => {
  const blocks = read('tokens.css').replace(/\/\*[\s\S]*?\*\//g, '').match(/:root\s*\{[^}]*\}/g) || [];
  const raw = new Map(blocks.flatMap(b => [...b.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)]).map(m => [m[1], m[2].trim()]));
  const resolve = (v, depth = 0) => {
    const m = v.match(/^var\((--[\w-]+)\)$/);
    return m && depth < 12 && raw.has(m[1]) ? resolve(raw.get(m[1]), depth + 1) : v.toLowerCase();
  };
  return new Map([...raw].map(([k, v]) => [k, resolve(v)]));
})();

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
  const vars = TOKENS;
  const tokens = JSON.parse(read('tokens.json'));
  // the duotone teal lives at --duo-teal; --teal is the second-set knit plate
  const RENAMED = { 'color.duotone.teal': '--duo-teal' };
  const ALLOW = new Set();
  (function walk(node, path) {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$') || typeof v !== 'object') continue;
      const p = [...path, k];
      if (typeof v.$value === 'string' && /^#[0-9a-f]{6}$/i.test(v.$value)) {
        const name = RENAMED[p.join('.')] || '--' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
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
    const page = read(f);
    if (!/href="[^"]*tokens\.css"/.test(page)) err(f, 'does not load tokens.css');
    if (slug !== 'reaction-field' && !/href="[^"]*shared\/rack\.css"/.test(page)) err(f, 'does not load shared/rack.css');
  }
  // shell switcher and nav must agree on every tool's code and name
  const shellTools = [...shell.matchAll(/slug:\s*'([^']+)',\s*code:\s*'([^']+)',\s*name:\s*'([^']+)'/g)].map(m => ({ slug: m[1], code: m[2], name: m[3] }));
  for (const t of shellTools) {
    const m = nav.match(new RegExp(`name:\\s*'([^']+)'[^}]*path:\\s*'/tools/${t.slug}/index\\.html',\\s*code:\\s*'([^']+)'`));
    if (!m) { err('nav-node.js', `no entry for /tools/${t.slug}/`); continue; }
    if (m[2] !== t.code) err('nav-node.js', `${t.slug} is ${m[2]} but the shell says ${t.code}`);
    if (m[1].toUpperCase() !== t.name.toUpperCase()) err('nav-node.js', `${t.slug} is "${m[1]}" but the shell says "${t.name}"`);
  }
  const count = shellTools.length;
  for (const [f, re] of [['metadata.json', /(\d+) canonical tools/i], ['README.md', /(\d+) (?:canonical )?(?:generative )?tools/i], ['llms.txt', /(\d+) (?:canonical )?(?:generative )?tools/i]]) {
    if (!existsSync(join(ROOT, f))) continue;
    const m = read(f).match(re);
    if (m && +m[1] !== count) err(f, `says ${m[1]} tools but the shell lists ${count}`);
  }
}

/* ── 4b · one token source ─────────────────────────────────────────── */
{
  // tools set --accent* to their own signature colour; kit themes map onto tokens via var()
  const LOCAL_OK = /^--accent(-text)?$/;
  for (const f of [...htmlFiles, ...files('**/*.css')]) {
    if (f === 'tokens.css' || /^ui_kits\/(shadcn\/globals|daisyui\/)/.test(f)) continue;
    for (const block of read(f).matchAll(/:root\s*\{([^}]*)\}/g))
      for (const m of block[1].matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{3,8})\b/gi))
        if (!LOCAL_OK.test(m[1])) err(f, `${m[1]}: ${m[2]} defined outside tokens.css — use var(--token)`);
  }
  // component ramps (core.js) and Tailwind colours must match tokens.css
  const core = read('components/core.js');
  const ramp = name => Object.fromEntries([...(core.match(new RegExp(`const ${name} = \\{([^}]*)\\}`)) || ['', ''])[1].matchAll(/(\w+):\s*'(#[0-9a-f]{6})'/gi)].map(m => [m[1], m[2].toLowerCase()]));
  for (const [stop, hex] of Object.entries(ramp('RAMP_BLACK')))
    if (TOKENS.get('--' + stop) !== hex) err('components/core.js', `RAMP_BLACK.${stop} ${hex} ≠ tokens.css --${stop} ${TOKENS.get('--' + stop)}`);
  for (const [stop, hex] of Object.entries(ramp('RAMP_CREAM')))
    if (TOKENS.get('--c-' + stop) !== hex) err('components/core.js', `RAMP_CREAM.${stop} ${hex} ≠ tokens.css --c-${stop} ${TOKENS.get('--c-' + stop)}`);
  const TW = { coral: '--coral', sky: '--sky', teal: '--duo-teal', lime: '--lime', orange: '--orange', green: '--green', cyan: '--cyan', pink: '--pink', cobalt: '--cobalt', magenta: '--magenta', night: '--night', violet: '--violet', indigo: '--indigo' };
  const tw = read('tailwind.config.js');
  for (const [k, v] of Object.entries(TW)) {
    const m = tw.match(new RegExp(`\\b${k}:\\s*(?:\\{\\s*DEFAULT:\\s*)?'(#[0-9a-f]{6})'`, 'i'));
    if (m && m[1].toLowerCase() !== TOKENS.get(v)) err('tailwind.config.js', `${k} ${m[1]} ≠ tokens.css ${v} ${TOKENS.get(v)}`);
  }
}

/* ── 4c · component bundle freshness ───────────────────────────────── */
{
  const bundle = read('_ds_bundle.js');
  const header = JSON.parse((bundle.match(/@ds-bundle: (\{.*?\}) \*\//s) || [, '{}'])[1]);
  const listed = new Set((header.components || []).map(c => `${c.sourcePath}#${c.name}`));
  for (const f of files('components/*/*.jsx')) {
    for (const m of read(f).matchAll(/^export (?:function|const) (\w+)/gm))
      if (!listed.has(`${f}#${m[1]}`)) err('_ds_bundle.js', `${f} exports ${m[1]} but the bundle doesn't`);
  }
  for (const [src, hash] of Object.entries(header.sourceHashes || {})) {
    if (!existsSync(join(ROOT, src))) { err('_ds_bundle.js', `source ${src} is gone`); continue; }
    const now = createHash('sha256').update(readFileSync(join(ROOT, src))).digest('hex').slice(0, 12);
    if (now !== hash) err('_ds_bundle.js', `${src} changed since it was bundled (${hash} → ${now})`);
  }
}

/* ── 4e · clean URLs ───────────────────────────────────────────────── */
/* vercel.json has cleanUrls: /tools/x/index.html is served at /tools/x — no
   trailing slash — so a relative asset path loses a directory there. Assets
   referenced from a page must still resolve at that URL. */
if (JSON.parse(read('vercel.json')).cleanUrls) {
  for (const f of htmlFiles) {
    if (!f.includes('/')) continue;
    const clean = '/' + f.replace(/\/index\.html$/, '').replace(/\.html$/, '');
    const html = read(f);
    const refs = [...html.matchAll(/<(?:link|script|img|iframe|source)\b[^>]*?\b(?:href|src)="([^"#?]+)/g),
                  ...html.matchAll(/^\s*import\s[^'"]*?from\s+['"](\.{1,2}\/[^'"]+)['"]/gm)];
    for (const m of refs) {
      const ref = m[1];
      if (/^(?:[a-z]+:|\/|\$\{)/i.test(ref)) continue;
      const atClean = new URL(ref, 'https://x' + clean).pathname.slice(1);
      if (!existsSync(join(ROOT, decodeURIComponent(atClean))))
        err(f, `"${ref}" breaks at the live URL ${clean} (cleanUrls drops the trailing slash) — use /${new URL(ref, 'https://x/' + f).pathname.slice(1)}`);
    }
  }
}

/* ── 4d · generated indexes ────────────────────────────────────────── */
{
  for (const [script, file] of [['system-index.mjs', 'system/index.html'], ['ds-manifest.mjs', '_ds_manifest.json']]) {
    const r = spawnSync(process.execPath, [join(ROOT, 'scripts', script), '--check'], { encoding: 'utf8' });
    if (r.status !== 0) err(file, `out of date — run: node scripts/${script}`);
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
