/* v12 motion layer: Lenis smooth scroll on desktop, hairline grid and grain, title reveals, section signatures, tilted real screens. No cursor, no corner readouts.
   Rules: every loop is event-driven and stops when nothing is moving (idle = 0 frames); nothing runs while the tab is hidden;
   reduced-motion, touch and small screens get static states. No WebGL. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = mqReduce.matches;
  const fine = mqFine.matches && !reduce;
  const wide = innerWidth > 1024;
  root.classList.add('fx');   // CSS gates the section entrances on this, so a failed script never hides content
  const isStatic = /[?&]static/.test(location.search) || root.classList.contains('static');
  if (isStatic) root.classList.add('static');
  if (isStatic) $$('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });   // full-page captures need every image
  // if motion gets switched off while the page is open, every loop checks this flag and winds down (no reload, nothing is lost)
  let halted = false, slowClock = null;
  const halt = () => {
    halted = true; if (slowClock) slowClock(); root.classList.add('static'); root.classList.remove('cur', 'cur-on', 'cur-big', 'smooth-on');
    if (lenis) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; lenis.destroy(); lenis = null; }
  };
  mqReduce.addEventListener('change', () => { if (mqReduce.matches) halt(); });
  mqFine.addEventListener('change', () => { if (!mqFine.matches) halt(); });

  /* ---------- ready: fonts in, then the entrance runs ---------- */
  let started = false;
  const start = () => { if (!started) { started = true; requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready'))); } };
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(start);
  setTimeout(start, 1200);

  /* ---------- chrome: grain and hairline grid ---------- */
  const mk = (tag, cls, txt) => { const e = d.createElement(tag); e.className = cls; if (txt) e.textContent = txt; d.body.appendChild(e); e.setAttribute('aria-hidden', 'true'); return e; };
  mk('div', 'grain');
  const grid = mk('div', 'vgrid'); const gin = d.createElement('div'); for (let i = 0; i < 4; i++) gin.appendChild(d.createElement('i')); grid.appendChild(gin);

  /* ---------- smooth scroll: Lenis 1.3.4 (MIT, vendored, read through: no network, eval or storage calls) ---------- */
  let lenis = null, lenisRaf = 0, lenisIdle = 0;
  const lenisTick = (t) => {
    lenis.raf(t);
    if (lenis.isScrolling) lenisIdle = t;
    if (halted || d.hidden || t - lenisIdle > 600) { lenisRaf = 0; return; }
    lenisRaf = requestAnimationFrame(lenisTick);
  };
  const lenisWake = () => { if (lenis && !lenisRaf && !d.hidden) { lenisIdle = performance.now(); lenisRaf = requestAnimationFrame(lenisTick); } };
  if (window.Lenis && fine && wide && !isStatic) {
    lenis = new Lenis({ duration: 0.8, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: true });
    ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll', 'resize', 'hashchange'].forEach((ev) => addEventListener(ev, lenisWake, { passive: true }));
    d.addEventListener('visibilitychange', () => { if (d.hidden) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; } else lenisWake(); });
    addEventListener('pagehide', () => { cancelAnimationFrame(lenisRaf); lenisRaf = 0; lenis.destroy(); lenis = null; });
    d.addEventListener('menu-toggle', (e) => { if (lenis) { if (e.detail && e.detail.open) lenis.stop(); else lenis.start(); } });
    root.classList.add('smooth-on');
    lenisWake();
  }

  /* ---------- title reveal: words rise out of a mask (zh: characters) ---------- */
  const cjk = /[⺀-鿿＀-￯]/;
  const splitTitle = (el) => {
    if (!el) return;
    $$('.wm', el).forEach((w) => w.replaceWith(w.textContent));
    el.normalize();
    let i = 0;
    const wrap = (txt) => {
      const frag = d.createDocumentFragment();
      const parts = cjk.test(txt) ? txt.match(/[^，。、；：！？）」』》〉,.;:!?)]?[，。、；：！？）」』》〉,.;:!?)]*/gu) || [txt] : txt.split(/(\s+)/);   // zh: keep closing punctuation with its character
      // bind a trailing punctuation unit to the character before it, so a full stop never hangs alone on the next line
      if (cjk.test(txt) && parts.length > 1 && /[，。、；：！？）」』》〉,.;:!?)]$/.test(parts[parts.length - 1])) {
        parts[parts.length - 2] += parts.pop();
      }
      parts.forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(' ')); return; }
        const m = d.createElement('span'); m.className = 'wm';
        const w = d.createElement('span'); w.className = 'wi'; w.style.setProperty('--i', i++); w.textContent = p;
        m.appendChild(w); frag.appendChild(m);
      });
      return frag;
    };
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.replaceWith(wrap(n.textContent));
      else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(el);
    const lab = el.cloneNode(true); $$('br', lab).forEach((b) => b.replaceWith(' '));
    el.setAttribute('aria-label', lab.textContent.replace(/\s+/g, ' ').trim());
  };
  const titles = () => [$('.hero-h'), $('h1.c-title'), $('.giant')].forEach(splitTitle);
  titles();
  d.addEventListener('langchange', titles);

  /* ---------- Selected Work: the fixed preview slot follows whichever row is hovered or focused (no floating UI) ---------- */
  const slot = $('#work-slot');
  if (slot && fine && wide) {
    const rows = $$('a.work-row');
    rows.forEach((row, i) => {
      const on = () => { slot.dataset.active = row.dataset.i || String(i); };
      row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); });
      row.addEventListener('focus', on);
    });
  }

  /* ---------- section signatures: each section plays its own entrance once (.seen) ---------- */
  const sigs = $$('[data-sig]');
  if (reduce || isStatic || !('IntersectionObserver' in window)) sigs.forEach((s) => s.classList.add('seen'));
  else {
    const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); so.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
    sigs.forEach((s) => so.observe(s));
  }

  /* ---------- masked reveals on the way down: each block opens once, 600ms ---------- */
  if (!reduce && !isStatic && 'IntersectionObserver' in window) {
    const blocks = $$('.c-stage, .screen-shot, .chap .big, .decs > li, .ledger, .trio');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el); el.classList.add('in');
      setTimeout(() => el.classList.remove('mk', 'in'), 900);   // clip-path off again afterwards, so nothing stays clipped
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    blocks.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.9) return;   // already on screen at load: no mask
      el.style.setProperty('--k', String(Array.from(el.parentElement.children).indexOf(el) % 4));
      el.classList.add('mk'); io.observe(el);
    });
  }

  /* ---------- case pages: a running total for the single-screen numbers ---------- */
  $$('.screen-stack').forEach((st) => {
    const shots = $$('.screen-shot', st);
    shots.forEach((f) => { f.dataset.total = String(shots.length).padStart(2, '0'); });
  });

  /* ---------- duo scroll frames: fade cue releases at scroll end ---------- */
  $$('.m-scroll').forEach((sc) => {
    const fr = sc.closest('.m-frame'); if (!fr) return;
    const sync = () => fr.classList.toggle('at-end', sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4);
    const nameIt = () => { const cap = sc.closest('figure') && sc.closest('figure').querySelector('figcaption'); if (cap) sc.setAttribute('aria-label', cap.textContent.trim()); };
    nameIt(); d.addEventListener('langchange', nameIt);
    sc.addEventListener('scroll', sync, { passive: true }); sync();
  });

  /* ---------- hero: one complete screen at a time, switched by buttons ---------- */
  const stage = $('#hero-stage');
  if (stage) {
    const slides = $$('.hero-screen img', stage);
    const btns = $$('.hero-ctl [data-slide]', stage);
    if (slides.length && btns.length) {
      let cur = 0, timer = 0, touched = false, swapToken = 0;
      const screen = $('.hero-screen', stage);
      const apply = (i) => {
        cur = i;
        slides.forEach((s, j) => { s.classList.toggle('on', j === cur); s.setAttribute('aria-hidden', String(j !== cur)); });
        btns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === cur)));
        if (screen) screen.removeAttribute('data-error');
      };
      const show = (i) => {
        const target = (i + slides.length) % slides.length;
        if (target === cur && slides[cur].classList.contains('on')) return;
        const img = slides[target];
        const my = ++swapToken;
        const ready = img.complete && img.naturalWidth > 0 ? Promise.resolve() : img.decode();
        ready.then(() => { if (my === swapToken) apply(target); }).catch(() => {
          if (my !== swapToken) return;
          // keep the current screen; surface the missing one as a designed frame
          // state and announce it (the ::after text is visual only)
          if (screen) { screen.dataset.error = '1'; screen.dataset.fallback = img.alt || ''; }
          btns[target].setAttribute('aria-disabled', 'true');
          const live = $('#hero-status-live');
          if (live) { const ja = root.lang === 'ja', zh = root.lang === 'zh-Hant'; live.textContent = (ja ? '画像を読み込めませんでした。現在の画面を表示しています。' : zh ? '圖片載入失敗，目前顯示原畫面。' : 'That screen could not be loaded. The current screen stays in view.') + ' ' + (img.alt || ''); }
        });
      };
      const stop = () => { if (timer) { clearInterval(timer); timer = 0; } };
      let userPaused = false;
      const play = () => {
        stop();
        if (touched || reduce || isStatic || halted || userPaused || d.hidden || stage.matches(':focus-within')) return;
        timer = setInterval(() => { if (halted) { stop(); return; } show(cur + 1); }, 6000);
      };
      btns.forEach((b, j) => b.addEventListener('click', () => {
        if (b.getAttribute('aria-disabled') === 'true') { const live = $('#hero-status-live'); if (live) { const ja = root.lang === 'ja', zh = root.lang === 'zh-Hant'; live.textContent = ja ? 'この画面は読み込めませんでした。' : zh ? '這個畫面載入失敗。' : 'That screen could not be loaded.'; } return; }
        touched = true; stop(); show(j);
      }));
      const pauseBtn = $('#hero-pause');
      // label-swap action button (not a toggle): no aria-pressed, so the
      // announced name always matches the action it performs
      const paintPause = () => {
        if (!pauseBtn) return;
        const ja = root.lang === 'ja', zh = root.lang === 'zh-Hant';
        pauseBtn.textContent = userPaused ? (ja ? '動きを再開' : zh ? '恢復動態' : 'Resume motion') : (ja ? '動きを止める' : zh ? '暫停動態' : 'Pause motion');
        pauseBtn.dataset.zh = userPaused ? '恢復動態' : '暫停動態';
        pauseBtn.dataset.ja = userPaused ? '動きを再開' : '動きを止める';
        pauseBtn.classList.toggle('is-paused', userPaused);
      };
      if (pauseBtn) pauseBtn.addEventListener('click', () => { userPaused = !userPaused; paintPause(); d.dispatchEvent(new CustomEvent('heropause', { detail: userPaused })); if (userPaused) stop(); else play(); });
      d.addEventListener('langchange', paintPause);
      stage.addEventListener('pointerenter', stop);
      stage.addEventListener('pointerleave', play);
      stage.addEventListener('focusin', stop);
      d.addEventListener('visibilitychange', () => { if (d.hidden) stop(); else play(); });
      apply(0);   // hide inactive slides for AT from the first frame
      play();
    }
  }
})();

/* ---------- JST clock ---------- */
(() => {
  'use strict';
  const d = document;
  // JST clock in footer
  const clocks = d.querySelectorAll('.jst-clock');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false });
    const paint = () => { if (d.hidden) return; const s = ' · ' + fmt.format(new Date()); clocks.forEach((c) => { c.textContent = s; }); };
    paint();
    setInterval(paint, 30000);
    d.addEventListener('visibilitychange', paint);
  }
})();
