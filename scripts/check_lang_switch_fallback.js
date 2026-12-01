#!/usr/bin/env node

/**
 * Language-switcher fallback check.
 *
 * The switcher is rendered by JS into `[data-ce-lang-switcher]`, so with
 * scripting off that element is an empty box. Every page carrying the mount
 * point also carries a `<noscript>` list of the five language homepages, and
 * that list is the only way a no-JS visitor can change language.
 *
 * For each such page this asserts that the fallback:
 *
 *   - exists inside a <noscript>;
 *   - links all five languages (resolved, so ../../ru/ and ru/ both count);
 *   - points at files that exist;
 *   - brings its own styling, or the links inherit page link colour.
 *
 * A visible-but-dead fallback is worse than none: the visitor reads the list,
 * picks a language and lands on a 404.
 *
 *   node scripts/check_lang_switch_fallback.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'verification', 'reports', 'templates']);
const LANGS = ['index.html', 'fr/', 'it/', 'ru/', 'el/'];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function langTarget(lang) {
  return path.join(ROOT, lang, lang.endsWith('/') ? 'index.html' : '');
}

function resolveFrom(pageFile, href) {
  const target = path.resolve(path.dirname(pageFile), href);
  return href.endsWith('/') ? path.join(target, 'index.html') : target;
}

let checked = 0;
const problems = [];

for (const file of walk(ROOT)) {
  const html = fs.readFileSync(file, 'utf-8');
  if (!html.includes('data-ce-lang-switcher')) continue;
  checked++;
  const rel = path.relative(ROOT, file);

  const noscripts = html.match(/<noscript>[\s\S]*?<\/noscript>/gi) || [];
  const nav = noscripts.find(n => n.includes('ce-lang-noscript'));
  if (!nav) {
    problems.push(`${rel}: switcher mounted but no <noscript> fallback`);
    continue;
  }

  const hrefs = [...nav.matchAll(/<a[^>]+href="([^"]+)"/g)].map(m => m[1]);
  const resolved = new Set(hrefs
    .filter(h => !/^https?:|^mailto:|^#/.test(h))
    .map(h => resolveFrom(file, h)));

  for (const lang of LANGS) {
    if (!resolved.has(langTarget(lang))) problems.push(`${rel}: fallback does not link ${lang}`);
  }
  for (const href of hrefs) {
    if (/^https?:|^mailto:|^#/.test(href)) continue;
    if (!fs.existsSync(resolveFrom(file, href))) {
      problems.push(`${rel}: fallback link ${href} does not resolve`);
    }
  }
  if (!/\.ce-lang-noscript\s*\{/.test(nav)) {
    problems.push(`${rel}: fallback has no .ce-lang-noscript styling`);
  }
}

if (problems.length) {
  console.error(`Language-switcher fallback: ${problems.length} problem(s) on ${checked} page(s)`);
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}

console.log(`Language-switcher fallback OK: ${checked} page(s) list all five languages and resolve.`);
