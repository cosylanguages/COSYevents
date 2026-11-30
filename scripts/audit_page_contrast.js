#!/usr/bin/env node
/**
 * Page-level contrast audit.
 *
 * `check-contrast` validates the token pairs in CSS. This walks real rendered
 * pages in both themes and measures the contrast of text against the element's
 * own opaque background, which is how the dark-mode bugs were found: a pale
 * chip whose background darkened while its ink stayed dark, and white text on
 * the light-teal primary.
 *
 * Deliberately not in CI: it needs a browser. Run it by hand after a palette
 * change. By default it walks every top-level page; pass page paths to check
 * a subset.
 *
 * It walks up from each text node to the first opaque background and composites
 * the translucent layers in between, and it folds inherited opacity into the
 * ink. Skipping elements whose own background was transparent is how the film
 * cards stayed at 1.05:1 (cream text, white card) while this audit said the
 * site was clean. Text over a gradient or an image is still skipped: that needs
 * a human or a pixel-level check.
 *
 *   node scripts/audit_page_contrast.js [page.html ...]
 *
 * Needs a Chromium. Playwright's bundled one is used when installed, otherwise
 * point CHROMIUM_PATH at a system binary.
 */

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:8000';

const DEFAULT_PAGES = fs
  .readdirSync(path.join(__dirname, '..'))
  .filter(f => f.endsWith('.html'))
  .sort();

const auditFn = () => {
  const parse = c => {
    const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  };
  const lum = ({ r, g, b }) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const over = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });

  // The effective background behind `el`: composite every translucent layer up
  // to the first opaque one. null means it cannot be measured (a gradient or an
  // image sits in between).
  const backdrop = el => {
    let acc = null;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.backgroundImage && st.backgroundImage !== 'none') return null;
      const layer = parse(st.backgroundColor);
      if (!layer || layer.a === 0) continue;
      acc = acc ? over(acc, layer) : layer;
      if (layer.a >= 0.999) return acc;
    }
    const root = getComputedStyle(document.documentElement);
    const base = parse(root.backgroundColor);
    if (!acc) return base && base.a >= 0.999 ? base : { r: 255, g: 255, b: 255, a: 1 };
    return base ? over(acc, base) : over(acc, { r: 255, g: 255, b: 255, a: 1 });
  };

  const inheritedOpacity = el => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
    return o;
  };

  const out = [];
  document.querySelectorAll('a,button,[role="button"],span,strong,em,li,td,th,p,h1,h2,h3,h4,label,div').forEach(el => {
    const text = (el.textContent || '').trim();
    if (!text || text.length > 60) return;
    // Punctuation-only crumbs ("/", "·") are separators, not content.
    if (!/[\p{L}\p{N}]/u.test(text)) return;
    if (el.children.length) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    // Inactive controls are exempt from 1.4.3: they fade the label on purpose.
    if (el.closest('[disabled]') || el.closest('[aria-disabled="true"]')) return;
    // .cosy-icon paints its glyph with background-color over a mask, so its
    // colour always equals its fill by design.
    if ((cs.maskImage && cs.maskImage !== 'none') || (cs.webkitMaskImage && cs.webkitMaskImage !== 'none')) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const bg = backdrop(el);
    if (!bg) return;
    const fgRaw = parse(cs.color);
    if (!fgRaw) return;
    const alpha = fgRaw.a * inheritedOpacity(el);
    const fg = over(Object.assign({}, fgRaw, { a: alpha }), bg);

    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const r = ratio(fg, bg);
    if (r < need) {
      out.push({
        text: text.slice(0, 32),
        ratio: +r.toFixed(2),
        need,
        fg: cs.color,
        bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
        cls: (el.className || '').toString().slice(0, 40),
        tag: el.tagName,
        // Nearest painted ancestor: the surface the ink actually sits on, so a
        // fix can be scoped to that container instead of guessed.
        sur: (() => {
          for (let n = el.parentElement; n && n.nodeType === 1; n = n.parentElement) {
            const st = getComputedStyle(n);
            const c = parse(st.backgroundColor);
            if (c && c.a > 0.5) return (n.className || n.tagName).toString().slice(0, 40);
          }
          return 'body';
        })(),
      });
    }
  });
  return out;
};

(async () => {
  const pages = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_PAGES;
  const launchOpts = { args: ['--no-sandbox'] };
  if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;

  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  let total = 0;

  for (const theme of ['light', 'dark']) {
    for (const p of pages) {
      try {
        await page.goto(`${BASE}/${p}`, { waitUntil: 'load', timeout: 30000 });
      } catch (e) {
        console.log(`SKIP ${theme} ${p} (${e.message.split('\n')[0]})`);
        continue;
      }
      await page.evaluate(t => {
        document.documentElement.setAttribute('data-theme', t);
        document.body.classList.toggle('theme-dark', t === 'dark');
        // Measuring mid-transition reports blended colours that never settle.
        const s = document.createElement('style');
        s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
        document.head.appendChild(s);
      }, theme);
      await page.waitForTimeout(250);

      const seen = new Set();
      const bad = (await page.evaluate(auditFn)).filter(b => {
        const k = `${b.cls}|${b.text}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (bad.length) {
        console.log(`\n${theme.toUpperCase()} ${p} — ${bad.length} low-contrast`);
        bad.slice(0, 8).forEach(b =>
          console.log(`   ${b.ratio}:1 (need ${b.need}) ${b.tag}.${b.cls} "${b.text}" fg=${b.fg} bg=${b.bg} in=${b.sur}`));
        total += bad.length;
      }
    }
  }

  await browser.close();
  console.log(`\n${total === 0 ? 'No low-contrast text found.' : `TOTAL flagged: ${total}`}`);
  process.exit(total === 0 ? 0 : 1);
})();
