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
  // halt is a latch: once tripped, this IIFE's motion stays off until reload (same end-states as load-time reduced motion).
  // Loops register their wind-down in onHalt so a flip mirrors the load-time RM disposition exactly.
  let halted = false, slowClock = null;
  const onHalt = [];
  const halt = () => {
    if (halted) return;
    halted = true; if (slowClock) slowClock(); root.classList.add('static'); root.classList.remove('cur', 'cur-on', 'cur-big', 'smooth-on');
    if (lenis) { cancelAnimationFrame(lenisRaf); lenisRaf = 0; lenis.destroy(); lenis = null; }
    onHalt.forEach((f) => f());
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
    if (!lenis) { lenisRaf = 0; return; }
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
    addEventListener('pagehide', () => { cancelAnimationFrame(lenisRaf); lenisRaf = 0; if (lenis) { lenis.destroy(); lenis = null; } });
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
      const on = () => { if (halted) return; slot.dataset.active = row.dataset.i || String(i); };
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
    onHalt.push(() => { so.disconnect(); sigs.forEach((s) => s.classList.add('seen')); });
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
    onHalt.push(() => { io.disconnect(); blocks.forEach((el) => el.classList.remove('mk', 'in')); });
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
      let cur = 0, timer = 0, touched = false;
      const show = (i) => {
        cur = (i + slides.length) % slides.length;
        slides.forEach((s, j) => { s.classList.toggle('on', j === cur); s.setAttribute('aria-hidden', String(j !== cur)); });
        btns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === cur)));
      };
      const stop = () => { if (timer) { clearInterval(timer); timer = 0; } };
      onHalt.push(stop);
      let userPaused = false;
      const play = () => {
        stop();
        if (touched || reduce || isStatic || halted || userPaused || d.hidden || stage.matches(':focus-within')) return;
        timer = setInterval(() => { if (halted) { stop(); return; } show(cur + 1); }, 6000);
      };
      btns.forEach((b, j) => b.addEventListener('click', () => { touched = true; stop(); show(j); }));
      const pauseBtn = $('#hero-pause');
      if (pauseBtn) pauseBtn.addEventListener('click', () => { userPaused = !userPaused; pauseBtn.setAttribute('aria-pressed', String(userPaused)); d.dispatchEvent(new CustomEvent('heropause', { detail: userPaused })); if (userPaused) stop(); else play(); });
      stage.addEventListener('pointerenter', stop);
      stage.addEventListener('pointerleave', play);
      stage.addEventListener('focusin', stop);
      d.addEventListener('visibilitychange', () => { if (d.hidden) stop(); else play(); });
      show(0);
      play();
    }
  }
})();

/* ---------- P1 signature: hero drift on scroll + JST clock ---------- */
(() => {
  'use strict';
  const d = document;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const isStatic = d.documentElement.classList.contains('static');
  // hero drift: transform-only, stops when scroll stops, off for reduced-motion/touch/narrow.
  // The preference is live: flipping reduced-motion on mid-session stops the loop and clears the
  // inline transform; flipping it back resumes from the current scroll position (the drift is a
  // pure function of scrollY, so resuming needs no state). ?static capture mode never drifts.
  const stage = d.querySelector('#hero-stage .hero-screen, #hero-stage');
  if (stage && !isStatic) {
    let raf = 0, lastY = -1;
    const off = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } lastY = -1; stage.style.transform = ''; };
    const tick = () => {
      raf = 0;
      if (d.hidden) return;
      if (mqReduce.matches || !mqFine.matches || innerWidth <= 1024) { off(); return; }
      const y = scrollY;
      if (y === lastY) return;
      lastY = y;
      const p = Math.min(1, Math.max(0, y / 600));
      stage.style.transform = 'translateY(' + (-12 * p).toFixed(2) + 'px)';
      raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (mqReduce.matches || !mqFine.matches || innerWidth <= 1024) return; if (!raf && !d.hidden) raf = requestAnimationFrame(tick); };
    const apply = () => { if (mqReduce.matches || !mqFine.matches || innerWidth <= 1024) off(); else wake(); };
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', apply, { passive: true });
    d.addEventListener('visibilitychange', () => { if (!d.hidden) apply(); });
    mqReduce.addEventListener('change', apply);
    mqFine.addEventListener('change', apply);
    apply();
  }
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
