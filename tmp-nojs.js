const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (['node_modules', '.git', 'reports', 'docs', 'templates', '.agent_tmp'].includes(e.name)) continue;
      walk(path.join(dir, e.name), out);
    } else if (e.name.endsWith('.html')) out.push(path.join(dir, e.name));
  }
  return out;
}

const root = process.cwd();
const pages = walk(root)
  .map((p) => path.relative(root, p))
  .filter((p) => !/http-equiv=["']refresh/i.test(fs.readFileSync(path.join(root, p), 'utf-8')));

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const rows = [];
  let i = 0;
  const WORKERS = 8;
  async function worker() {
    while (i < pages.length) {
      const p = pages[i++];
      const page = await ctx.newPage();
      try {
        await page.goto('http://127.0.0.1:12000/' + p, { waitUntil: 'load', timeout: 15000 });
        const stats = await page.evaluate(() => {
          const main = document.querySelector('main') || document.body;
          const text = (main.innerText || '').replace(/\s+/g, ' ').trim();
          return { textLen: text.length, links: main.querySelectorAll('a').length };
        });
        rows.push({ page: p, ...stats });
      } catch (e) {
        rows.push({ page: p, textLen: -1, links: -1 });
      }
      await page.close();
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  await browser.close();
  rows.sort((a, b) => a.textLen - b.textLen);
  const empty = rows.filter((r) => r.textLen >= 0 && r.textLen < 400);
  console.log('pages', rows.length, 'with <400 chars visible text and JS off:', empty.length);
  empty.slice(0, 25).forEach((r) => console.log(String(r.textLen).padStart(5), String(r.links).padStart(3), r.page));
  fs.writeFileSync('/tmp/nojs.json', JSON.stringify(rows, null, 1));
})();
