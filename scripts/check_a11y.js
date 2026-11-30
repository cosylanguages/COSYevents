#!/usr/bin/env node
/**
 * Static accessibility checks over every page in the repository.
 *
 * These are the failures that can be decided from the markup alone. Contrast is
 * handled by scripts/check_contrast.js and the rendered audit; focus order,
 * visibility and aria-hidden need computed styles, so they are checked in the
 * browser instead.
 *
 * The rules in GUARDED decide the exit code, so a regression fails CI while the
 * backlog below stays visible in the report. Heading order is deliberately not
 * guarded: every generated session page skips a level in its footer, so guarding
 * it would make the check red for everyone until that pass is done.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT = path.join(__dirname, '..');
const GUARDED = ['html-lang', 'landmark', 'name', 'label', 'duplicate-id', 'tabindex'];
const SKIP_DIRS = new Set(['node_modules', '.git', 'templates', 'shared', 'scripts', 'docs', 'data', 'reports', 'supabase', 'tests']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, out);
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

function accessibleText($, el) {
  const node = $(el);
  if (node.attr('aria-label') || node.attr('aria-labelledby') || node.attr('title')) return true;
  if (node.find('img[alt]:not([alt=""])').length) return true;
  return node.text().replace(/\s+/g, '') !== '';
}

function check(file, issues) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file);
  if (/http-equiv=["']refresh["']/i.test(html)) return;
  const $ = cheerio.load(html);
  const add = (kind, detail) => issues.push({ page: rel, kind, detail });

  if (!$('html').attr('lang')) add('html-lang', 'no lang attribute');

  const mains = $('main').length;
  if (mains === 0) add('landmark', 'no <main>');
  if (mains > 1) add('landmark', `${mains} <main> elements`);

  $('a[href], button').each((_, el) => {
    if (!accessibleText($, el)) {
      add('name', `<${el.tagName}> has no accessible name: ${$.html(el).slice(0, 90)}`);
    }
  });

  $('input:not([type="hidden"]), select, textarea').each((_, el) => {
    const node = $(el);
    if (node.attr('aria-label') || node.attr('aria-labelledby') || node.attr('title')) return;
    if (node.attr('id') && $(`label[for="${node.attr('id')}"]`).length) return;
    if (node.parents('label').length) return;
    add('label', `<${el.tagName}${node.attr('type') ? ' type=' + node.attr('type') : ''}> without a label`);
  });

  const ids = new Map();
  $('[id]').each((_, el) => {
    const id = $(el).attr('id');
    ids.set(id, (ids.get(id) || 0) + 1);
  });
  for (const [id, count] of ids) {
    if (count > 1) add('duplicate-id', `id="${id}" appears ${count} times`);
  }

  let previous = 0;
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const level = Number(el.tagName[1]);
    if (previous && level > previous + 1) {
      add('heading-order', `h${previous} followed by h${level}: ${$(el).text().trim().slice(0, 50)}`);
    }
    previous = level;
  });

  $('[tabindex]').each((_, el) => {
    const value = Number($(el).attr('tabindex'));
    if (value > 0) add('tabindex', `positive tabindex ${value} on <${el.tagName}>`);
  });
}

const pages = walk(ROOT);
const issues = [];
for (const page of pages) check(page, issues);

const byKind = issues.reduce((acc, issue) => {
  acc[issue.kind] = (acc[issue.kind] || 0) + 1;
  return acc;
}, {});

const failOnArg = process.argv.find(arg => arg.startsWith('--fail-on='));
const failOn = failOnArg ? failOnArg.slice('--fail-on='.length).split(',').filter(Boolean) : GUARDED;

if (issues.length === 0) {
  console.log(`✅ ${pages.length} pages: no static accessibility issues.`);
  process.exit(0);
}

console.log(`${pages.length} pages checked, ${issues.length} issue(s):`);
for (const [kind, count] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${kind}: ${count}`);
}
const limit = Number(process.env.A11Y_LIMIT || 40);
for (const issue of issues.slice(0, limit)) {
  console.log(`  ${issue.page} — ${issue.kind}: ${issue.detail}`);
}
if (issues.length > limit) console.log(`  ... ${issues.length - limit} more`);

const failing = issues.filter(issue => failOn.includes(issue.kind));
if (failing.length === 0) {
  console.log(`\nNo regressions in: ${failOn.join(', ')}.`);
  process.exit(0);
}
console.log(`\n${failing.length} issue(s) in guarded rules: ${failOn.join(', ')}.`);
process.exit(1);
