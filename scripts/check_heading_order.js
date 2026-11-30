#!/usr/bin/env node
'use strict';
/**
 * Flags headings that skip a level, the defect that makes a screen reader jump
 * from "Sessions" straight to "3" with no heading in between.
 *
 * The repo has over a thousand of these, mostly footer column titles and the
 * small labels on slide decks, so the check cannot simply fail: that would leave
 * CI red until the whole migration lands. It records the current state in
 * reports/heading-order-baseline.json and fails only when a page gets worse, or
 * when a new page arrives with the defect. Fixing pages is always allowed.
 *
 *   node scripts/check_heading_order.js
 *   node scripts/check_heading_order.js --update   rewrite the baseline
 */
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');

const ROOT = path.join(__dirname, '..');
const BASELINE = path.join(ROOT, 'reports', 'heading-order-baseline.json');
const SKIP_DIRS = new Set(['node_modules', '.git', 'tests', 'test-results', 'playwright-report', 'templates', 'docs', 'admin', 'supabase', 'scripts']);
const LEVELS = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 };

function* htmlFiles(dir, base) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* htmlFiles(path.join(dir, entry.name), path.join(base, entry.name));
    } else if (entry.name.endsWith('.html')) {
      yield path.join(base, entry.name);
    }
  }
}

function headings(doc) {
  const out = [];
  (function walk(node) {
    if (node.tagName && node.tagName === 'template') return;
    if (LEVELS[node.tagName]) { out.push(node.tagName); return; }
    (node.childNodes || []).forEach(walk);
  })(doc);
  return out;
}

/** Skips (h2 then h4) as "h2>h4", so a page's signature says what is wrong, not just how often. */
function violations(tags) {
  const found = [];
  for (let i = 1; i < tags.length; i++) {
    if (LEVELS[tags[i]] > LEVELS[tags[i - 1]] + 1) found.push(`${tags[i - 1]}>${tags[i]}`);
  }
  return found.sort();
}

function scan() {
  const result = {};
  for (const rel of htmlFiles(ROOT, '')) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const found = violations(headings(parse5.parse(html)));
    if (found.length) result[rel.split(path.sep).join('/')] = found;
  }
  return result;
}

function main() {
  const current = scan();
  const total = Object.values(current).reduce((n, v) => n + v.length, 0);

  if (process.argv.includes('--update')) {
    fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
    const ordered = Object.fromEntries(Object.keys(current).sort().map(k => [k, current[k]]));
    fs.writeFileSync(BASELINE, JSON.stringify(ordered, null, 1) + '\n');
    console.log(`Baseline written: ${Object.keys(ordered).length} page(s), ${total} skipped level(s).`);
    return;
  }

  const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
  const problems = [];

  for (const [rel, found] of Object.entries(current)) {
    const allowed = (baseline[rel] || []).slice().sort();
    const extra = found.slice();
    for (const sig of allowed) {
      const at = extra.indexOf(sig);
      if (at !== -1) extra.splice(at, 1);
    }
    if (extra.length) problems.push(`${rel}: ${extra.join(', ')}`);
  }

  const fixed = Object.entries(baseline).filter(([rel, sigs]) => (current[rel] || []).length < sigs.length);

  if (problems.length) {
    console.error(`Heading order regressed on ${problems.length} page(s):`);
    problems.slice(0, 40).forEach(p => console.error('  ' + p));
    if (problems.length > 40) console.error(`  ... and ${problems.length - 40} more`);
    console.error('Fix the heading levels, or rerun with --update if the change is deliberate.');
    process.exit(1);
  }

  const note = fixed.length ? `; ${fixed.length} page(s) improved, rerun --update to shrink the baseline` : '';
  console.log(`Heading order OK: ${total} known skip(s) across ${Object.keys(current).length} page(s)${note}.`);
}

main();
