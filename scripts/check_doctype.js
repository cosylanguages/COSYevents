/**
 * scripts/check_doctype.js
 *
 * Every page must open with `<!DOCTYPE html>`. Anything else before it - most
 * often a theme-flash guard pasted at the top of the file - puts the browser in
 * quirks mode, which changes box sizing, table rendering and line height for
 * the whole document. Comments and whitespace before the doctype are ignored by
 * the parser, so they are allowed here.
 *
 * `templates/` holds fragments that are spliced into other pages at render
 * time, so it has no doctype of its own and is skipped.
 *
 * Usage:
 *   node scripts/check_doctype.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'verification', '.github', 'templates']);
const COMMENT = /^<!--[\s\S]*?-->/;
const DOCTYPE = /^<!doctype\s+html\s*>/i;

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkHtml(path.join(dir, entry.name), out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function afterComments(text) {
  let rest = text.replace(/^\uFEFF/, '');
  for (;;) {
    rest = rest.replace(/^\s+/, '');
    const comment = rest.match(COMMENT);
    if (!comment) return rest;
    rest = rest.slice(comment[0].length);
  }
}

const failures = [];
const pages = walkHtml(ROOT);
for (const page of pages) {
  const head = afterComments(fs.readFileSync(page, 'utf8'));
  if (!DOCTYPE.test(head)) {
    failures.push({ page: path.relative(ROOT, page), found: head.slice(0, 60).replace(/\s+/g, ' ') });
  }
}

if (failures.length) {
  console.error(`❌ ${failures.length} page(s) do not open with <!DOCTYPE html>:`);
  for (const { page, found } of failures) {
    console.error(`  ${page}  starts with: ${found}`);
  }
  console.error('\nAnything before the doctype (a <script> or <link> at the top of the file) puts the page in quirks mode.');
  process.exit(1);
}

console.log(`✅ All ${pages.length} pages open with <!DOCTYPE html>.`);
