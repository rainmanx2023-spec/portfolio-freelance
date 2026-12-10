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
    const uid = 'stepper-' + Math.random().toString(36).slice(2, 8);
    btns.forEach((b, i) => { b.id = uid + '-tab-' + i; b.setAttribute('aria-controls', uid + '-panel-' + i); });
    descs.forEach((p, i) => { p.id = uid + '-panel-' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', uid + '-tab-' + i); p.tabIndex = 0; });
    const live = d.createElement('p'); live.className = 'visually-hidden'; live.setAttribute('role', 'status'); root.appendChild(live);
    let shown = 0;
    let cur = 0;
    let device = 'd';
    const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = mqReduce.matches;
    mqReduce.addEventListener('change', (e) => { reduce = e.matches; });

    const stageEl = img.closest('.step-stage') || img.parentElement;
    let swapToken = 0;
    const render = () => {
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
      const set = device === 'd' ? b.dataset.setD : b.dataset.setM;
      devBtns.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.device === device)));
      if (fullBtn) fullBtn.dataset.target = device === 'd' ? b.dataset.fullD : b.dataset.fullM;
      if (!src || img.getAttribute('src') === src) { img.alt = alt || ''; return; }
      // swap only after the next frame decodes; a failed load keeps the current
      // frame and surfaces the intended alt in a designed frame state
      const my = ++swapToken;
      const pre = new Image();
      if (set) pre.srcset = set;
      pre.src = src;
      if (stageEl) { stageEl.dataset.loading = '1'; stageEl.setAttribute('aria-busy', 'true'); }
      pre.decode().then(() => {
        if (my !== swapToken) return;
        if (stageEl) { stageEl.removeAttribute('data-loading'); stageEl.removeAttribute('data-error'); stageEl.removeAttribute('aria-busy'); }
        const commit = () => { if (set) img.srcset = set; img.src = src; img.alt = alt || ''; img.classList.remove('fading'); shown = cur; };
        if (reduce) { commit(); return; }
        img.classList.add('fading');
        const to = setTimeout(commit, 190);
        img.addEventListener('transitionend', function h() { clearTimeout(to); img.removeEventListener('transitionend', h); commit(); });
      }).catch(() => {
        if (my !== swapToken) return;
        if (stageEl) { stageEl.removeAttribute('data-loading'); stageEl.removeAttribute('aria-busy'); stageEl.dataset.error = '1'; stageEl.dataset.fallback = alt || ''; }
        img.classList.remove('fading');
        // the frame still shows step `shown`; announce the mismatch instead of
        // letting alt text and selection silently disagree
        const shownAlt = isJa() ? (btns[shown].dataset.altDJa || btns[shown].dataset.altD) : isZh() ? btns[shown].dataset.altDZh : btns[shown].dataset.altD;
        live.textContent = (isJa() ? '画像を読み込めませんでした。表示中：' : isZh() ? '圖片載入失敗，目前顯示：' : 'That frame could not be loaded. Still showing: ') + (shownAlt || '') + (isJa() ? '。選択した画面：' : isZh() ? '。你選的畫面：' : '. Selected: ') + (alt || '');
      });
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
    if (fullBtn) {
      if (!fullBtn.id) fullBtn.id = uid + '-full';
      fullBtn.addEventListener('click', () => {
        const target = fullBtn.dataset.target && d.querySelector(fullBtn.dataset.target);
        if (target) { target.dataset.returnFocusId = fullBtn.id; target.click(); }   // opens the shared image viewer from main.js
      });
    }
    d.addEventListener('langchange', render);
    const warm = () => { btns.forEach((b) => { const s = device === 'd' ? b.dataset.imgD : b.dataset.imgM; const st = device === 'd' ? b.dataset.setD : b.dataset.setM; if (s) { const im = new Image(); if (st) im.srcset = st; im.src = s; } }); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { warm(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(root);
    } else { warm(); }
    render();
  });

  function $(s, c) { return c.querySelector(s); }
})();
