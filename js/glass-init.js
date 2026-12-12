/* Liquid glass wiring, freelance variant only.
   CSS in css/glass.css already paints the finished frosted surface, so this
   script only upgrades Chromium to SVG refraction on cards and controls that
   float over imagery. Navigation chrome stays frosted: refraction over moving
   text smears letterforms, so the header and thumb pill never start the
   library. Reduced-motion, reduced-transparency and forced-colors
   preferences keep the solid/system CSS fallback. Geometry is untouched:
   backdrop-filter does not lay out. */
(() => {
  'use strict';
  const d = document;
  const mqMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mqTransp = matchMedia('(prefers-reduced-transparency: reduce)');
  const mqForced = matchMedia('(forced-colors: active)');
  const reduced = () => mqMotion.matches || mqTransp.matches || mqForced.matches;

  /* ---------- refraction on cards and controls only ---------- */
  const TARGETS = [
    ['.hero-cta', -80], ['.hero-ctl .ctab', -60],
    ['.freelance-strip-in', -70],
    ['.svc li', -90], ['.rates-copy', -90], ['.contact-card', -90],
    ['.project-cta .body', -90], ['.recruiter-card', -80],
  ];
  let instances = [];
  const start = () => {
    if (typeof window.liquidGlass !== 'function' || reduced() || instances.length) return;
    TARGETS.forEach(([sel, scale]) => {
      d.querySelectorAll(sel).forEach((el) => {
        instances.push(window.liquidGlass(el, {
          scale, chroma: 2, border: 0.07, mapBlur: 12,
          blur: 2, saturate: 1.2, fallbackBlur: 14,
        }));
      });
    });
  };
  const stop = () => {
    instances.forEach((g) => g.destroy());
    instances = [];
  };
  start();
  const onChange = () => { if (reduced()) stop(); else start(); };
  mqMotion.addEventListener('change', onChange);
  mqTransp.addEventListener('change', onChange);
  mqForced.addEventListener('change', onChange);

  /* ---------- scrollspy: current section on desktop nav and thumb nav ---------- */
  const sections = ['work', 'services', 'rates', 'process', 'contact']
    .map((id) => d.getElementById(id)).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    const navFor = { work: 'work', services: 'services', rates: 'services', process: 'process', contact: 'contact' };
    const thumbFor = { work: 'work', services: 'services', rates: 'services', process: 'services', contact: 'contact' };
    const mark = (links, id) => links.forEach((a) => {
      const on = a.getAttribute('href') && a.getAttribute('href').endsWith('#' + id);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const navLinks = [...d.querySelectorAll('.nav a')];
    const thumbLinks = [...d.querySelectorAll('.thumb a')];
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        mark(navLinks, navFor[e.target.id]);
        mark(thumbLinks, thumbFor[e.target.id]);
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- lightbox triggers: name states the action, in the page language ---------- */
  const SUFFIX = { en: ' — view larger image', zh: ' — 查看放大圖片', ja: ' — 拡大画像を見る' };
  const nameTriggers = () => {
    const lang = d.documentElement.lang === 'zh-Hant' ? 'zh' : d.documentElement.lang === 'ja' ? 'ja' : 'en';
    d.querySelectorAll('.screen-shot img, .gallery img, .journey img').forEach((img) => {
      if (img.alt) img.setAttribute('aria-label', img.alt + SUFFIX[lang]);
    });
  };
  nameTriggers();
  d.addEventListener('langchange', nameTriggers);
})();
