/* ============================================================
   site.js — <dd-site-header> and <dd-site-footer>, the site chrome
   shared by the hubs and doc pages. Styles: site.css.

   <dd-site-header section="tools|components|system">
     anything inside (an <h1>, a <p class="sub">) becomes the title
     block; leave it empty and the section name is shown instead.
   </dd-site-header>

   <dd-site-footer>
     optional <span class="cell">…</span> cells of your own
   </dd-site-footer>
   ============================================================ */
(function () {
  'use strict';
  const VERSION = 'v2.6';
  const SECTIONS = [
    { id: 'tools', label: 'Tools', href: '/tools/' },
    { id: 'components', label: 'Components', href: '/components/' },
    { id: 'system', label: 'System', href: '/system/' },
  ];
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

  class SiteHeader extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      this._built = true;
      const section = this.getAttribute('section') || '';
      const own = [...this.childNodes];

      const head = el('div', 'dd-site-head');
      head.append(el('div', 'dd-site-chk'), el('div', 'dd-site-hair'));
      head.firstChild.setAttribute('aria-hidden', 'true');
      head.children[1].setAttribute('aria-hidden', 'true');

      const bar = el('div', 'dd-site-bar');
      bar.append(el('a', 'dd-site-brand', 'digi<em>delic</em>'));
      bar.lastChild.href = '/tools/';
      bar.lastChild.setAttribute('aria-label', 'digidelic — home');

      const title = el('div', 'dd-site-title');
      if (own.some(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()))) title.append(...own);
      else {
        const cur = SECTIONS.find(s => s.id === section);
        title.append(el('p', 'dd-site-h', cur ? cur.label : 'digidelic'));
      }
      bar.append(title);

      const nav = el('nav', 'dd-site-nav');
      nav.setAttribute('aria-label', 'Site sections');
      for (const s of SECTIONS) {
        const a = el('a', null, s.label);
        a.href = s.href;
        if (s.id === section) a.setAttribute('aria-current', 'page');
        nav.append(a);
      }
      bar.append(nav);
      bar.append(el('div', 'dd-site-coords', `<span>A1.2</span><span>${VERSION}</span><span class="live">live</span>`));
      head.append(bar);
      this.replaceChildren(head);
    }
  }

  class SiteFooter extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      this._built = true;
      const own = [...this.children];
      const foot = el('div', 'dd-site-foot');
      foot.append(el('span', 'cell', `sys <b>digidelic ${VERSION}</b>`));
      foot.append(...own);
      foot.append(el('span', 'cell', '<a href="/README.md">readme</a> · <a href="/tokens.css">tokens.css</a> · <a href="/tokens.json">tokens.json</a> · <a href="/llms.txt">llms.txt</a>'));
      foot.append(el('span', 'cell fill', 'lugworth.design · zero radius · pure black_'));
      foot.setAttribute('role', 'contentinfo');
      this.replaceChildren(foot);
    }
  }

  if (!customElements.get('dd-site-header')) customElements.define('dd-site-header', SiteHeader);
  if (!customElements.get('dd-site-footer')) customElements.define('dd-site-footer', SiteFooter);
})();
