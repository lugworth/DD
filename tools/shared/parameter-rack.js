/**
 * parameter-rack.js — shared parameter rack for digidelic tools
 * Provides: sliders, segments, seed display, URL sync, presets, history, keyboard shortcuts
 * Usage: Import createParameterRack from shared/parameter-rack.js
 */
export function createParameterRack(config) {
  const {
    state,
    sliders = [],
    segments = [],
    seedDisplayIds = {},
    btnRandomId,
    btnPlayId,
    btnExportId,
    btnExportSVGId,
    btnRecordId,
    btnGifId,
    btnMp4Id,
    btnShareId,
    seedReadoutId,
    cornerSeedId,
    formatSegId,
    paletteSegId,
    terminalSegId,
    syncSliderCb,
    reseedCb,
    exportPNGCb,
    exportSVGCb,
    recordClipCb,
    recordGIFCb,
    recordMP4Cb,
    copyPermalinkCb,
    shareArtCb,
    newSeedCb,
    togglePlayCb,
    applyStateCb,
    encodeStateCb,
    decodeStateCb,
    flashStatusCb,
    pushHistoryCb,
    undoCb,
    redoCb,
  } = config;

  // Sync slider value to CSS var and value display
  function syncSlider(el) {
    const min = parseFloat(el.min), max = parseFloat(el.max), v = parseFloat(el.value);
    el.style.setProperty('--p', ((v - min) / (max - min) * 100) + '%');
    const out = document.querySelector('.val[data-val="' + el.id + '"]');
    if (out && syncSliderCb) syncSliderCb(el, out, v);
  }

  // Wire segment (radio-group) buttons
  function wireSeg(segId, attr, onPick) {
    const seg = document.getElementById(segId);
    if (!seg) return;
    seg.addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn) return;
      seg.querySelectorAll('button').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      onPick(btn.dataset[attr]);
      pushHistoryCb();
    });
  }

  // Update seed display in corner and readout
  function updateSeedDisplay() {
    const hex = '0x' + state.seed.toString(16).padStart(8, '0').toUpperCase();
    if (seedDisplayIds.hex) document.getElementById(seedDisplayIds.hex).textContent = hex;
    if (cornerSeedId) document.getElementById(cornerSeedId).textContent = 'seed ' + hex.toLowerCase();
  }

  // Initialize all sliders
  sliders.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => { syncSlider(el); if (el.id === 'grid' && reseedCb) reseedCb(); });
    el.addEventListener('change', pushHistoryCb);
    syncSlider(el);
  });

  // Initialize segments
  if (formatSegId) wireSeg(formatSegId, 'fmt', v => { state.format = v; if (reseedCb) reseedCb(); });
  if (paletteSegId) wireSeg(paletteSegId, 'pal', v => { state.palette = v; });
  if (terminalSegId) wireSeg(terminalSegId, 'term', v => { state.terminalMode = v; });

  // Buttons — a missing element or callback is skipped rather than throwing,
  // so one absent control can't take the whole rack (and the tool) down.
  function on(id, cb) {
    const el = id && document.getElementById(id);
    if (el && typeof cb === 'function') el.addEventListener('click', cb);
    return el;
  }
  on(btnRandomId, newSeedCb);
  on(btnPlayId, togglePlayCb);
  on(btnExportId, exportPNGCb);
  on(btnRecordId, recordClipCb);
  on(btnGifId, recordGIFCb);
  on(btnMp4Id, recordMP4Cb);
  on(btnExportSVGId, exportSVGCb);
  on(seedReadoutId, copyPermalinkCb);
  if (navigator.share) {
    const share = on(btnShareId, shareArtCb);
    if (share) share.hidden = false;
  }

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.metaKey || e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); e.shiftKey ? redoCb() : undoCb(); }
      if (k === 'y') { e.preventDefault(); redoCb(); }
      return;
    }
    if (e.altKey) return;   // leave Alt combos (Alt+N nav) to their owners
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); newSeedCb(); }
    if (e.key === 'e') exportPNGCb();
    if (e.key === 'p' && btnPlayId) document.getElementById(btnPlayId)?.click();
  });

  // URL sync
  function fitCanvas() { window.history.replaceState(null, '', '#' + encodeStateCb()); }

  // Boot from URL hash
  const fromLink = location.hash ? decodeStateCb(location.hash.slice(1)) : null;
  if (fromLink) applyStateCb(fromLink);
  updateSeedDisplay();
  pushHistoryCb();

  return { syncSlider, wireSeg, updateSeedDisplay, fitCanvas };
}