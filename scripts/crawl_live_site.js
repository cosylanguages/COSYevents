#!/usr/bin/env node
'use strict';
/**
 * Crawls the deployed site and reports pages that do not answer 200.
 *
 * `check_links.js` validates the files on disk, so it cannot see what only
 * breaks in production: a path that differs from the file name in case, a file
 * the Pages build dropped, a redirect stub that stopped resolving. This walks
 * the real site from the homepage and follows internal links.
 *
 *   node scripts/crawl_live_site.js [base-url]
 *
 * GitHub Pages answers 503 when a crawl runs too fast, so requests are paced,
 * retried with backoff, and a page only counts as broken when it still fails.
 * Needs network access, so it is not part of `npm test`.
 */
const BASE = (process.argv[2] || process.env.LIVE_BASE || 'https://cosylanguages.github.io/COSYevents/');
const CONCURRENCY = Number(process.env.CRAWL_CONCURRENCY || 4);
const MAX_PAGES = Number(process.env.CRAWL_MAX_PAGES || 1200);
const ATTEMPTS = 3;
const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);
const SKIP_EXT = /\.(png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|json|ics|xml|txt|pdf|md|woff2?|ttf)$/i;

const origin = new URL(BASE).origin;
const root = new URL(BASE).pathname;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchWithRetry(url) {
  let last = 'no attempt';
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'COSYevents-link-crawl' } });
      if (!RETRY_STATUS.has(res.status)) return res;
      last = res.status;
    } catch (e) {
      last = e.message;
    }
    if (attempt < ATTEMPTS) await sleep(1000 * 2 ** (attempt - 1));
  }
  return { status: last, ok: false, headers: new Map(), text: async () => '' };
}

function links(html, base) {
  const out = [];
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    let url;
    try { url = new URL(m[1], base); } catch { continue; }
    if (url.origin !== origin || !url.pathname.startsWith(root)) continue;
    if (SKIP_EXT.test(url.pathname)) continue;
    url.hash = '';
    out.push(url.href);
  }
  return out;
}

async function main() {
  const seen = new Set();
  const queue = [new URL(BASE).href];
  const broken = [];

  async function worker() {
    while (queue.length && seen.size < MAX_PAGES) {
      const url = queue.shift();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const res = await fetchWithRetry(url);
      if (res.status !== 200) {
        broken.push([url, res.status]);
        continue;
      }
      const type = (res.headers.get('content-type') || '');
      if (!type.includes('text/html')) continue;
      for (const link of links(await res.text(), url)) {
        if (!seen.has(link)) queue.push(link);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const shown = broken.slice(0, 40);
  for (const [url, status] of shown) console.log(`  ${status}  ${url.replace(BASE, '/')}`);
  if (broken.length > shown.length) console.log(`  ... and ${broken.length - shown.length} more`);

  console.log(`Crawled ${seen.size} page(s); ${broken.length} did not answer 200.`);
  if (broken.length) process.exit(1);
}

main();
