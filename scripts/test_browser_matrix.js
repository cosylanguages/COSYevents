#!/usr/bin/env node
'use strict';
/**
 * Cross-browser smoke matrix for the persistent player and localized directory.
 *
 * Start the site first, then run:
 *   python3 -m http.server 8000
 *   node scripts/test_browser_matrix.js
 *
 * Uses Chromium (system binary by default), Firefox and WebKit from Playwright.
 * This is deliberately not part of npm test: CI has no browser binaries, and
 * the suite needs a served copy of the site.
 */
const { chromium, firefox, webkit } = require('playwright');

const BASE = (process.env.AUDIT_BASE || 'http://localhost:8000').replace(/\/+$/, '');
const BROWSERS = {
  chromium: {
    type: chromium,
    launch: {
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
    }
  },
  firefox: { type: firefox, launch: {} },
  webkit: { type: webkit, launch: {} }
};

const requested = (process.argv.find(a => a.startsWith('--browsers=')) || '')
  .split('=').slice(1).join('=').split(',').map(s => s.trim()).filter(Boolean);
const names = requested.length ? requested : Object.keys(BROWSERS);

const failures = [];
function check(ok, message) {
  if (!ok) failures.push(message);
  return ok;
}
function isFavicon(url) { return /\/favicon\.ico(?:\?|$)/.test(url || ''); }

async function waitForShell(page) {
  await page.waitForTimeout(900);
  if (await page.evaluate(() => !!window.COSYPlayerShell)) return true;
  const music = page.locator('.cosy-club-music-btn').first();
  if (await music.count()) {
    await music.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1200);
  }
  return page.evaluate(() => !!window.COSYPlayerShell);
}

async function runPlayer(name, page) {
  await page.goto(BASE + '/fr/speaking-clubs.html', { waitUntil: 'domcontentloaded' });
  const shell = await waitForShell(page);
  check(shell, `${name}: player shell did not start`);
  if (!shell) return;

  if (await page.evaluate(() => COSYPlayerShell.audio.paused)) {
    await page.click('#player-toggle');
    await page.waitForTimeout(900);
  }
  const playing = await page.evaluate(() => ({
    paused: COSYPlayerShell.audio.paused,
    duration: COSYPlayerShell.audio.duration,
    time: COSYPlayerShell.audio.currentTime,
    progress: document.getElementById('player-progress')?.getAttribute('aria-valuenow'),
    label: document.getElementById('player-time')?.textContent
  }));
  check(!playing.paused, `${name}: audio did not start after play`);
  check(isFinite(playing.duration) && playing.duration > 0, `${name}: audio duration missing`);
  check(playing.progress !== null, `${name}: progress control has no aria-valuenow`);
  check(/^\d+:\d\d \/ \d+:\d\d$/.test(playing.label || ''), `${name}: time label is not elapsed / total`);

  await page.evaluate(() => {
    const a = COSYPlayerShell.audio;
    if (isFinite(a.duration)) a.currentTime = a.duration * 0.4;
  });
  await page.waitForTimeout(500);
  const seek = await page.evaluate(() => ({
    time: COSYPlayerShell.audio.currentTime,
    progress: Number(document.getElementById('player-progress')?.getAttribute('aria-valuenow'))
  }));
  check(seek.progress >= 20, `${name}: seek did not move progress (${seek.progress})`);

  const before = await page.evaluate(() => document.getElementById('player-track-label')?.textContent);
  await page.evaluate(() => {
    const a = COSYPlayerShell.audio;
    if (isFinite(a.duration)) a.currentTime = Math.max(0, a.duration - 1.2);
  });
  await page.waitForFunction(
    prev => document.getElementById('player-track-label')?.textContent !== prev,
    before,
    { timeout: 5000 }
  ).catch(() => {});
  const after = await page.evaluate(() => ({
    track: document.getElementById('player-track-label')?.textContent,
    src: COSYPlayerShell.audio.src,
    paused: COSYPlayerShell.audio.paused,
    mediaSession: !!navigator.mediaSession,
    mediaMetadata: !!window.MediaMetadata,
    metadataTitle: navigator.mediaSession?.metadata?.title || ''
  }));
  check(after.track !== before, `${name}: crossfade did not change track`);
  check(!after.paused, `${name}: player paused during crossfade`);
  check(/\/shared\/audio\/music\/background\d+\.mp3$/.test(after.src), `${name}: unexpected audio source ${after.src}`);
  if (after.mediaSession && after.mediaMetadata) {
    check(!!after.metadataTitle, `${name}: Media Session metadata title missing`);
  }

  await page.click('#player-next');
  await page.waitForTimeout(350);
  const next = await page.evaluate(() => document.getElementById('player-track-label')?.textContent);
  check(!!next && next !== after.track, `${name}: next did not change track`);

  await page.click('#player-prev');
  await page.waitForTimeout(350);
  const prev = await page.evaluate(() => document.getElementById('player-track-label')?.textContent);
  check(!!prev, `${name}: previous did not restore a track`);

  await page.click('#player-close');
  await page.waitForTimeout(700);
  check(!(await page.evaluate(() => !!window.COSYPlayerShell)), `${name}: close left the shell mounted`);
}

async function runDirectory(name, page) {
  for (const locale of ['fr', 'it', 'ru', 'el']) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(BASE + '/' + locale + '/browse.html', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1400);
    const initial = await page.evaluate(() => ({
      cards: document.querySelectorAll('.sd-card').length,
      count: document.getElementById('sd-results-count')?.textContent.trim() || '',
      search: document.getElementById('sd-search')?.placeholder || '',
      overflow: document.documentElement.scrollWidth > innerWidth + 1
    }));
    check(initial.cards === 48, `${name}/${locale}: expected 48 initial cards, got ${initial.cards}`);
    check(initial.count.includes('705'), `${name}/${locale}: localized count is ${initial.count}`);
    check(!!initial.search, `${name}/${locale}: localized search placeholder missing`);
    check(!initial.overflow, `${name}/${locale}: localized directory overflows at 390px`);

    await page.selectOption('#sd-family-select', 'cinema-nights');
    await page.waitForTimeout(220);
    const filtered = await page.evaluate(() => ({
      cards: document.querySelectorAll('.sd-card').length,
      count: document.getElementById('sd-results-count')?.textContent.trim() || '',
      more: document.querySelector('.sd-load-more')?.textContent.trim() || ''
    }));
    check(filtered.cards === 48, `${name}/${locale}: expected 48 filtered cards, got ${filtered.cards}`);
    check(filtered.count.includes('85'), `${name}/${locale}: cinema count is ${filtered.count}`);
    check(/37/.test(filtered.more), `${name}/${locale}: load-more label is ${filtered.more}`);

    for (const width of [768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      check(!overflow, `${name}/${locale}: localized directory overflows at ${width}px`);
    }
  }

  await page.goto(BASE + '/browse.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1400);
  const english = await page.evaluate(() => ({
    cards: document.querySelectorAll('.sd-card').length,
    title: document.getElementById('sd-results-count')?.textContent.trim() || '',
    overflow: document.documentElement.scrollWidth > innerWidth + 1
  }));
  check(english.cards === 48, `${name}: English directory initial card count is ${english.cards}`);
  check(/705/.test(english.title), `${name}: English directory count is ${english.title}`);
  check(!english.overflow, `${name}: English directory overflows at 1440px`);
}


async function runCalculatorAndRail(name, page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  const initial = await page.evaluate(() => ({
    open: !!document.querySelector('details.ecalc-details[open]'),
    price: document.getElementById('calc-price-display')?.textContent.trim() || '',
    dots: document.querySelectorAll('.cosy-side-dot').length,
    overflow: document.documentElement.scrollWidth > innerWidth + 1
  }));
  check(initial.open, `${name}: calculator is not open by default`);
  check(initial.price === '€45', `${name}: calculator initial price is ${initial.price}`);
  check(initial.dots >= 3, `${name}: section rail has only ${initial.dots} dots`);
  check(!initial.overflow, `${name}: calculator page overflows at 1440px`);

  await page.selectOption('#calc-plan-select', 'week');
  await page.waitForTimeout(100);
  check((await page.locator('#calc-price-display').textContent()).trim() === '€15',
    `${name}: weekly price did not update`);

  await page.selectOption('#calc-plan-select', 'single');
  await page.waitForTimeout(100);
  check((await page.locator('#calc-price-display').textContent()).trim() === '€0',
    `${name}: first-session price did not update`);

  await page.selectOption('#calc-currency-select', 'USD');
  await page.waitForTimeout(100);
  check((await page.locator('#calc-price-display').textContent()).trim().startsWith('$'),
    `${name}: currency switch did not reach the price`);

  await page.locator('.cosy-side-dot').last().click();
  await page.waitForTimeout(1800);
  const rail = await page.evaluate(() => ({
    y: scrollY,
    active: document.querySelector('.cosy-side-dot.active')?.getAttribute('aria-label') || ''
  }));
  check(rail.y > 100, `${name}: section rail did not scroll`);
  check(/Reviews/i.test(rail.active), `${name}: section rail active label is ${rail.active}`);

  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(250);
  const mobile = await page.evaluate(() => ({
    rail: getComputedStyle(document.querySelector('.cosy-side-dots')).display,
    overflow: document.documentElement.scrollWidth > innerWidth + 1
  }));
  check(mobile.rail === 'none', `${name}: section rail is visible at 390px`);
  check(!mobile.overflow, `${name}: calculator page overflows at 390px`);
}

async function runSmoke(name, page) {
  const paths = ['/', '/login.html', '/account.html', '/today.html', '/fr/index.html'];
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    const state = await page.evaluate(() => ({
      title: document.title,
      main: !!document.querySelector('main'),
      overflow: document.documentElement.scrollWidth > innerWidth + 1
    }));
    check(!!state.title, `${name}: ${path} has no title`);
    check(state.main, `${name}: ${path} has no main landmark`);
    check(!state.overflow, `${name}: ${path} overflows at 390px`);
  }
}

async function runBrowser(name) {
  const spec = BROWSERS[name];
  if (!spec) {
    failures.push(`unknown browser: ${name}`);
    return;
  }
  let browser;
  const pageErrors = [];
  const consoleErrors = [];
  const badResponses = [];
  try {
    browser = await spec.type.launch({ headless: true, ...spec.launch });
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => pageErrors.push(String(err)));
    page.on('console', msg => {
      if (msg.type() !== 'error') return;
      if (isFavicon(msg.location()?.url)) return;
      consoleErrors.push(msg.text());
    });
    page.on('response', res => {
      if (res.status() >= 400 && !isFavicon(res.url())) badResponses.push(`${res.status()} ${res.url()}`);
    });

    await runSmoke(name, page);
    await runCalculatorAndRail(name, page);
    await runPlayer(name, page);
    await runDirectory(name, page);

    check(pageErrors.length === 0, `${name}: page errors: ${pageErrors.slice(0, 3).join(' | ')}`);
    check(consoleErrors.length === 0, `${name}: console errors: ${consoleErrors.slice(0, 3).join(' | ')}`);
    check(badResponses.length === 0, `${name}: HTTP errors: ${badResponses.slice(0, 3).join(' | ')}`);
    console.log(`✅ ${name}: calculator, rail, player, Media Session and localized directory`);
  } catch (err) {
    failures.push(`${name}: ${String(err.message || err).split('\n')[0]}`);
    console.log(`❌ ${name}: ${String(err.message || err).split('\n')[0]}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

(async () => {
  if (!/^https?:\/\//.test(BASE)) {
    console.error('AUDIT_BASE must be an http(s) URL');
    process.exit(2);
  }
  for (const name of names) await runBrowser(name);
  if (failures.length) {
    console.error(`\nBrowser matrix failed (${failures.length}):`);
    failures.forEach(f => console.error(' - ' + f));
    process.exit(1);
  }
  console.log(`\nBrowser matrix passed: ${names.join(', ')}`);
})();
