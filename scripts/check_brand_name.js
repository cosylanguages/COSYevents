#!/usr/bin/env node
/**
 * Brand guard: the product is "COSYlanguages". A bare "COSY" is only allowed as
 * a prefix of a sibling product name (COSYevents, COSYgames, COSYpractice, ...)
 * and inside code identifiers (the window.COSY namespace, cosy-* classes).
 *
 * Scans visible text and user-facing attributes of every page, plus JSON and
 * Markdown content, and ignores <script>, <style> and comments.
 */
const fs = require('fs');
const path = require('path');
const parse5 = require('parse5');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', 'test-results', 'playwright-report', '.agent_tmp']);
// cms-editor.js must stay byte-identical to COSYstudio's copy (cms-editor.lock.json).
const SKIP_FILES = new Set(['shared/js/cms-editor.js']);
const PRODUCTS = ['languages', 'events', 'games', 'practice', 'platform', 'data', 'tools',
  'magazine', 'manuals', 'studio', 'passport', 'auth', 'clubmusic', 'vocab'];
const ATTRIBUTES = new Set(['alt', 'title', 'aria-label', 'placeholder', 'content', 'value', 'label']);
const TEXT_LINE = /(^|[^A-Za-z0-9_.-])COSY(?![\w-])(?!\.[A-Za-z])/;
// Approved brand phrases: the brand stands alone on purpose in these names.
const ALLOWED_PHRASES = ['COSY Immersion', 'COSY Speaking Club'];
const withoutAllowed = (text) => ALLOWED_PHRASES.reduce((acc, phrase) => acc.split(phrase).join(' '), text);
const PROSE = /\bCOSY (?=[a-z])/;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (/\.(html|json|md|js|py)$/.test(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

function htmlFindings(file, source) {
  const findings = [];
  const lines = source.split('\n');
  const attrRe = /\b(alt|title|aria-label|placeholder|content|value|label)="([^"]*)"/g;
  for (const match of source.matchAll(attrRe)) {
    if (!ATTRIBUTES.has(match[1])) continue;
    if (TEXT_LINE.test(withoutAllowed(match[2]))) {
      findings.push({ line: lineOf(source, match.index), where: `${match[1]}="${match[2].slice(0, 60)}"` });
    }
  }
  const tree = parse5.parse(source, { sourceCodeLocationInfo: true });
  const visit = (node) => {
    if (node.nodeName === 'script' || node.nodeName === 'style') return;
    if (node.nodeName === '#text' && node.value && TEXT_LINE.test(withoutAllowed(node.value))) {
      const at = node.sourceCodeLocation ? node.sourceCodeLocation.startLine : 0;
      findings.push({ line: at, where: `text "${node.value.trim().replace(/\s+/g, ' ').slice(0, 60)}"` });
    }
    for (const child of node.childNodes || []) visit(child);
  };
  visit(tree);
  // Comments are instructions to authors, not user-visible copy, but they get
  // copied into pages, so report them separately from the failing set.
  const commentHits = [];
  for (const match of source.matchAll(/<!--([\s\S]*?)-->/g)) {
    if (TEXT_LINE.test(withoutAllowed(match[1]))) commentHits.push(lineOf(source, match.index));
  }
  return { findings, commentHits, lines };
}

function stripComments(file, source) {
  if (/\.js$/.test(file)) {
    return source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');
  }
  if (/\.py$/.test(file)) {
    return source.replace(/(^|\s)#.*$/gm, '$1');
  }
  return source;
}

function approxLine(source, line) {
  const at = source.indexOf(line.trim());
  return at === -1 ? 0 : lineOf(source, at);
}

// In Markdown a bare brand mentioned on purpose is written as `COSY` or "COSY";
// quoting it is the way to talk about the string rather than print it.
function stripQuotedMentions(source) {
  return source
    .replace(/`[^`\n]*`/g, '``')
    .replace(/"[^"\n]*"/g, '""')
    .replace(/[\u201c\u201d][^\u201c\u201d\n]*[\u201c\u201d]/g, '"');
}

function textFindings(file, source) {
  const findings = [];
  const prose = !/\.(js|py)$/.test(file);
  if (/\.md$/.test(file)) source = stripQuotedMentions(source);
  const scan = prose ? source : stripComments(file, source);
  scan.split('\n').forEach((line, i) => {
    // In source files only prose counts: code such as window.COSY, cosy-*
    // classes, selector fragments or regexes must stay untouched.
    const hit = prose ? TEXT_LINE.test(withoutAllowed(line)) : PROSE.test(withoutAllowed(line));
    if (hit) findings.push({ line: prose ? i + 1 : approxLine(source, line), where: line.trim().slice(0, 80) });
  });
  return findings;
}

const files = walk(ROOT);
let failures = 0;
const comments = [];

for (const file of files) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (SKIP_FILES.has(rel)) continue;
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes('COSY')) continue;
  if (file.endsWith('.html')) {
    const { findings, commentHits } = htmlFindings(file, source);
    for (const finding of findings) {
      failures++;
      console.log(`✗ ${rel}:${finding.line}  ${finding.where}`);
    }
    for (const line of commentHits) comments.push(`${rel}:${line}`);
  } else {
    for (const finding of textFindings(file, source)) {
      failures++;
      console.log(`✗ ${rel}:${finding.line}  ${finding.where}`);
    }
  }
}

if (comments.length) {
  console.log(`\nNote: ${comments.length} HTML comment(s) still say a bare "COSY" (not user-visible):`);
  console.log(`  ${comments.slice(0, 10).join(', ')}${comments.length > 10 ? ', …' : ''}`);
}

if (failures) {
  console.log(`\n${failures} user-visible "COSY" occurrence(s). The brand is "COSYlanguages";`);
  console.log(`use "COSYlanguages", or a product name such as ${PRODUCTS.slice(0, 3).map((p) => 'COSY' + p).join(', ')}.`);
  process.exit(1);
}
console.log(`✅ Brand name: no bare "COSY" in user-visible copy across ${files.length} files.`);
