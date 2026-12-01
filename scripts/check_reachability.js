#!/usr/bin/env node
// Every page that is meant to be read must be reachable from a page people
// start on. `browse.html` — a working 705-session directory, in the sitemap,
// linked from nowhere — is what this catches: a finished feature nobody could
// find. Legacy redirect stubs and noindex utility pages are reachable by
// design (a bookmarked URL, a password link, an app route), so they are not
// reported.
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'verification', 'templates', 'docs']);
const ASSET_EXT = /\.(css|js|mjs|png|jpe?g|svg|webp|gif|ico|mp3|mp4|webm|json|xml|txt|pdf|webmanifest|woff2?)$/i;

// Pages people arrive on: the five locale homepages plus the product hubs.
const ROOTS = ['index.html', 'fr/index.html', 'ru/index.html', 'it/index.html', 'el/index.html', 'es/index.html']
  .filter(p => fs.existsSync(path.join(ROOT_DIR, p)));

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.relative(ROOT_DIR, path.join(dir, entry.name)).split(path.sep).join('/'));
    }
  }
  return out;
}

function resolveTarget(fromPage, href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return null;
  let target = path.posix.normalize(path.posix.join(path.posix.dirname(fromPage), decodeURIComponent(clean)));
  if (target.endsWith('/')) target += 'index.html';
  return target;
}

function outgoing(page, html) {
  const set = new Set();
  const hrefRe = /href\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = hrefRe.exec(html)) !== null) {
    const href = m[1];
    if (/^(https?:|mailto:|tel:|javascript:|data:|#)/i.test(href)) continue;
    if (ASSET_EXT.test(href.split('#')[0])) continue;
    const target = resolveTarget(page, href);
    if (target) set.add(target);
  }
  const refresh = /http-equiv=["']refresh["'][^>]*url=([^"'>\s]+)/i.exec(html);
  if (refresh && !/^(https?:)?\/\//i.test(refresh[1])) {
    const target = resolveTarget(page, refresh[1]);
    if (target) set.add(target);
  }
  return set;
}

function isStub(html) {
  return /http-equiv=["']refresh["']/i.test(html);
}

function isNoindex(html) {
  return /name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);
}

function main() {
  const pages = walk(ROOT_DIR).sort();
  const known = new Set(pages);
  const html = new Map(pages.map(p => [p, fs.readFileSync(path.join(ROOT_DIR, p), 'utf8')]));

  const graph = new Map();
  for (const [page, source] of html) {
    graph.set(page, [...outgoing(page, source)].filter(t => known.has(t)));
  }

  const seen = new Set();
  const queue = [];
  for (const root of ROOTS) {
    if (!seen.has(root)) { seen.add(root); queue.push(root); }
  }
  while (queue.length) {
    const page = queue.pop();
    for (const next of graph.get(page) || []) {
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }

  const orphans = pages
    .filter(p => !seen.has(p))
    .filter(p => !isStub(html.get(p)) && !isNoindex(html.get(p)));

  const stubs = pages.filter(p => !seen.has(p) && isStub(html.get(p))).length;
  const noindex = pages.filter(p => !seen.has(p) && !isStub(html.get(p)) && isNoindex(html.get(p))).length;

  console.log(`${pages.length} pages: ${seen.size} reachable from ${ROOTS.length} entry points, `
    + `${stubs} redirect stub(s), ${noindex} noindex utility page(s) unreachable by design.`);

  if (orphans.length) {
    console.error(`\n${orphans.length} readable page(s) nothing links to:`);
    for (const page of orphans) console.error(`  ${page}`);
    console.error('\nLink them from a hub, or make them a redirect stub/noindex if they are retired.');
    process.exit(1);
  }
  console.log('No orphaned content pages.');
}

main();
