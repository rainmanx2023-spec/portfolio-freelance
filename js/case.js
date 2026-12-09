/* Case-study interactions for the 2026 update: accessible tab groups (system levels,
   DaEX analysis modes, full/detail and light/dark toggles) and the Vantage
   account-opening stepper. Click and keyboard only: no autoplay, no hover swaps. */
(() => {
  'use strict';
  const d = document;
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const isZh = () => d.documentElement.lang === 'zh-Hant';
  const isJa = () => d.documentElement.lang === 'ja';

  /* ---------- generic tab groups ---------- */
  $$('[data-tabs]').forEach((group) => {
    const tabs = $$('[role="tab"]', group);
    if (!tabs.length) return;
    const panels = tabs.map((t) => d.getElementById(t.getAttribute('aria-controls') || ''));
    const select = (tab, focus) => {
      tabs.forEach((t, i) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = panels[i];
        if (p) {
          p.hidden = !on;
          if (on) { p.classList.remove('cpanel-in'); void p.offsetWidth; p.classList.add('cpanel-in'); }
        }
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });

  /* ---------- account-opening stepper ---------- */
  $$('[data-stepper]').forEach((root) => {
    const btns = $$('.step-btn', root);
    const devBtns = $$('[data-device]', root);
    const img = $('.step-img', root);
    const descs = $$('.step-desc', root);
    const fullBtn = $('.step-full', root);
    if (!btns.length || !img) return;
    let cur = 0;
    let device = 'd';
    const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = mqReduce.matches;
    let pendingSwap = null;   // finishes an in-flight fade instantly when the preference flips to reduce
    let swapGen = 0;          // generation guard: a superseded swap must never write after a newer render
    mqReduce.addEventListener('change', (e) => { reduce = e.matches; if (reduce && pendingSwap) pendingSwap(); });

    const render = () => {
      swapGen++;
      const gen = swapGen;
      if (pendingSwap) { const p = pendingSwap; pendingSwap = null; p.cancel && p.cancel(); }
      const b = btns[cur];
      btns.forEach((t, i) => {
        t.setAttribute('aria-selected', String(i === cur));
        t.tabIndex = i === cur ? 0 : -1;
      });
      descs.forEach((p, i) => { p.hidden = i !== cur; });
      const src = device === 'd' ? b.dataset.imgD : b.dataset.imgM;
      const alt = isJa() ? (device === 'd' ? (b.dataset.altDJa || b.dataset.altD) : (b.dataset.altMJa || b.dataset.altM))
                         : isZh() ? (device === 'd' ? b.dataset.altDZh : b.dataset.altMZh)
                         : (device === 'd' ? b.dataset.altD : b.dataset.altM);
      if (img.getAttribute('src') !== src) {
        if (reduce) { img.src = src; }
        else {
          img.classList.add('fading');
          const swap = () => {
            clearTimeout(to); img.removeEventListener('transitionend', h);
            if (pendingSwap === swap) pendingSwap = null;
            if (gen !== swapGen) return;
            img.src = src; img.classList.remove('fading');
          };
          swap.cancel = () => { clearTimeout(to); img.removeEventListener('transitionend', h); };
          const to = setTimeout(swap, 160);
          const h = () => swap();
          pendingSwap = swap;
          img.addEventListener('transitionend', h);
        }
      }
      img.alt = alt || '';
      const set = device === 'd' ? b.dataset.setD : b.dataset.setM;
      if (set) img.srcset = set;
      devBtns.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.device === device)));
      if (fullBtn) fullBtn.dataset.target = device === 'd' ? b.dataset.fullD : b.dataset.fullM;
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => { cur = i; render(); });
      b.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % btns.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + btns.length) % btns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = btns.length - 1;
        if (j !== null) { e.preventDefault(); cur = j; render(); btns[j].focus(); }
      });
      // preload only the current device image, and only once the stepper nears the viewport
      b.dataset.preload = '1';
    });
    devBtns.forEach((t) => t.addEventListener('click', () => { device = t.dataset.device; render(); }));
    if (fullBtn) fullBtn.addEventListener('click', () => {
      const target = fullBtn.dataset.target && d.querySelector(fullBtn.dataset.target);
      if (target) target.click();   // opens the shared image viewer from main.js
    });
    d.addEventListener('langchange', render);
    const warm = () => { btns.forEach((b) => { const s = device === 'd' ? b.dataset.imgD : b.dataset.imgM; if (s) { const im = new Image(); im.src = s; } }); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { warm(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(root);
    } else { warm(); }
    render();
  });

  function $(s, c) { return c.querySelector(s); }
})();
