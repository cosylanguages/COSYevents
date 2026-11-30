#!/usr/bin/env node
/**
 * Keeps the static chrome translation keys honest.
 *
 * Pages tag footer and nav text with data-translate-key; shared/js/cosyevents-session.js
 * holds the DICTIONARY that rewrites those elements on non-English pages. A key that is
 * present in the markup but missing from the dictionary silently renders English, and a
 * language that lags behind English does the same for just that string, so both are checked.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SESSION_JS = path.join(ROOT, 'shared', 'js', 'cosyevents-session.js');
const SKIP_DIRS = new Set(['node_modules', '.git', 'verification', 'reports', 'test-results', 'playwright-report']);
const LANGS = ['en', 'fr', 'it', 'ru', 'el', 'es'];

function readDictionary(source) {
  const start = source.indexOf('var DICTIONARY = {');
  if (start === -1) throw new Error('DICTIONARY not found in cosyevents-session.js');
  const end = source.indexOf('\n  };', start);
  const body = source.slice(start, end);
  const dict = {};
  for (const lang of LANGS) {
    const langStart = body.indexOf(`\n    ${lang}: {`);
    if (langStart === -1) throw new Error(`DICTIONARY is missing the "${lang}" block`);
    const langEnd = body.indexOf('\n    }', langStart);
    const keys = new Set();
    const re = /^ {6}(\w+):/gm;
    let m;
    const block = body.slice(langStart, langEnd);
    while ((m = re.exec(block))) keys.add(m[1]);
    dict[lang] = keys;
  }
  return dict;
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      yield* walk(path.join(dir, entry.name));
    } else if (entry.name.endsWith('.html')) {
      yield path.join(dir, entry.name);
    }
  }
}

const dict = readDictionary(fs.readFileSync(SESSION_JS, 'utf8'));
const used = new Map();

for (const file of walk(ROOT)) {
  const source = fs.readFileSync(file, 'utf8');
  const re = /data-translate-key="([^"]+)"/g;
  let m;
  while ((m = re.exec(source))) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    if (!used.has(m[1])) used.set(m[1], rel);
  }
}

const problems = [];

for (const [key, where] of used) {
  if (!dict.en.has(key)) problems.push(`"${key}" is used in ${where} but missing from the English dictionary`);
}

for (const lang of LANGS) {
  if (lang === 'en') continue;
  for (const key of dict.en) {
    if (!dict[lang].has(key)) problems.push(`DICTIONARY.${lang} is missing "${key}"`);
  }
}

if (problems.length) {
  console.error(`i18n key check failed (${problems.length} problem(s)):`);
  for (const p of problems.slice(0, 30)) console.error('  ' + p);
  if (problems.length > 30) console.error(`  ... and ${problems.length - 30} more`);
  process.exit(1);
}

console.log(`✅ i18n keys: ${used.size} keys used in markup, all present in ${LANGS.length} dictionaries.`);
