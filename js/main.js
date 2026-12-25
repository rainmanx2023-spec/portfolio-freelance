(() => {
  'use strict';
  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  const onReduce = [];   // callbacks that snap running animations when the preference flips to reduce
  mqReduce.addEventListener('change', () => { reduce = mqReduce.matches; if (reduce) onReduce.forEach((f) => f()); });
  const isZh = () => root.lang === 'zh-Hant';
  const isJa = () => root.lang === 'ja';

  /* ---------- CSS custom properties from data attributes (no inline style attributes under CSP) ---------- */
  $$('[data-s]').forEach((el) => {
    el.style.setProperty('--s', el.dataset.s);
    if (el.dataset.d) el.style.setProperty('--d', el.dataset.d);
  });

  /* ---------- Language (EN / 繁中) ---------- */
  const store = new Map();
  const setLang = (l) => {
    const lang = (l === 'zh' || l === 'ja') ? l : 'en';
    root.lang = lang === 'zh' ? 'zh-Hant' : lang;
    $$('[data-zh],[data-ja]').forEach((el) => {
      const isSvg = el instanceof SVGElement;
      if (!store.has(el)) store.set(el, isSvg ? el.textContent : el.innerHTML);
      const next = lang === 'zh' ? (el.dataset.zh || store.get(el)) : lang === 'ja' ? (el.dataset.ja || store.get(el)) : store.get(el);
      if (isSvg) el.textContent = next;
      else el.innerHTML = next;
    });
    $$('[data-zh-label],[data-ja-label]').forEach((el) => {
      if (!el.dataset.enLabel) el.dataset.enLabel = el.getAttribute('aria-label') || '';
      el.setAttribute('aria-label', lang === 'zh' ? (el.dataset.zhLabel || el.dataset.enLabel) : lang === 'ja' ? (el.dataset.jaLabel || el.dataset.enLabel) : el.dataset.enLabel);
    });
    $$('img[data-zh-alt],img[data-ja-alt]').forEach((img) => {
      if (img.dataset.enAlt === undefined) img.dataset.enAlt = img.alt;
      img.alt = lang === 'zh' ? (img.dataset.zhAlt || img.dataset.enAlt) : lang === 'ja' ? (img.dataset.jaAlt || img.dataset.enAlt) : img.dataset.enAlt;
    });
    const te = $('meta[name="title-en"]');
    const tm = $('meta[name="title-' + lang + '"]');
    if (te) d.title = tm ? tm.content : te.content;
    const dm = $('meta[name="description-' + lang + '"]');
    const dd = $('meta[name="description"]');
    if (dd && dm) { if (!dd.dataset.enDesc) dd.dataset.enDesc = dd.content; dd.content = dm.content; }
    else if (dd && dd.dataset.enDesc) dd.content = dd.dataset.enDesc;
    [['meta[property="og:description"]', dm], ['meta[name="twitter:description"]', dm]].forEach(([sel, src]) => {
      const el = $(sel); if (!el) return;
      if (src) { if (!el.dataset.enDesc) el.dataset.enDesc = el.content; el.content = src.content; }
      else if (el.dataset.enDesc) el.content = el.dataset.enDesc;
    });
    const ol = $('meta[property="og:locale"]');
    if (ol) ol.content = lang === 'zh' ? 'zh_TW' : lang === 'ja' ? 'ja_JP' : 'en_US';
    $$('[data-ja-only]').forEach((el) => { el.hidden = lang !== 'ja'; });
    $$('[data-zh],[data-ja]').forEach((el) => {
      if (lang === 'ja' && !el.dataset.ja) el.setAttribute('lang', 'en');
      else el.removeAttribute('lang');
    });
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    if (typeof syncMenuLabel === 'function') syncMenuLabel();
    d.dispatchEvent(new CustomEvent('langchange'));   // fx.js re-splits the display titles
    try { localStorage.setItem('v4lang', lang); } catch (e) {}
  };
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  try {
    if (/[?&]lang=en/.test(location.search)) setLang('en');
    else if (/[?&]lang=ja/.test(location.search) || localStorage.getItem('v4lang') === 'ja') setLang('ja');
    else if (/[?&]lang=zh/.test(location.search) || localStorage.getItem('v4lang') === 'zh') setLang('zh');
  } catch (e) {}

  /* ---------- Mobile Menu: modal. Tab is trapped, the page behind is inert and scroll-locked ---------- */
  let syncMenuLabel = null;
  const mbtn = $('#menu-btn');
  const menu = $('#menu');
  if (mbtn && menu) {
    const hdr = $('#hdr');
    const spare = (el) => (!el.contains(mbtn) ? [el] : el === mbtn ? [] : [...el.children].flatMap(spare));
    const behind = () => $$('.hdr-in > *', hdr || d).flatMap(spare);   // everything in the header except the toggle itself
    let lockY = 0;
    const isOpen = () => mbtn.getAttribute('aria-expanded') === 'true';
    syncMenuLabel = () => mbtn.setAttribute('aria-label', isJa() ? (isOpen() ? 'メニューを閉じる' : 'メニューを開く') : isZh() ? (isOpen() ? '關閉選單' : '開啟選單') : (isOpen() ? 'Close menu' : 'Open menu'));
    const setOpen = (open) => {
      if (open === isOpen()) return;
      d.body.classList.toggle('menu-open', open);
      mbtn.setAttribute('aria-expanded', String(open));
      syncMenuLabel();
      menu.inert = !open;
      const main = $('#main'); if (main) main.inert = open;
      behind().forEach((el) => { el.inert = open; });
      d.dispatchEvent(new CustomEvent('menu-toggle', { detail: { open } }));
      if (open) {
        lockY = scrollY;
        d.body.style.position = 'fixed'; d.body.style.top = (-lockY) + 'px'; d.body.style.width = '100%';
        const first = $('a', menu); if (first) first.focus();
      } else {
        d.body.style.position = ''; d.body.style.top = ''; d.body.style.width = '';
        scrollTo(0, lockY);
        mbtn.focus({ preventScroll: true });
      }
    };
    menu.inert = true;
    syncMenuLabel();
    mbtn.addEventListener('click', () => setOpen(!isOpen()));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    d.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab') return;
      const ring = [...$$('a', menu), mbtn];   // the only focusable things while open
      const i = ring.indexOf(d.activeElement);
      e.preventDefault();
      ring[(i + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus();
    });
    matchMedia('(min-width: 981px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });
  }

  /* ---------- Interactive Light/Dark Wipes (pointer drag + keyboard range slider) ---------- */
  $$('[data-wipe-group]').forEach((group) => {
    const wipe = $('.wipe', group);
    const range = $('input[type="range"]', group);
    if (!wipe || !range) return;
    let p = 0.5, target = 0.5, raf = 0, dragging = false;
    const apply = () => {
      wipe.style.setProperty('--p', p.toFixed(4));
      range.value = String(Math.round(p * 100));
    };
    const tick = () => {
      raf = 0;
      p += (target - p) * 0.22;
      apply();
      if (Math.abs(target - p) > 0.002) raf = requestAnimationFrame(tick);
      else { p = target; apply(); }
    };
    const go = (val, instant) => {
      target = clamp(val, 0.04, 0.96);
      if (instant || reduce) { p = target; apply(); }
      else if (!raf) raf = requestAnimationFrame(tick);
    };
    const ratioFromX = (cx) => {
      const r = wipe.getBoundingClientRect();
      return (cx - r.left) / r.width;
    };
    apply();
    onReduce.push(() => { cancelAnimationFrame(raf); raf = 0; p = target; apply(); });
    range.addEventListener('input', () => go(Number(range.value) / 100, true));
    wipe.addEventListener('pointerdown', (e) => {
      dragging = true;
      wipe.setPointerCapture(e.pointerId);
      go(ratioFromX(e.clientX), true);
    });
    wipe.addEventListener('pointermove', (e) => {
      if (dragging) go(ratioFromX(e.clientX), true);
    });
    const end = () => { dragging = false; };
    wipe.addEventListener('pointerup', end);
    wipe.addEventListener('pointercancel', end);
  });

  /* ---------- Accordion (with inert sync for accessibility tree) ---------- */
  const syncAcc = () => {
    $$('.acc-b').forEach((btn) => {
      const panel = d.getElementById(btn.getAttribute('aria-controls') || '');
      if (panel) panel.inert = btn.getAttribute('aria-expanded') !== 'true';
    });
  };
  syncAcc();
  $$('.acc-b').forEach((b) => {
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') === 'true';
      $$('.acc-b').forEach((o) => o.setAttribute('aria-expanded', 'false'));
      b.setAttribute('aria-expanded', String(!open));
      syncAcc();
    });
  });

})();

/* Lightbox for case screens: click any screen to view it full size */
(function () {
  var shots = Array.prototype.slice.call(document.querySelectorAll('.screen-shot img, .gallery img, .journey img, .detail-shot img, .graphic-figure img'));
  if (!shots.length) return;
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = '<button class="lb-x" aria-label="Close">\u00d7</button>' +
    '<p class="lb-count mono" aria-live="polite"></p>' +
    '<button class="lb-p" aria-label="Previous">\u2039</button>' +
    '<div class="lb-scroll"><img alt=""><p class="lb-cap mono"></p></div>' +
    '<button class="lb-n" aria-label="Next">\u203a</button>';
  document.body.appendChild(lb);
  var img = lb.querySelector('img'), cap = lb.querySelector('.lb-cap'), sc = lb.querySelector('.lb-scroll'), count = lb.querySelector('.lb-count');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var idx = 0;
  function captionFor(el) {
    var f = el.closest('figure');
    var c = f ? f.querySelector('figcaption') : null;
    return c ? c.textContent.trim() : (el.getAttribute('alt') || '');
  }
  function largestSrc(el) {
    var ss = el.getAttribute('srcset');
    if (!ss) return el.currentSrc || el.src;
    var best = null, bestW = -1;
    ss.split(',').forEach(function (part) {
      var bits = part.trim().split(/\s+/);
      var w = parseInt(bits[1], 10) || 0;
      if (w > bestW) { bestW = w; best = bits[0]; }
    });
    return best || el.currentSrc || el.src;
  }
  function show(i) {
    idx = (i + shots.length) % shots.length;
    img.src = largestSrc(shots[idx]);
    img.alt = shots[idx].alt || '';
    cap.textContent = captionFor(shots[idx]);
    count.textContent = pad(idx + 1) + ' / ' + pad(shots.length);
    sc.scrollTop = 0;
  }
  var closeButton = lb.querySelector('.lb-x');
  var previousButton = lb.querySelector('.lb-p');
  if (shots.length < 2) {
    lb.querySelector('.lb-p').hidden = true;
    lb.querySelector('.lb-n').hidden = true;
    count.hidden = true;
  }
  var nextButton = lb.querySelector('.lb-n');
  var controls = [closeButton, previousButton, nextButton];
  var opener = null;
  var background = [];
  var previousOverflow = '';
  function syncDialogLabels() {
    var lang = document.documentElement.lang;
    lb.setAttribute('aria-label', lang === 'ja' ? '作品画像ビューア' : lang === 'zh-Hant' ? '作品圖片檢視器' : 'Work image viewer');
    closeButton.setAttribute('aria-label', lang === 'ja' ? '閉じる' : lang === 'zh-Hant' ? '關閉' : 'Close');
    previousButton.setAttribute('aria-label', lang === 'ja' ? '前の画像' : lang === 'zh-Hant' ? '上一張' : 'Previous image');
    nextButton.setAttribute('aria-label', lang === 'ja' ? '次の画像' : lang === 'zh-Hant' ? '下一張' : 'Next image');
  }
  syncDialogLabels();
  document.addEventListener('langchange', syncDialogLabels);
  function open(i, trigger) {
    if (lb.classList.contains('open')) return;
    opener = trigger;
    show(i);
    lb.classList.add('open');
    closeButton.focus();
    background = Array.from(document.body.children).filter(function (child) {
      return child !== lb && !child.inert;
    });
    background.forEach(function (child) { child.inert = true; });
    previousOverflow = document.body.style.overflow;
    document.documentElement.classList.add('lb-open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.classList.remove('open');
    document.documentElement.classList.remove('lb-open');
    document.body.style.overflow = previousOverflow;
    background.forEach(function (child) { child.inert = false; });
    background = [];
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  }
  shots.forEach(function (s, i) {
    s.setAttribute('tabindex', '0');
    s.setAttribute('role', 'button');
    var nameTrigger = function () { var lang = document.documentElement.lang; var pre = lang === 'ja' ? '拡大表示：' : lang === 'zh-Hant' ? '放大檢視：' : 'View larger: '; s.setAttribute('aria-label', pre + (s.getAttribute('alt') || '')); };
    nameTrigger(); document.addEventListener('langchange', nameTrigger);
    if (!s.alt) s.setAttribute('aria-label', captionFor(s) || (document.documentElement.lang === 'ja' ? '画面を拡大' : document.documentElement.lang === 'zh-Hant' ? '放大畫面' : 'View screen'));
    s.addEventListener('click', function () { open(i, s); });
    s.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      open(i, s);
    });
  });
  closeButton.addEventListener('click', close);
  previousButton.addEventListener('click', function () { show(idx - 1); });
  nextButton.addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === sc) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Tab') {
      var visible = controls.filter(function (b) { return b && !b.hidden; });
      var current = visible.indexOf(document.activeElement);
      var next = current === -1
        ? (e.shiftKey ? visible.length - 1 : 0)
        : (current + (e.shiftKey ? -1 : 1) + visible.length) % visible.length;
      e.preventDefault();
      visible[next].focus();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(idx + (e.key === 'ArrowLeft' ? -1 : 1));
    }

  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 48) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  }, { passive: true });
})();
