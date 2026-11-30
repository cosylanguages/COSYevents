const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://cosylanguages.github.io/COSYevents/';

// Pages that must never appear in the sitemap: error pages, auth/private
// surfaces, authoring templates, and client-side redirect stubs.
const EXCLUDED_FILES = new Set([
  '404.html',
  'login.html',
  'account.html',
  'studio.html',
  'live-classroom.html'
]);

const SESSION_DIRS = ['sessions', 'fr/sessions', 'ru/sessions'];
const LOCALIZED_ROOT_DIRS = ['fr', 'ru', 'it', 'el'];
const EXTRA_HUB_DIRS = ['past-events'];
const HUB_INDEXES = [
  'index.html',
  'fr/index.html',
  'ru/index.html',
  'it/index.html',
  'el/index.html',
  'events/index.html',
  'speaking-clubs/index.html',
  'special-events/index.html'
];

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function listHtml(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  const results = [];
  for (const name of fs.readdirSync(abs)) {
    const rel = `${dir}/${name}`;
    const full = path.join(ROOT, rel);
    if (fs.statSync(full).isDirectory()) {
      results.push(...listHtml(rel));
    } else if (name.endsWith('.html')) {
      results.push(rel);
    }
  }
  return results;
}

function isRedirectStub(relPath) {
  const html = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  return /http-equiv=["']refresh["']/i.test(html);
}

function isNoindex(relPath) {
  const html = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  return /<meta\s+name=["']robots["'][^>]*noindex/i.test(html);
}

function collectPages() {
  const pages = new Set();

  for (const name of fs.readdirSync(ROOT)) {
    if (!name.endsWith('.html')) continue;
    if (EXCLUDED_FILES.has(name)) continue;
    pages.add(name);
  }

  for (const hub of HUB_INDEXES) {
    if (fs.existsSync(path.join(ROOT, hub))) pages.add(hub);
  }

  for (const dir of [...SESSION_DIRS, ...LOCALIZED_ROOT_DIRS, ...EXTRA_HUB_DIRS]) {
    for (const file of listHtml(dir)) pages.add(file);
  }

  return [...pages]
    .filter((rel) => !rel.startsWith('templates/'))
    .filter((rel) => !isRedirectStub(rel))
    .filter((rel) => !isNoindex(rel))
    .sort();
}

// Language alternates are declared in each page's <head>; the sitemap repeats
// them so a crawler learns the translations without fetching every page.
function alternatesFor(relPath) {
  const html = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const out = [];
  const re = /<link[^>]*rel=["']alternate["'][^>]*>/gi;
  let tag;
  while ((tag = re.exec(html))) {
    const hreflang = /hreflang=["']([^"']+)["']/i.exec(tag[0]);
    const href = /href=["']([^"']+)["']/i.exec(tag[0]);
    if (hreflang && href) out.push({ hreflang: hreflang[1], href: href[1] });
  }
  return out;
}

function normalizeHref(href) {
  if (!href.startsWith(BASE)) return href;
  return locFor(href.slice(BASE.length));
}

function xmlAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function locFor(relPath) {
  if (relPath === 'index.html') return BASE;
  if (relPath.endsWith('/index.html')) {
    return `${BASE}${relPath.slice(0, -'index.html'.length)}`;
  }
  return `${BASE}${toPosix(relPath)}`;
}

function buildSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = collectPages().map((rel) => ({
    loc: locFor(rel),
    lastmod: today,
    alternates: alternatesFor(rel).map((a) => ({ hreflang: a.hreflang, href: normalizeHref(a.href) }))
  }));
  const entry = (u) => {
    const head = `    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>`;
    if (!u.alternates.length) return `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`;
    const links = u.alternates
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${xmlAttr(a.hreflang)}" href="${xmlAttr(a.href)}"/>`)
      .join('\n');
    return `  <url>\n${head}\n${links}\n  </url>`;
  };
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.map(entry).join('\n') +
    '\n</urlset>\n';

  // An alternate that is not itself a sitemap URL means a page advertises a
  // translation the crawler will never be offered: catch it here.
  const known = new Set(urls.map((u) => u.loc));
  const orphans = [];
  for (const u of urls) {
    for (const a of u.alternates) {
      if (!known.has(a.href) && orphans.length < 10) orphans.push(`${a.href} (from ${u.loc})`);
    }
  }
  return { xml, count: urls.length, orphans };
}

function main() {
  const check = process.argv.includes('--check');
  const { xml, count, orphans } = buildSitemap();
  const target = path.join(ROOT, 'sitemap.xml');

  if (check) {
    const existing = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
    // Compare the URL set only. `lastmod` is stamped with the build date, so a
    // byte-exact compare would fail on any day after the sitemap was generated
    // even when no page changed.
    const strip = (s) => s.replace(/<lastmod>[^<]*<\/lastmod>/g, '');
    if (strip(existing) !== strip(xml)) {
      console.error('❌ sitemap.xml is out of date. Run: npm run build-sitemap');
      process.exit(1);
    }
    if (orphans.length) {
      console.error('❌ sitemap.xml advertises alternates that are not sitemap URLs:');
      for (const o of orphans) console.error('  ' + o);
      process.exit(1);
    }
    console.log(`✅ sitemap.xml is up to date (${count} URLs).`);
    return;
  }

  fs.writeFileSync(target, xml);
  if (orphans.length) {
    console.error('⚠️  alternates outside the sitemap:');
    for (const o of orphans) console.error('  ' + o);
  }
  console.log(`✅ sitemap.xml written (${count} URLs).`);
}

if (require.main === module) main();

module.exports = { buildSitemap, collectPages, locFor };
