#!/usr/bin/env node
/**
 * Horizontal-overflow audit.
 *
 * A page that scrolls sideways on a phone is the most common mobile bug and the
 * hardest to see in code: one fixed width, one long word, or one grid track that
 * refuses to shrink. This walks rendered pages at phone and tablet widths and
 * reports the pages that scroll horizontally, naming the elements that stick out.
 *
 * Deliberately not in CI: it needs a browser. Pass a served copy with AUDIT_BASE
 * and a system Chromium with CHROMIUM_PATH, or let Playwright use its own.
 *
 *   node scripts/audit_overflow.js                 # every top-level page
 *   node scripts/audit_overflow.js fr/index.html   # specific pages
 *
 * Fixed-position elements are ignored: the floating toolkit button and the music
 * toggle sit at the right edge on purpose.
 */

const fs = require('fs');
const path = require('path');
const { launchChromium } = require('./lib/launch_chromium');

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:8000';
const WIDTHS = [360, 390, 768];

const DEFAULT_PAGES = fs
  .readdirSync(path.join(__dirname, '..'))
  .filter((f) => f.endsWith('.html'))
  .sort();

const measure = () => {
  const docW = document.documentElement.clientWidth;
  const scrollW = document.documentElement.scrollWidth;
  const offenders = [];
  if (scrollW > docW + 1) {
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (rect.right <= docW + 1 && rect.left >= -1) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
      offenders.push(`${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} [${Math.round(rect.left)}..${Math.round(rect.right)}]`);
    }
  }
  return { docW, scrollW, offenders: [...new Set(offenders)].slice(0, 6) };
};

async function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const pages = args.length ? args : DEFAULT_PAGES;
  const browser = await launchChromium();
  const failures = [];

  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    for (const rel of pages) {
      try {
        await page.goto(`${BASE}/${rel}`, { waitUntil: 'load', timeout: 20000 });
        await page.waitForTimeout(400);
        const result = await page.evaluate(measure);
        if (result.scrollW > result.docW + 1) {
          failures.push({ width, rel, result });
          console.error(`❌ ${width}px ${rel}: scrolls to ${result.scrollW}px in a ${result.docW}px viewport`);
          for (const o of result.offenders) console.error(`     ${o}`);
        }
      } catch (error) {
        console.error(`⚠️  ${width}px ${rel}: could not load (${error.message.split('\n')[0]})`);
      }
    }
    await context.close();
  }

  await browser.close();
  const checked = pages.length * WIDTHS.length;
  if (failures.length) {
    console.error(`\n${failures.length} of ${checked} page/width combinations overflow horizontally.`);
    process.exit(1);
  }
  console.log(`✅ no horizontal overflow in ${checked} page/width combinations.`);
}

if (require.main === module) main();
