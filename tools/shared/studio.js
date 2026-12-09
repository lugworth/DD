/**
 * studio.js — shared engine room for the digidelic "studio" tools
 * (Circuit Matrix, Colony Display, Signal Scope, Overprint, Glyph Foundry).
 *
 *   createControls(state, spec, onChange)  → sliders / segments / toggles / colours from a spec
 *   createStudio(opts)                     → presets, mutate · breed · auto-evolve, variant trail,
 *                                            saved library (localStorage + JSON file), settings code
 *   createShell(opts)                      → full screen / focus, keys, export grid, fps, status line
 *                                            (g, c, [ and ] belong to digi-shell: glitch, CRT, prev/next tool)
 *
 * A spec entry:  key: { type:'range'|'choice'|'bool'|'color', label, group, min, max, step,
 *                       options:[[value,label],…], fmt(v), evolve:false }
 * Tools keep their own drawing content (circuits, paths, posters, glyphs) and hand it to the
 * studio through content.get / content.set (+ optional content.mutate / content.breed).
 */
import { ExportManager } from './export-manager.js';

export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const gauss = rnd => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
export const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids) if (c != null) n.append(c);
  return n;
};
const decimals = step => { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; };

/* ── colour helpers (mutation works in HSL) ── */
export function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h * 360, s, l];
}
export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
export const hexToRgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

/* ═════════════ controls ═════════════ */
export function createControls(state, spec, onChange) {
  const views = new Map();
  const fmt = (k, v) => spec[k].fmt ? spec[k].fmt(v) : (spec[k].type === 'range' ? Number(v).toFixed(decimals(spec[k].step ?? 1)) : String(v));
  function build(k) {
    const s = spec[k], id = 'p-' + k;
    if (s.type === 'range') {
      const val = el('span', { class: 'val' });
      const input = el('input', { type: 'range', id, min: s.min, max: s.max, step: s.step ?? 1, 'aria-label': s.label });
      input.addEventListener('input', () => { state[k] = +input.value; paint(); onChange(k, 'live'); });
      input.addEventListener('change', () => onChange(k, 'commit'));
      const paint = () => { input.value = state[k]; val.textContent = fmt(k, state[k]); input.style.setProperty('--p', ((state[k] - s.min) / (s.max - s.min) * 100) + '%'); };
      views.set(k, paint);
      return el('div', { class: 'param' }, el('div', { class: 'lab' }, el('label', { class: 'name', for: id, text: s.label }), val), input);
    }
    if (s.type === 'choice' || s.type === 'bool') {
      const opts = s.type === 'bool' ? [[true, 'On'], [false, 'Off']] : s.options;
      const group = el('div', { class: 'seg' + (opts.length > 4 ? ' wrap' : ''), role: 'group', 'aria-label': s.label });
      const btns = opts.map(([v, lab]) => {
        const b = el('button', { type: 'button', text: lab, onclick: () => { state[k] = v; paint(); onChange(k, 'commit'); } });
        group.append(b); return [v, b];
      });
      const paint = () => btns.forEach(([v, b]) => b.setAttribute('aria-pressed', String(state[k] === v)));
      views.set(k, paint);
      return el('div', {}, el('span', { class: 'seg-label', text: s.label }), group);
    }
    if (s.type === 'color') {
      const input = el('input', { type: 'color', id });
      input.addEventListener('input', () => { state[k] = input.value; onChange(k, 'live'); });
      input.addEventListener('change', () => onChange(k, 'commit'));
      views.set(k, () => { input.value = state[k]; });
      return el('label', { for: id }, s.label, input);
    }
    throw new Error('studio: unknown control type for ' + k);
  }
  return {
    /** mount(container, keys) — colour keys are gathered into one swatch grid */
    mount(container, keys) {
      const colours = keys.filter(k => spec[k].type === 'color');
      let sw = null;
      for (const k of keys) {
        if (spec[k].type === 'color') { if (!sw) { sw = el('div', { class: 'swatches' }); container.append(sw); } sw.append(build(k)); }
        else container.append(build(k));
      }
      if (colours.length && !sw) container.append(el('div', { class: 'swatches' }));
      this.refresh();
    },
    refresh() { views.forEach(paint => paint()); },
  };
}

/* ═════════════ studio: presets · evolve · trail · library ═════════════ */
export function createStudio(o) {
  const { id, spec, state, apply, presets = [], canvas, status = () => {} } = o;
  const content = o.content || null;
  const groups = o.groups || [];
  const LIB = 'dd-studio:' + id, LAST = 'dd-studio:' + id + ':last';
  const enabledGroups = new Set(groups.map(g => g[0]).concat(content ? ['content'] : []));
  let rnd = mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  let trail = [], cursor = -1, evolveTimer = null, tweenRaf = 0, presetIdx = -1;
  let evolveEvery = o.evolveEvery || 6;

  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
  const snapshot = () => ({ params: clone(Object.fromEntries(Object.keys(spec).map(k => [k, state[k]]))), content: content ? clone(content.get()) : undefined });
  const live = k => spec[k].evolve !== false && (!spec[k].group || enabledGroups.has(spec[k].group));

  function thumb() {
    if (!canvas || !canvas.width) return '';
    const t = document.createElement('canvas'), w = 128, h = Math.max(1, Math.round(128 * canvas.height / canvas.width));
    t.width = w; t.height = h;
    const g = t.getContext('2d'); g.drawImage(canvas, 0, 0, w, h);
    try { return t.toDataURL('image/jpeg', .72); } catch { return ''; }
  }

  /* apply a snapshot, optionally tweening numeric params */
  function restore(snap, { tween = o.tween !== false, push = true, label = '' } = {}) {
    cancelAnimationFrame(tweenRaf);
    if (snap.content !== undefined && content) content.set(clone(snap.content));
    const target = snap.params || {};
    const numeric = Object.keys(target).filter(k => spec[k] && spec[k].type === 'range' && typeof state[k] === 'number');
    for (const k of Object.keys(target)) if (spec[k] && !numeric.includes(k)) state[k] = target[k];
    if (!tween || !numeric.length) {
      numeric.forEach(k => state[k] = target[k]); apply('commit'); afterChange(push, label); return;
    }
    const from = Object.fromEntries(numeric.map(k => [k, state[k]])), t0 = performance.now(), dur = o.tweenMs || 900;
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      numeric.forEach(k => { const s = spec[k]; let v = lerp(from[k], target[k], e); if ((s.step ?? 1) >= 1) v = Math.round(v); state[k] = v; });
      apply(t < 1 ? 'tween' : 'commit');
      if (t < 1) tweenRaf = requestAnimationFrame(step); else afterChange(push, label);
    };
    apply('tween'); tweenRaf = requestAnimationFrame(step);
  }
  function afterChange(push, label) { ui.refresh(); if (push) setTimeout(() => pushTrail(label), o.thumbDelay ?? 500); save(); }

  /* trail of variants (newest last) */
  function pushTrail() {
    const snap = snapshot(); snap.thumb = thumb();
    trail = trail.slice(0, cursor + 1); trail.push(snap);
    if (trail.length > 18) trail.shift();
    cursor = trail.length - 1; ui.drawTrail();
  }

  /* mutation */
  function mutated(amount) {
    const p = snapshot();
    for (const k of Object.keys(spec)) {
      if (!live(k)) continue;
      const s = spec[k], v = p.params[k];
      if (s.type === 'range') {
        let n = v + gauss(rnd) * (s.max - s.min) * amount * .32;
        n = clamp(n, s.min, s.max); const st = s.step ?? 1; n = Math.round(n / st) * st;
        p.params[k] = +n.toFixed(decimals(st));
      } else if (s.type === 'choice') {
        if (rnd() < amount * .45) p.params[k] = s.options[Math.floor(rnd() * s.options.length)][0];
      } else if (s.type === 'bool') {
        if (rnd() < amount * .2) p.params[k] = !v;
      } else if (s.type === 'color') {
        const [h, sat, l] = hexToHsl(v);
        p.params[k] = hslToHex(h + gauss(rnd) * 70 * amount, clamp(sat + gauss(rnd) * .2 * amount, 0, 1), clamp(l + gauss(rnd) * .14 * amount, .04, .96));
      }
    }
    if (content && content.mutate && enabledGroups.has('content')) p.content = content.mutate(p.content, amount, rnd);
    return p;
  }
  function mutate(amount = .35, label) { presetIdx = -1; restore(mutated(amount), { label: label || (amount > .5 ? 'wild' : 'mutate') }); status(amount > .5 ? 'wild mutation_' : 'mutated_'); }

  /* breed: cross the current state with a preset, a saved look or an earlier variant */
  function breed() {
    const pool = [...presets, ...library(), ...trail.slice(0, -1)].filter(Boolean);
    if (!pool.length) { mutate(.3); return; }
    const mate = pool[Math.floor(rnd() * pool.length)], cur = snapshot(), kid = snapshot();
    for (const k of Object.keys(spec)) {
      if (!live(k) || !mate.params || !(k in mate.params)) continue;
      const s = spec[k], a = cur.params[k], b = mate.params[k];
      if (s.type === 'range') { const t = rnd(); let v = lerp(a, b, t); const st = s.step ?? 1; v = Math.round(v / st) * st; kid.params[k] = +v.toFixed(decimals(st)); }
      else kid.params[k] = rnd() < .5 ? a : b;
    }
    if (content && enabledGroups.has('content') && mate.content !== undefined)
      kid.content = content.breed ? content.breed(cur.content, clone(mate.content), rnd) : (rnd() < .5 ? cur.content : clone(mate.content));
    presetIdx = -1; restore(kid, { label: 'breed' }); status('bred with ' + (mate.name || 'a variant') + '_');
  }

  function setEvolve(on) {
    clearInterval(evolveTimer); evolveTimer = null;
    if (on) { evolveTimer = setInterval(() => mutate(.22, 'evolve'), evolveEvery * 1000); status('evolving every ' + evolveEvery + 's_'); }
    ui.refresh();
  }

  function loadPreset(i) {
    const p = presets[i]; if (!p) return;
    presetIdx = i;
    const base = snapshot();
    restore({ params: Object.assign(base.params, clone(o.defaults || {}), clone(p.params || {})), content: p.content !== undefined ? clone(p.content) : (o.presetContent ? o.presetContent(p) : base.content) }, { label: p.name, tween: false });
    status(p.name.toLowerCase() + ' loaded_');
  }

  /* library (localStorage) */
  function library() { try { return JSON.parse(localStorage.getItem(LIB) || '[]'); } catch { return []; } }
  function writeLib(list) {
    try { localStorage.setItem(LIB, JSON.stringify(list)); return true; }
    catch { status('library full — export it, then delete some_'); return false; }
  }
  function saveToLibrary(name) {
    const s = snapshot(); s.name = (name || '').trim() || ('look ' + (library().length + 1)); s.thumb = thumb(); s.t = Date.now();
    const list = library(); list.unshift(s);
    if (writeLib(list)) { ui.drawLib(); status('saved "' + s.name + '"_'); }
  }
  function save() { try { localStorage.setItem(LAST, JSON.stringify(snapshot())); } catch { /* full */ } }
  function loadLast() { try { const s = JSON.parse(localStorage.getItem(LAST) || 'null'); if (s && s.params) { restore(s, { tween: false, push: false }); return true; } } catch {} return false; }

  /* settings code (portable) */
  const enc = obj => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = str => JSON.parse(decodeURIComponent(escape(atob(str.trim().replace(/-/g, '+').replace(/_/g, '/')))));
  function code() { return enc(snapshot()); }
  function applyCode(str) { try { const s = dec(str); if (!s || !s.params) throw 0; restore(s, { tween: false, label: 'code' }); return true; } catch { status('that code did not parse_'); return false; } }

  function download(name, text, type = 'application/json') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ── UI ── */
  const ui = {
    build() {
      const E = o.el || {};
      if (E.presets) {
        E.presets.innerHTML = '';
        const grid = el('div', { class: 'preset-grid', role: 'group', 'aria-label': 'Presets' });
        presets.forEach((p, i) => grid.append(el('button', { type: 'button', text: p.name, title: p.note || p.name, 'data-i': i, onclick: () => loadPreset(i) })));
        E.presets.append(grid);
      }
      if (E.evolve) {
        E.evolve.innerHTML = '';
        const row = el('div', { class: 'evolve-row' },
          el('button', { type: 'button', text: '± Mutate', title: 'small mutation (m)', onclick: () => mutate(.3) }),
          el('button', { type: 'button', text: '✶ Wild', title: 'big mutation (shift+m)', onclick: () => mutate(.85) }),
          el('button', { type: 'button', text: '⚭ Breed', title: 'cross with a preset, saved look or earlier variant (b)', onclick: breed }));
        const evo = el('button', { type: 'button', id: id + '-evolve', 'aria-pressed': 'false', text: '▶ Evolve', title: 'auto-mutate on a timer (v)', onclick: () => setEvolve(!evolveTimer) });
        const every = el('input', { type: 'range', min: 2, max: 30, step: 1, value: evolveEvery, 'aria-label': 'Evolve interval in seconds' });
        const everyVal = el('span', { class: 'val', text: evolveEvery + 's' });
        every.addEventListener('input', () => { evolveEvery = +every.value; everyVal.textContent = evolveEvery + 's'; every.style.setProperty('--p', ((evolveEvery - 2) / 28 * 100) + '%'); if (evolveTimer) setEvolve(true); });
        every.style.setProperty('--p', ((evolveEvery - 2) / 28 * 100) + '%');
        this.evoBtn = evo;
        const gRow = el('div', { class: 'groups', role: 'group', 'aria-label': 'What mutation may change' });
        const gs = groups.concat(content ? [['content', o.contentLabel || 'Drawing']] : []);
        this.groupBtns = gs.map(([g, lab]) => { const b = el('button', { type: 'button', text: lab, onclick: () => { enabledGroups.has(g) ? enabledGroups.delete(g) : enabledGroups.add(g); ui.refresh(); } }); gRow.append(b); return [g, b]; });
        E.evolve.append(row,
          el('div', { class: 'evolve-row', style: 'grid-template-columns:1fr 2fr;align-items:center' }, evo,
            el('div', { class: 'param', style: 'margin:0' }, el('div', { class: 'lab' }, el('span', { class: 'name', text: 'Every' }), everyVal), every)),
          el('span', { class: 'seg-label', text: 'Mutation may change' }), gRow);
      }
      if (E.trail) { E.trail.innerHTML = ''; this.trailBox = el('div', { class: 'trail', role: 'group', 'aria-label': 'Variant trail' }); E.trail.append(this.trailBox); }
      if (E.library) {
        E.library.innerHTML = '';
        const name = el('input', { type: 'text', placeholder: 'name this look', 'aria-label': 'Name for the saved look', maxlength: 40 });
        name.addEventListener('keydown', e => { if (e.key === 'Enter') { saveToLibrary(name.value); name.value = ''; } });
        this.libBox = el('div', { class: 'lib' });
        const file = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', 'aria-label': 'Import library file' });
        file.addEventListener('change', async () => {
          const f = file.files[0]; if (!f) return;
          try {
            const data = JSON.parse(await f.text()), items = Array.isArray(data) ? data : data.library;
            if (!Array.isArray(items)) throw 0;
            const list = items.filter(x => x && x.params).concat(library());
            if (writeLib(list)) { ui.drawLib(); status('imported ' + items.length + ' looks_'); }
          } catch { status('not a library file_'); }
          file.value = '';
        });
        E.library.append(
          el('div', { class: 'lib-save' }, name, el('button', { type: 'button', text: 'Save', onclick: () => { saveToLibrary(name.value); name.value = ''; } })),
          this.libBox,
          el('div', { class: 'row-btns' },
            el('button', { type: 'button', text: '⇩ Export', title: 'download the library as JSON', onclick: () => download(`digidelic-${id}-library.json`, JSON.stringify({ tool: id, library: library() })) }),
            el('button', { type: 'button', text: '⇧ Import', onclick: () => file.click() })),
          file);
        this.drawLib();
      }
      this.refresh();
    },
    drawTrail() {
      const box = this.trailBox; if (!box) return;
      box.innerHTML = '';
      if (!trail.length) { box.append(el('span', { class: 'empty', text: 'variants you make appear here' })); return; }
      trail.forEach((s, i) => box.append(el('button', {
        type: 'button', 'aria-label': 'Variant ' + (i + 1), 'aria-current': String(i === cursor), title: 'variant ' + (i + 1),
        style: s.thumb ? `background-image:url(${s.thumb})` : null,
        onclick: () => { cursor = i; restore(trail[i], { push: false }); ui.drawTrail(); status('variant ' + (i + 1) + '_'); },
      })));
      box.scrollLeft = box.scrollWidth;
    },
    drawLib() {
      const box = this.libBox; if (!box) return;
      box.innerHTML = '';
      const list = library();
      if (!list.length) { box.append(el('span', { class: 'empty', text: 'nothing saved yet' })); return; }
      list.forEach((s, i) => box.append(el('div', { class: 'lib-item' },
        el('button', { type: 'button', class: 'thumb', 'aria-label': 'Load ' + s.name, style: s.thumb ? `background-image:url(${s.thumb})` : null, onclick: () => { restore(s, { label: s.name }); status(s.name + ' loaded_'); } }),
        el('span', { class: 'nm', text: s.name }),
        el('button', { type: 'button', class: 'x', 'aria-label': 'Delete ' + s.name, text: '×', onclick: () => { const l = library(); l.splice(i, 1); writeLib(l); ui.drawLib(); } }))));
    },
    refresh() {
      o.onRefresh && o.onRefresh();
      if (this.evoBtn) { this.evoBtn.setAttribute('aria-pressed', String(!!evolveTimer)); this.evoBtn.textContent = evolveTimer ? '■ Evolving' : '▶ Evolve'; }
      (this.groupBtns || []).forEach(([g, b]) => b.setAttribute('aria-pressed', String(enabledGroups.has(g))));
      const E = o.el || {};
      if (E.presets) E.presets.querySelectorAll('button[data-i]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === presetIdx)));
    },
  };
  ui.build();

  return {
    snapshot, restore, mutate, breed, loadPreset, code, applyCode, save, loadLast, download,
    get evolving() { return !!evolveTimer; }, setEvolve, toggleEvolve: () => setEvolve(!evolveTimer),
    push: () => pushTrail(), refresh: () => ui.refresh(), drawTrail: () => ui.drawTrail(),
    reseed(seed) { rnd = mulberry32(seed >>> 0); },
    back() { if (cursor > 0) { cursor--; restore(trail[cursor], { push: false }); ui.drawTrail(); } },
    forward() { if (cursor < trail.length - 1) { cursor++; restore(trail[cursor], { push: false }); ui.drawTrail(); } },
  };
}

/* ═════════════ shell: stage, keys, exports, fps, status ═════════════ */
export function createShell(o) {
  const { stage, canvas, id } = o;
  const statusEl = o.statusEl, fpsEl = o.fpsEl;
  let statusT = 0;
  function status(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg; clearTimeout(statusT);
    statusT = setTimeout(() => { statusEl.textContent = o.idle || 'ready_'; }, 3200);
  }
  const em = new ExportManager(canvas, () => ({}), status);
  em.defaultFilename = ext => `digidelic-${id}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '')}.${ext}`;
  if (o.renderFrame) em.renderFrame = o.renderFrame;

  /* full screen with a focus-mode fallback */
  const exitBtn = stage.querySelector('.exit');
  function full() {
    if (document.fullscreenElement || document.body.classList.contains('focus')) { exit(); return; }
    if (stage.requestFullscreen) stage.requestFullscreen().catch(() => document.body.classList.add('focus'));
    else document.body.classList.add('focus');
    setTimeout(() => o.onResize && o.onResize(), 120);
  }
  function exit() {
    if (document.fullscreenElement) document.exitFullscreen();
    document.body.classList.remove('focus');
    setTimeout(() => o.onResize && o.onResize(), 120);
  }
  if (exitBtn) exitBtn.addEventListener('click', exit);
  document.addEventListener('fullscreenchange', () => o.onResize && o.onResize());

  /* exports */
  /* o.png(scale) may return a canvas rendered crisply at that scale; otherwise the stage canvas is upscaled */
  function savePNG(scale) {
    const c = o.png && o.png(scale);
    if (!c) return em.exportPNG({ scale });
    c.toBlob(b => {
      if (!b) { status('export failed — try a smaller scale_'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = em.defaultFilename('png'); a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); status(`png ${c.width}×${c.height} exported_`);
    }, 'image/png');
  }
  const actions = {
    png2: () => savePNG(2),
    png4: () => savePNG(4),
    svg: () => {
      const svg = o.svg && o.svg(); if (!svg) { status('nothing to export_'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      a.download = em.defaultFilename('svg'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); status('svg exported_');
    },
    gif: () => em.recordGIF({ duration: 4000 }),
    mp4: () => em.recordMP4({ duration: 6000 }),
  };
  if (o.exportsEl) {
    const list = o.exports || ['png2', 'png4', 'gif', 'mp4'];
    const label = { png2: '▣ PNG ×2', png4: '▣ PNG ×4', svg: '◇ SVG', gif: '◍ GIF 4s', mp4: '▣ MP4 6s' };
    const ids = { gif: 'btnGif', mp4: 'btnMp4' };
    o.exportsEl.innerHTML = '';
    const grid = el('div', { class: 'exports' });
    for (const k of list) grid.append(el('button', { type: 'button', id: ids[k], text: (o.exportLabels || {})[k] || label[k], onclick: actions[k] }));
    (o.extraExports || []).forEach(([lab, fn, title]) => grid.append(el('button', { type: 'button', text: lab, title, onclick: fn })));
    o.exportsEl.append(grid);
  }

  /* keys */
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) { if (e.key === 'Escape') t.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); full(); return; }
    if (e.key === 'Escape') { exit(); }
    const fn = o.keys && (o.keys[e.key] || o.keys[e.key.toLowerCase()]);
    if (fn) { e.preventDefault(); fn(e); }
  });

  /* fps */
  let frames = 0, last = performance.now();
  function tick() {
    frames++; const now = performance.now();
    if (now - last > 600) { if (fpsEl) fpsEl.textContent = Math.round(frames * 1000 / (now - last)) + ' fps'; frames = 0; last = now; }
  }

  /* hint bubble */
  const hint = stage.querySelector('.hint');
  let hintT = 0;
  function showHint(text, ms = 2600) { if (!hint) return; hint.textContent = text; hint.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => hint.hidden = true, ms); }

  return { status, em, full, exit, tick, actions, showHint };
}

/* ═════════════ pointer helper ═════════════ */
/** Pointer events on a canvas mapped to its backing-store pixels; handles capture and cancel. */
export function onCanvasPointer(canvas, { down, move, up, hover }) {
  let active = false;
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height, e }; };
  canvas.addEventListener('pointerdown', e => { if (e.button > 0 && e.pointerType === 'mouse' && e.button !== 2) return; active = true; canvas.setPointerCapture(e.pointerId); down && down(pos(e)); e.preventDefault(); });
  canvas.addEventListener('pointermove', e => { if (active) move && move(pos(e)); else hover && hover(pos(e)); });
  const end = e => { if (!active) return; active = false; up && up(pos(e)); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}

/** Wire a tool palette: buttons with data-tool; returns { get, set } */
export function createPalette(container, tools, onSelect) {
  container.classList.add('palette'); container.setAttribute('role', 'group');
  let current = tools[0][0];
  const btns = tools.map(([key, ic, label, title]) => {
    const b = el('button', { type: 'button', title: title || label, 'aria-label': label + (title ? ' — ' + title : '') },
      el('span', { class: 'ic', 'aria-hidden': 'true', text: ic }), label);
    b.addEventListener('click', () => set(key));
    container.append(b); return [key, b];
  });
  function set(key) { current = key; btns.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === key))); onSelect && onSelect(key); }
  set(current);
  return { get: () => current, set };
}
