#!/usr/bin/env node
/**
 * build-standalone.mjs — bake digidelic HTML pages into single-file builds.
 *
 * Every relative reference is inlined so the output opens anywhere — email
 * it, drop it on a desktop, open from Downloads — with no repo checkout
 * next to it:
 *   · local <link rel=stylesheet> becomes an inline <style> (with the CSS's
 *     own url() asset references resolved against the CSS file's directory)
 *   · local <script src> (.js / .jsx) becomes an inline <script> that keeps
 *     its own type — "module" and "text/babel" survive the trip
 *   · relative ES-module imports (e.g. ../shared/*.js) are inlined into the
 *     importing module, once per script, with their `export`s unwrapped
 *   · fonts / images / video in src="", href="", url() become data URIs
 *   · root-relative paths ("/assets/x.png") resolve against the repo root
 *   · the site-only /nav-node.js overlay is dropped — it links into the
 *     deployed site and means nothing inside a single file
 * Absolute http(s) URLs (CDNs, Google Fonts) are left as-is. Redirect stubs
 * (<meta http-equiv=refresh>) are skipped.
 *
 * Usage:
 *   node tools/build-standalone.mjs                 # build the default set into dist/
 *   node tools/build-standalone.mjs preview/brand-motifs.html [more.html ...]
 *   node tools/build-standalone.mjs 'tools/*\/index.html' tools/index.html
 *
 * Options:
 *   --out <dir>          output directory (default: dist)
 *   --max-image-kb <n>   raster images above this size are downscaled to
 *                        ≤2000px and re-encoded to JPEG q0.85 via headless
 *                        Chromium when playwright-core is installed
 *                        (default: 900). Images with transparency are never
 *                        converted. Without playwright the original bytes
 *                        are inlined verbatim and shared-CSS assets cannot
 *                        be pruned, so builds that pull in styles.css get
 *                        very large. `npm install` brings playwright-core;
 *                        it uses $CHROMIUM_PATH, a Playwright-installed
 *                        Chromium, or a system Chrome, in that order.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, globSync } from 'node:fs';
import { dirname, resolve, join, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif',
  webp:'image/webp', svg:'image/svg+xml', avif:'image/avif',
  ttf:'font/ttf', otf:'font/otf', woff:'font/woff', woff2:'font/woff2',
  mp4:'video/mp4', webm:'video/webm',
};
const ASSET_EXT = 'png|jpe?g|gif|webp|svg|avif|ttf|otf|woff2?|mp4';

const args = process.argv.slice(2);
function takeFlag(name, dflt){
  const i = args.indexOf(name);
  if (i === -1) return dflt;
  const v = args[i+1]; args.splice(i,2); return v;
}
const OUT = resolve(ROOT, takeFlag('--out','dist'));
const MAX_IMAGE_KB = parseInt(takeFlag('--max-image-kb','900'),10);

const patterns = args.length ? args : [
  'preview/*.html', 'ui_kits/*/*.html', 'tools/index.html', 'tools/*/index.html',
];
const targets = [...new Set(patterns.flatMap(a =>
  /[*?[]/.test(a) ? globSync(a,{cwd:ROOT}).sort() : [a]
).map(p=>resolve(ROOT,p)))]
  .filter(p => !/<meta[^>]+http-equiv=["']?refresh/i.test(readFileSync(p,'utf8')));

/* ── optional Chromium-based JPEG re-encoder for oversized rasters ── */
let encoder = null;
async function initEncoder(){
  try {
    const { chromium } = await import('playwright-core');
    const exe = process.env.CHROMIUM_PATH
      || globSync('/opt/pw-browsers/chromium-*/chrome-linux/chrome')[0];
    const attempts = exe ? [{executablePath:exe}] : [{}, {channel:'chrome'}];
    let browser = null;
    for (const opts of attempts){
      try { browser = await chromium.launch(opts); break; } catch { /* next */ }
    }
    if (!browser) throw new Error('no chromium');
    const page = await browser.newPage();
    /* Pages are observed over a throwaway local HTTP server rather than
       file://, so root-relative refs (/tokens.css, /tools/shared/…) load the
       way the dev server and Vercel serve them. */
    const TYPES = { ...MIME, html:'text/html', css:'text/css', js:'text/javascript',
      mjs:'text/javascript', jsx:'text/javascript', json:'application/json', txt:'text/plain' };
    const server = createServer((req, res) => {
      let p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(ROOT)) { res.writeHead(403).end(); return; }
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': TYPES[p.split('.').pop().toLowerCase()] || 'application/octet-stream' });
      res.end(readFileSync(p));
    });
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    const origin = `http://127.0.0.1:${server.address().port}`;
    encoder = {
      browser,
      server,
      /* load the original page in-repo and record which local assets it
         actually fetches — used to prune unused rules from shared CSS */
      async observe(file){
        const p = await browser.newPage();
        const used = new Set();
        p.on('request',r=>{
          const u = r.url();
          if (u.startsWith(origin + '/'))
            used.add(join(ROOT, decodeURIComponent(new URL(u).pathname)));
        });
        try { await p.goto(`${origin}/${relative(ROOT,file).replace(/\\/g,'/')}`,{timeout:15000}); await p.waitForTimeout(4000); }
        catch { /* offline CDN failures etc — the local requests still fired */ }
        await p.close();
        return used;
      },
      async convert(bytes, mime){
        return page.evaluate(async ({b64,mime})=>{
          const img = new Image();
          img.src = `data:${mime};base64,${b64}`;
          await img.decode();
          const scale = Math.min(1, 2000/Math.max(img.naturalWidth,img.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.round(img.naturalWidth*scale);
          c.height = Math.round(img.naturalHeight*scale);
          const ctx = c.getContext('2d', {willReadFrequently:true});
          ctx.drawImage(img,0,0,c.width,c.height);
          const d = ctx.getImageData(0,0,c.width,c.height).data;
          for(let i=3;i<d.length;i+=4) if(d[i]<250) return null;   // keep alpha assets intact
          const url = c.toDataURL('image/jpeg',0.85);
          return url.slice(url.indexOf(',')+1);
        },{b64:Buffer.from(bytes).toString('base64'),mime});
      },
    };
  } catch {
    console.warn('! playwright-core / Chromium unavailable — inlining assets verbatim,'
      + ' without pruning or JPEG re-encoding (builds will be larger).');
  }
}

/* ── shared asset cache (absolute path → data URI) ── */
const assetCache = new Map();
const stats = { inlined:0, converted:0, missing:0 };
async function loadAsset(absPath){
  if (assetCache.has(absPath)) return assetCache.get(absPath);
  if (!existsSync(absPath)){
    stats.missing++;
    console.warn(`  ! missing ${relative(ROOT,absPath)}`);
    assetCache.set(absPath, null);
    return null;
  }
  const ext = absPath.split('.').pop().toLowerCase();
  let mime = MIME[ext] || 'application/octet-stream';
  const bytes = readFileSync(absPath);
  let b64 = bytes.toString('base64');
  if (encoder && (mime==='image/png'||mime==='image/jpeg')
      && bytes.length > MAX_IMAGE_KB*1024){
    const out = await encoder.convert(bytes, mime);
    if (out){ b64 = out; mime = 'image/jpeg'; stats.converted++; }
  }
  const uri = `data:${mime};base64,${b64}`;
  assetCache.set(absPath, uri);
  stats.inlined++;
  return uri;
}

const isRemote = s=>/^(https?:|data:|blob:|\/\/|#)/.test(s);
/* local reference → absolute file path. "/x" means the repo root, the way the
   dev server and Vercel serve it; anything else is relative to `baseDir`. */
const localPath = (baseDir, ref) => {
  const clean = ref.split(/[?#]/)[0];
  return clean.startsWith('/') ? join(ROOT, clean) : resolve(baseDir, clean);
};
/* String.replace with an async callback. Replacements are applied through a
   function, so `$&`, `$1`… inside inlined code are never treated as patterns. */
async function replaceAsync(str, re, fn){
  const parts = []; let last = 0;
  for (const m of str.matchAll(re)){
    parts.push(str.slice(last, m.index), await fn(...m));
    last = m.index + m[0].length;
  }
  parts.push(str.slice(last));
  return parts.join('');
}
const URL_RE = new RegExp(`url\\((['"]?)(?!https?:|data:|\\/\\/|#)([^'")]+?\\.(?:${ASSET_EXT}))\\1\\)`,'g');
const ATTR_RE = new RegExp(`(src|href|poster)=("|')(?!https?:|data:|#|\\/\\/)([^"']+?\\.(?:${ASSET_EXT}))\\2`,'g');

async function inlineCssText(css, cssDir, usedSet){
  const refs = [...css.matchAll(URL_RE)].map(m=>m[2]);
  const map = new Map();
  for (const r of new Set(refs)){
    const abs = localPath(cssDir,r);
    if (usedSet && !usedSet.has(abs)){ stats.pruned++; continue; }   // rule never fetched by this page
    map.set(r, await loadAsset(abs));
  }
  return css.replace(URL_RE,(m,q,ref)=>{
    const uri = map.get(ref);
    return uri ? `url(${q}${uri}${q})` : m;
  });
}

/* Inline the relative static imports of an ES module. Each imported file is
   included once per script (its own imports first), with `export` keywords
   unwrapped so the bindings land in the importing module's scope. Bare and
   remote specifiers are left alone; `import * as` and `export *` are not
   supported and are reported. */
const IMPORT_RE = /^[ \t]*import\s+(?:([\w$\s{},*]+?)\s+from\s+)?(['"])((?:\.{1,2}\/|\/)[^'"]+)\2[ \t]*;?/gm;
let defaultSeq = 0;
function inlineModuleImports(code, baseDir, seen){
  return code.replace(IMPORT_RE, (full, clause, q, spec) => {
    const abs = localPath(baseDir, spec);
    if (!existsSync(abs)){ stats.missing++; console.warn(`  ! missing import ${spec}`); return full; }
    let out = '';
    if (!seen.has(abs)){
      seen.add(abs);
      const mod = { defaultName: null };
      const src = unwrapExports(inlineModuleImports(readFileSync(abs,'utf8'), dirname(abs), seen), mod);
      defaultNames.set(abs, mod.defaultName);
      out += `// ── inlined from ${relative(ROOT,abs)} ──\n${src}\n`;
    }
    return out + bindClause(clause, defaultNames.get(abs), spec);
  });
}
const defaultNames = new Map();   // module path → name its default export is bound to
function unwrapExports(src, mod){
  return src
    .replace(/^([ \t]*)export\s+default\s+(async\s+function\*?|function\*?|class)\s+([\w$]+)/gm,
      (m, ind, kw, name) => { mod.defaultName = name; return `${ind}${kw} ${name}`; })
    .replace(/^([ \t]*)export\s+default\s+/gm,
      (m, ind) => { mod.defaultName = `__dd_default_${++defaultSeq}`; return `${ind}const ${mod.defaultName} = `; })
    .replace(/^([ \t]*)export\s+(?=(?:async\s+)?function|class|const|let|var)/gm, '$1')
    .replace(/^[ \t]*export\s*\{([^}]*)\}\s*(?:from\s*(['"])[^'"]+\2)?\s*;?/gm, (m, list, q) => {
      if (q){ console.warn('  ! `export … from` is not supported by the inliner'); return `/* ${m.trim()} */`; }
      return list.split(',').map(x => x.trim()).filter(Boolean).map(x => {
        const [a, b] = x.split(/\s+as\s+/);
        if (b === 'default'){ mod.defaultName = a; return ''; }
        return b && b !== a ? `const ${b} = ${a};` : '';
      }).join('\n');
    })
    .replace(/^[ \t]*export\s*\*.*$/gm, m => { console.warn('  ! `export *` is not supported by the inliner'); return `/* ${m.trim()} */`; });
}
function bindClause(clause, defaultName, spec){
  if (!clause) return '';
  const lines = [];
  let rest = clause.trim();
  const ns = rest.match(/\*\s+as\s+([\w$]+)/);
  if (ns){ console.warn(`  ! \`import * as ${ns[1]}\` from ${spec} is not supported by the inliner`); }
  const named = rest.match(/\{([^}]*)\}/);
  const def = rest.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+[\w$]+/, '').replace(/,/g,' ').trim();
  if (def){
    if (!defaultName) console.warn(`  ! ${spec} has no default export for \`${def}\``);
    else if (def !== defaultName) lines.push(`const ${def} = ${defaultName};`);
  }
  if (named) for (const x of named[1].split(',').map(x=>x.trim()).filter(Boolean)){
    const [a, b] = x.split(/\s+as\s+/);
    if (b && b !== a) lines.push(`const ${b} = ${a === 'default' ? defaultName : a};`);
  }
  return lines.join('\n');
}

/* A linked stylesheet with its local @imports expanded in place (styles.css
   is only @imports, so without this a standalone page loses every token).
   Remote @imports (Google Fonts) are hoisted so they stay first and valid. */
const IMPORT_CSS_RE = /@import\s+(?:url\(\s*(['"]?)([^'")]+)\1\s*\)|(['"])([^'"]+)\3)\s*([^;]*);/g;
async function loadCss(cssPath, usedSet, seen = new Set()){
  if (seen.has(cssPath)) return { hoisted: [], body: '' };
  seen.add(cssPath);
  const cssDir = dirname(cssPath);
  const hoisted = [];
  let body = readFileSync(cssPath,'utf8');
  body = await replaceAsync(body, IMPORT_CSS_RE, async (full, q1, u1, q2, u2, media) => {
    const ref = u1 || u2;
    if (isRemote(ref)){ hoisted.push(full); return ''; }
    const abs = localPath(cssDir, ref);
    if (!existsSync(abs)){ stats.missing++; console.warn(`  ! missing @import ${ref}`); return full; }
    const sub = await loadCss(abs, usedSet, seen);
    hoisted.push(...sub.hoisted);
    return media.trim() ? `@media ${media.trim()} {\n${sub.body}\n}` : sub.body;
  });
  return { hoisted, body: await inlineCssText(body, cssDir, usedSet) };
}

function flatName(file){
  const rel = relative(ROOT,file).replace(/\\/g,'/');
  if (basename(rel)==='index.html') return rel.split('/').slice(0,-1).join('-')+'.html';
  return rel.replace(/\.html$/,'').split('/').join('-')+'.html';
}

async function build(file){
  let html = readFileSync(file,'utf8');
  const dir = dirname(file);
  Object.assign(stats,{inlined:0,converted:0,missing:0,pruned:0});
  /* Inlined CSS/JS goes into a stash and is swapped back in at the end, so a
     later pass never re-scans it (a CSS comment that mentions
     <script src="glitch.js"> must not be mistaken for a script tag). */
  const stashed = [];
  const stash = text => `\u0000${stashed.push(text)-1}\u0000`;

  /* which local assets does this page actually fetch? (prunes shared-CSS rules) */
  const usedSet = encoder ? await encoder.observe(file) : null;

  /* 1 · the page's own <style> blocks + style="" attributes: url() refs
         relative to the html (before any linked CSS is injected, so pruned
         leftovers in shared styles are never re-resolved from the wrong dir) */
  html = await inlineCssText(html, dir);

  /* 2 · src/href/poster asset attributes */
  const attrRefs = [...html.matchAll(ATTR_RE)].map(m=>m[3]);
  const map = new Map();
  for (const r of new Set(attrRefs)) map.set(r, await loadAsset(localPath(dir,r)));
  html = html.replace(ATTR_RE,(m,attr,q,ref)=>{
    const uri = map.get(ref);
    return uri ? `${attr}=${q}${uri}${q}` : m;
  });

  /* 3 · local stylesheets → inline <style> (urls resolved against the css dir;
         url() rules the page never fetched are left untouched) */
  const links = [...html.matchAll(/<link\b[^>]*href=("|')([^"']+\.css)\1[^>]*\/?>/g)]
    .filter(m=>!isRemote(m[2]));
  for (const m of links){
    const cssPath = localPath(dir, m[2]);
    if (!existsSync(cssPath)){ stats.missing++; console.warn(`  ! missing ${m[2]}`); continue; }
    const { hoisted, body } = await loadCss(cssPath, usedSet);
    const css = [...new Set(hoisted)].join('\n') + '\n' + body;
    html = html.replace(m[0], () => stash(`<style>\n${css}\n</style>`));
  }

  /* 4 · scripts. The site-only nav overlay is dropped; local src scripts are
         inlined with their own attributes (minus src/defer/async/integrity);
         module scripts get their relative imports inlined. Classic and
         text/babel inline scripts are left exactly as written. */
  html = html.replace(/[ \t]*<script\b[^>]*\bsrc=("|')\/nav-node\.js\1[^>]*>\s*<\/script>[ \t]*\n?/g, '');
  html = await replaceAsync(html, /<script\b([^>]*)>([\s\S]*?)<\/script>/g, async (full, attrs, body) => {
    const srcM = attrs.match(/\bsrc=("|')([^"']+)\1/);
    const isModule = /\btype=("|')?module\1/.test(attrs);
    let code = body, codeDir = dir;
    if (srcM){
      const src = srcM[2];
      if (isRemote(src) || !/\.(m?js|jsx)$/.test(src.split(/[?#]/)[0])) return full;
      const p = localPath(dir, src);
      if (!existsSync(p)){ stats.missing++; console.warn(`  ! missing ${src}`); return full; }
      code = readFileSync(p,'utf8'); codeDir = dirname(p);
      attrs = attrs.replace(srcM[0], '')
        .replace(/\s(?:defer|async)\b(?!=)/g, '')
        .replace(/\s(?:integrity|crossorigin)=("|')[^"']*\1/g, '');
    } else if (!isModule) {
      return full;
    }
    if (isModule) code = inlineModuleImports(code, codeDir, new Set());
    return stash(`<script${attrs.replace(/\s+$/,'')}>\n${code.replace(/<\/script/gi,'<\\/script')}\n</script>`);
  });
  html = html.replace(/\u0000(\d+)\u0000/g, (m, i) => stashed[+i]);

  mkdirSync(OUT,{recursive:true});
  const out = join(OUT, flatName(file));
  writeFileSync(out, html);
  const kb = (statSync(out).size/1024)|0;
  console.log(`✔ ${relative(ROOT,out)}  ${kb}KB  (${stats.inlined} new assets, ${stats.converted} → jpeg, ${stats.pruned} unused pruned${stats.missing?`, ${stats.missing} missing`:''})`);
}

await initEncoder();
for (const t of targets) await build(t);
if (encoder) { await encoder.browser.close(); encoder.server.close(); }
