#!/usr/bin/env node
'use strict';
/**
 * How much of the funnel exists in each language, and where a localized page
 * silently sends its reader into English.
 *
 * The switcher only knows the manifest (shared/i18n/localized-pages.json), so a
 * locale with one page still advertises itself in the language menu. That is fine
 * for the menu, but a localized hub whose club cards point at ../club.html drops
 * the reader out of their language with no warning. Coverage is measured against
 * the English funnel — every root page a visitor can reach that is not a session
 * deck, a redirect stub or noindex — because that is the journey, not the 882
 * pages the repository happens to contain.
 *
 *   node scripts/report_locale_coverage.js
 *   node scripts/report_locale_coverage.js --json   # reports/locale-coverage.json
 */
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');

const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'shared', 'i18n', 'localized-pages.json');
const LOCALES = { fr: 'Français', it: 'Italiano', ru: 'Русский', el: 'Ελληνικά' };
const NOT_ENGLISH = new Set(['node_modules', '.git', 'tests', 'test-results', 'playwright-report',
  'templates', 'docs', 'admin', 'supabase', 'scripts', 'reports', 'shared', 'sessions',
  ...Object.keys(LOCALES)]);

function* htmlFiles(dir, base = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!NOT_ENGLISH.has(entry.name)) yield* htmlFiles(path.join(dir, entry.name), `${base}${entry.name}/`);
    } else if (entry.name.endsWith('.html')) {
      yield `${base}${entry.name}`;
    }
  }
}

/** The English funnel: reachable pages, no redirect stubs, nothing noindex. */
function englishFunnel() {
  const pages = [];
  for (const rel of htmlFiles(ROOT)) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (/http-equiv=["']refresh["']/i.test(html)) continue;
    if (/name=["']robots["'][^>]*noindex/i.test(html)) continue;
    pages.push(rel);
  }
  return pages.sort();
}

function links(html) {
  const found = [];
  (function walk(node) {
    if (node.tagName === 'a' && node.attrs) {
      const href = node.attrs.find((a) => a.name === 'href');
      if (href) found.push(href.value);
    }
    (node.childNodes || []).forEach(walk);
  })(parse5.parse(html));
  return found;
}

/**
 * Links from a localized page to a root page that has no translated counterpart.
 * `counterpart` answers for the English path, since that is what the href names.
 */
function escapesFrom(page, counterpart) {
  const code = page.split('/')[0];
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const out = new Set();
  for (const href of links(html)) {
    if (/^(?:https?:|mailto:|tel:|#|javascript:)/i.test(href)) continue;
    const clean = href.split('#')[0].split('?')[0];
    if (!clean.endsWith('.html') && !clean.endsWith('/')) continue;
    let target = path.posix.normalize(path.posix.join(path.posix.dirname(page), clean));
    if (target.startsWith('..') || target.startsWith(code + '/')) continue;
    if (target.endsWith('/')) target += 'index.html';
    if (counterpart(target)) continue;
    out.add(target);
  }
  return [...out];
}

/** Aliases pair pages whose filenames differ between languages. */
function aliasMap() {
  const file = path.join(ROOT, 'shared', 'i18n', 'aliases.json');
  const groups = JSON.parse(fs.readFileSync(file, 'utf8')).groups || [];
  const out = new Map();
  for (const group of groups) {
    for (const [code, page] of Object.entries(group)) {
      if (!out.has(code)) out.set(code, new Map());
      for (const [otherCode, otherPage] of Object.entries(group)) {
        if (otherCode !== code) out.get(code).set(page, otherPage);
      }
    }
  }
  return out;
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const manifestPages = manifest.pages || [];
  const aliases = aliasMap();
  const english = englishFunnel();

  const report = { englishFunnelPages: english.length, locales: {} };
  for (const [code, name] of Object.entries(LOCALES)) {
    const translated = new Set(manifestPages.filter((p) => p.startsWith(code + '/')));
    const alias = aliases.get('en' + code) || new Map();
    const counterpart = (page) => translated.has(code + '/' + page) || translated.has(alias.get(page));
    const missing = english.filter((page) => !counterpart(page));
    const localized = [...translated].filter((p) => fs.existsSync(path.join(ROOT, p)));

    const escapes = new Map();
    for (const page of localized) {
      for (const target of escapesFrom(page, counterpart)) {
        escapes.set(target, (escapes.get(target) || 0) + 1);
      }
    }

    report.locales[code] = {
      name,
      funnelCoverage: `${english.length - missing.length}/${english.length}`,
      localizedPages: localized.length,
      missingFunnelPages: missing,
      escapingLinks: [...escapes.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([target, count]) => ({ target, count })),
    };
  }

  if (process.argv.includes('--json')) {
    const out = path.join(ROOT, 'reports', 'locale-coverage.json');
    fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
    console.log(`wrote ${path.relative(ROOT, out)}`);
    return;
  }

  console.log(`Locale coverage against the ${english.length}-page English funnel\n`);
  for (const [code, row] of Object.entries(report.locales)) {
    console.log(`  ${code}  ${row.name.padEnd(9)} funnel ${row.funnelCoverage.padEnd(6)}` +
      ` ${row.localizedPages} localized pages, ${row.escapingLinks.length} English-only targets linked`);
    console.log(`      missing: ${row.missingFunnelPages.join(', ') || '—'}`);
  }
  console.log('\nItalian and Greek are one hub page each: a reader who picks them gets a');
  console.log('translated homepage and then English club pages. --json lists every gap,');
  console.log('which is the worklist for translating the funnel rather than the site.');
}

main();
