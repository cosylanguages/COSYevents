#!/usr/bin/env node
/**
 * Give the CEFR level chips an accessible name.
 *
 * A `.club-tag` reading "B1" between a session title and a date is announced as
 * a bare "B1" by a screen reader. The level is meaningful, so it is spelled out
 * in an aria-label while the visible text stays as designed.
 *
 * The sensitive-topic chip is the same problem in reverse: the emoji carries
 * the meaning, so it is hidden from assistive tech and the label states it.
 *
 * Idempotent. Run with --check to fail when a page is out of date.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', 'templates', 'reports', '.git', 'shared/vendor']);

const CEFR = /^(A1|A2|B1|B2|C1|C2)(?:–(A1|A2|B1|B2|C1|C2))?$/;
const CEFR_NAMED = /^(Elementary|Intermediate|Upper-Intermediate|Advanced)(?: \((A1|A2|B1|B2|C1|C2)\))?$/;
const SENSITIVE = /^🔞\s*18\+\s*\/\s*Sensitiv(e|ity|le)$/;

const CHIP = /<span class="(club-tag[^"]*)"([^>]*)>([\s\S]*?)<\/span>/g;

function visibleText(html) {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function decorate(cls, attrs, inner) {
  if (/\baria-label=/.test(attrs)) return null;

  const text = visibleText(inner);

  if (CEFR.test(text)) {
    return { cls, attrs, inner: `<span aria-hidden="true">${text}</span>`, label: `CEFR level ${text}` };
  }

  if (CEFR_NAMED.test(text)) {
    return { cls, attrs, inner, label: `CEFR level ${text}` };
  }

  if (SENSITIVE.test(text)) {
    return {
      cls,
      attrs,
      inner: '<span aria-hidden="true">🔞 18+</span> / Sensitive',
      label: 'Sensitive topics, adults 18 and over',
    };
  }

  return null;
}

function rewrite(html) {
  let changed = 0;
  const out = html.replace(CHIP, (match, cls, attrs, inner) => {
    const d = decorate(cls, attrs, inner);
    if (!d) return match;
    changed += 1;
    return `<span class="${d.cls}"${d.attrs} aria-label="${d.label}">${d.inner}</span>`;
  });
  return { out, changed };
}

function pages(dir = ROOT, rel = '') {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(relPath) || SKIP_DIRS.has(entry.name)) continue;
      found.push(...pages(path.join(dir, entry.name), relPath));
    } else if (entry.name.endsWith('.html')) {
      found.push(relPath);
    }
  }
  return found;
}

function main() {
  const check = process.argv.includes('--check');
  const stale = [];
  let total = 0;

  for (const rel of pages().sort()) {
    const file = path.join(ROOT, rel);
    const html = fs.readFileSync(file, 'utf8');
    const { out, changed } = rewrite(html);
    if (!changed) continue;
    total += changed;
    if (check) {
      stale.push(`${rel} (${changed})`);
    } else {
      fs.writeFileSync(file, out);
    }
  }

  if (check && stale.length) {
    console.error(`CEFR chip labels missing on ${stale.length} page(s):`);
    for (const s of stale.slice(0, 20)) console.error(`  ${s}`);
    console.error('Run `node scripts/stamp_chip_labels.js` to fix.');
    process.exit(1);
  }

  console.log(
    check
      ? 'All CEFR chip labels are current.'
      : `Stamped ${total} chip label(s).`,
  );
}

main();
