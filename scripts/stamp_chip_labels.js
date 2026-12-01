#!/usr/bin/env node
/**
 * Give the CEFR level chips an accessible name.
 *
 * A `.club-tag` reading "B1" between a session title and a date is announced as
 * a bare "B1" by a screen reader. The level is meaningful, so it is spelled out
 * while the visible text stays as designed.
 *
 * The spelling out is done in `.sr-only` text, not in an `aria-label`. A bare
 * `<span>` is a generic element and ARIA 1.2 forbids naming one, so the label
 * this script used to write was ignored by browsers (axe reports
 * `aria-prohibited-attr`) and every chip still read as "B1". Real text inside
 * the chip survives that rule, and `.sr-only` keeps it off the screen.
 *
 * The sensitive-topic chip is the same problem in reverse: the emoji carries
 * the meaning, so it is hidden from assistive tech and the text states it.
 *
 * Idempotent, including pages still carrying the old aria-label form.
 * Run with --check to fail when a page is out of date.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', 'templates', 'reports', '.git', 'shared/vendor']);

const CEFR = /^(A1|A2|B1|B2|C1|C2)(?:–(A1|A2|B1|B2|C1|C2))?$/;
const CEFR_NAMED = /^(Elementary|Intermediate|Upper-Intermediate|Advanced)(?: \((A1|A2|B1|B2|C1|C2)\))?$/;
const SENSITIVE = /^🔞\s*18\+\s*\/\s*Sensitiv(e|ity|le)$/;


function visibleText(html) {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

const LEGACY_LABEL = /\s*aria-label="([^"]+)"/;
const SR_ONLY = /^<span class="sr-only">([^<]*)<\/span>([\s\S]*)$/;

function decorate(cls, attrs, inner) {
  const already = inner.match(SR_ONLY);
  if (already) {
    const rest = already[2].trim();
    if (/^<span aria-hidden="true">/.test(rest)) return null;
    return {
      cls,
      attrs,
      inner: `<span class="sr-only">${already[1]}</span><span aria-hidden="true">${rest}</span>`,
      label: null,
    };
  }

  const legacy = attrs.match(LEGACY_LABEL);
  const text = visibleText(inner);

  if (legacy) {
    const label = legacy[1];
    if (!/^CEFR level /.test(label) && !/^Sensitive topics/.test(label)) return null;
    return { cls, attrs: attrs.replace(LEGACY_LABEL, ''), inner, label };
  }

  if (CEFR.test(text)) {
    return { cls, attrs, inner: `<span aria-hidden="true">${text}</span>`, label: `CEFR level ${text}` };
  }

  if (CEFR_NAMED.test(text)) {
    // The words are visible here, so they must leave the accessibility tree too,
    // or the label and the words are announced twice.
    return { cls, attrs, inner: `<span aria-hidden="true">${inner}</span>`, label: `CEFR level ${text}` };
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
  let out = '';
  let i = 0;

  // A chip now contains spans of its own, so the chip is found by walking to
  // its matching </span> rather than by a non-greedy regex that would stop at
  // the first nested close tag.
  while (true) {
    const start = html.indexOf('<span class="club-tag', i);
    if (start === -1) {
      out += html.slice(i);
      break;
    }
    out += html.slice(i, start);

    const tagEnd = html.indexOf('>', start);
    const openTag = html.slice(start, tagEnd + 1);
    const m = openTag.match(/^<span class="(club-tag[^"]*)"([^>]*)>$/);
    if (!m) {
      out += openTag;
      i = tagEnd + 1;
      continue;
    }

    let depth = 1;
    let end = -1;
    const re = /<span\b|<\/span>/g;
    re.lastIndex = tagEnd + 1;
    let mm;
    while ((mm = re.exec(html))) {
      if (mm[0].startsWith('</span>')) {
        depth -= 1;
        if (depth === 0) {
          end = mm.index;
          break;
        }
      } else {
        depth += 1;
      }
    }
    if (end === -1) {
      out += openTag;
      i = tagEnd + 1;
      continue;
    }

    const inner = html.slice(tagEnd + 1, end);
    const d = decorate(m[1], m[2], inner);
    if (!d) {
      out += html.slice(start, end + '</span>'.length);
    } else {
      changed += 1;
      const srText = d.label ? `<span class="sr-only">${d.label}</span>` : '';
      out += `<span class="${d.cls}"${d.attrs}>${srText}${d.inner}</span>`;
    }
    i = end + '</span>'.length;
  }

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
