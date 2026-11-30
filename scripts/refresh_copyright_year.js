#!/usr/bin/env node
/**
 * Rolls the copyright year forward.
 *
 * The year is literal text in every footer, in the six dictionary strings and in
 * the ecosystem note, so it cannot come from the clock at runtime: a static site
 * would freeze at whatever year the build ran. This rewrites those literals in
 * one pass instead of 746 hand edits.
 *
 *   node scripts/refresh_copyright_year.js            # roll to the current year
 *   node scripts/refresh_copyright_year.js --year 2028
 *   node scripts/refresh_copyright_year.js --check    # exit 1 when stale
 *
 * shared/vendor/ is skipped: it is a sha256-pinned upstream copy.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'test-results', 'playwright-report', 'reports', 'verification', 'vendor']);
const EXTENSIONS = new Set(['.html', '.js', '.json', '.md']);
const FOUNDING = { COSYlanguages: 2020, COSYevents: 2024 };

const argv = process.argv.slice(2);
const check = argv.includes('--check');
const yearArg = argv[argv.indexOf('--year') + 1];
const year = argv.includes('--year') && /^\d{4}$/.test(yearArg) ? yearArg : String(new Date().getFullYear());

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      yield* walk(path.join(dir, entry.name));
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      yield path.join(dir, entry.name);
    }
  }
}

function roll(text) {
  let next = text
    .replace(/©(\s*)(\d{4})/g, (m, gap, y) => (y === year ? m : `©${gap}${year}`))
    .replace(/&copy;(\s*)(\d{4})/g, (m, gap, y) => (y === year ? m : `&copy;${gap}${year}`));
  for (const [name, since] of Object.entries(FOUNDING)) {
    next = next.replace(new RegExp(`(${name} \\()\\d{4}(–\\d{4})?\\)`, 'g'), (m, head) => `${head}${since}–${year})`);
  }
  return next;
}

const changed = [];
for (const file of walk(ROOT)) {
  const before = fs.readFileSync(file, 'utf8');
  const after = roll(before);
  if (after === before) continue;
  changed.push(path.relative(ROOT, file).replace(/\\/g, '/'));
  if (!check) fs.writeFileSync(file, after, 'utf8');
}

if (check) {
  if (changed.length) {
    console.error(`Copyright year is stale in ${changed.length} file(s); run: node scripts/refresh_copyright_year.js`);
    for (const f of changed.slice(0, 20)) console.error('  ' + f);
    process.exit(1);
  }
  console.log(`✅ Copyright year is ${year} everywhere.`);
} else {
  console.log(`✅ Copyright year rolled to ${year}: ${changed.length} file(s) updated.`);
}
