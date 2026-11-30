#!/usr/bin/env node
/**
 * Lists where page-level <style> blocks collide with the shared stylesheets.
 *
 * Not a gate: the authors asked for a worklist, not another baseline to keep
 * current. Two kinds of finding:
 *
 *   duplicate  the inline rule is byte-identical to a shared rule; deleting it
 *              cannot change rendering and the page then has one source of
 *              truth. speaking-clubs.html carried twelve of these and they hid
 *              the dark club-card variants behind a white card base.
 *   drift      the same selector is declared inline with a different body, so
 *              the inline block silently wins over the shared rule. Each entry
 *              needs a human decision: fold it into shared CSS, or keep it and
 *              say why.
 *
 * Only stylesheets the page actually links are considered, because a duplicate
 * of a rule the page never loads is not a duplicate at all. Rules inside
 * @keyframes are skipped: "from, to { background: transparent }" is an
 * animation step, not a selector.
 *
 * Usage: node scripts/report_inline_css_drift.js [--json]
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'reports']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const normalize = (text) => text.replace(/\s+/g, ' ').trim();

/** Rules declared by one stylesheet, following its @import chain. */
function rulesOf(file, rules = new Map(), seen = new Set()) {
  const abs = path.resolve(file);
  if (seen.has(abs) || !fs.existsSync(abs)) return rules;
  seen.add(abs);
  const css = fs.readFileSync(abs, 'utf-8');
  for (const imp of css.matchAll(/@import\s+url\(([^)]+)\)/g)) {
    rulesOf(path.join(path.dirname(abs), imp[1].trim().replace(/['"]/g, '')), rules, seen);
  }
  for (const match of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    const selector = normalize(match[1]);
    if (!rules.has(selector)) rules.set(selector, new Set());
    rules.get(selector).add(normalize(match[2]));
  }
  return rules;
}

/** Rules the page can actually use: the stylesheets it links. */
function loadedRules(html, file) {
  const rules = new Map();
  for (const link of html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/g)) {
    rulesOf(path.resolve(path.dirname(file), link[1]), rules);
  }
  return rules;
}

/** Byte spans of @keyframes blocks, whose inner steps are not selectors. */
function keyframeSpans(css) {
  const spans = [];
  for (const match of css.matchAll(/@(?:-webkit-)?keyframes[^{]*\{/g)) {
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') depth -= 1;
      i += 1;
    }
    spans.push([match.index, i]);
  }
  return spans;
}

function main() {
  const findings = [];

  for (const file of walk(ROOT)) {
    const html = fs.readFileSync(file, 'utf-8');
    const shared = loadedRules(html, file);
    const rel = path.relative(ROOT, file);
    let block = 0;
    for (const style of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
      block += 1;
      const spans = keyframeSpans(style[1]);
      for (const rule of style[1].matchAll(/([^{}@\n]+)\{([^{}]*)\}/g)) {
        if (spans.some(([a, b]) => a <= rule.index && rule.index < b)) continue;
        const selector = normalize(rule[1]);
        const body = normalize(rule[2]);
        const known = shared.get(selector);
        if (!known) continue;
        findings.push({
          page: rel,
          block,
          selector,
          kind: known.has(body) ? 'duplicate' : 'drift',
          body: body.slice(0, 120),
        });
      }
    }
  }

  const duplicates = findings.filter((f) => f.kind === 'duplicate');
  const drift = findings.filter((f) => f.kind === 'drift');

  if (process.argv.includes('--json')) {
    const out = path.join(ROOT, 'reports', 'inline-css-drift.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ duplicates, drift }, null, 2) + '\n');
    console.log(`wrote ${path.relative(ROOT, out)}`);
    return;
  }

  console.log(`inline CSS vs shared CSS`);
  console.log(`  duplicates (safe to delete): ${duplicates.length} in ${new Set(duplicates.map((d) => d.page)).size} pages`);
  console.log(`  drift (inline overrides shared): ${drift.length} in ${new Set(drift.map((d) => d.page)).size} pages`);

  const bySelector = new Map();
  for (const item of drift) {
    const row = bySelector.get(item.selector) || { count: 0, pages: new Set(), body: item.body };
    row.count += 1;
    row.pages.add(item.page);
    bySelector.set(item.selector, row);
  }
  const top = [...bySelector.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 15);
  if (top.length) {
    console.log('\n  worst drift, by selector:');
    for (const [selector, row] of top) {
      console.log(`    ${String(row.count).padStart(4)}  ${selector}  (${row.pages.size} pages)  ${row.body}`);
    }
  }
  if (duplicates.length) {
    console.log('\n  duplicate rules, by page:');
    const byPage = new Map();
    for (const item of duplicates) byPage.set(item.page, (byPage.get(item.page) || 0) + 1);
    for (const [page, count] of [...byPage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
      console.log(`    ${String(count).padStart(4)}  ${page}`);
    }
  }
  console.log('\nUse --json to write reports/inline-css-drift.json for a worklist.');
}

main();
