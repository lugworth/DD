/* Spec-card helpers — shared by preview/components-*.html.
   Load after React, ReactDOM and _ds_bundle.js:
     <script src="../vendor/react.production.min.js"></script>
     <script src="../vendor/react-dom.production.min.js"></script>
     <script src="../_ds_bundle.js"></script>
     <script src="_spec.js"></script>
   Then: Spec.mount(App) where App uses Spec.h / Spec.label / Spec.DS. */
(function () {
  var h = window.React ? React.createElement : null;
  var DS = window.DigidelicDesignSystem_da5439 || null;

  // Section label. `component` names the real component(s) shown; `specOnly`
  // marks hand-drawn markup that no shipped component backs yet.
  function label(text, opts) {
    opts = opts || {};
    return h('div', { className: 'spec-label' },
      '// ' + text,
      opts.component ? h('code', null, '<' + opts.component + '>') : null,
      opts.specOnly ? h('span', { className: 'spec-tag', title: 'Hand-drawn pattern — no component in _ds_bundle.js yet' }, 'spec only') : null);
  }

  function strip() { return h('div', { className: 'spec-strip', 'aria-hidden': 'true' }); }

  function mount(App, el) {
    var root = el || document.getElementById('root');
    if (!h || !window.ReactDOM || !DS) {
      root.innerHTML = '<div class="spec-missing">Spec card could not load React or _ds_bundle.js — serve the repo root (npm run dev) and reload.</div>';
      return;
    }
    if (DS.__errors && DS.__errors.length) console.warn('[spec] bundle errors', DS.__errors);
    ReactDOM.createRoot(root).render(h(App));
  }

  window.Spec = { h: h, DS: DS, label: label, strip: strip, mount: mount };
})();
