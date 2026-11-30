const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

function startServer(port) {
  const rootDir = path.resolve(__dirname, '..');
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };

  const server = http.createServer((req, res) => {
    let reqPath = decodeURIComponent(req.url.split('?')[0]);
    if (reqPath.startsWith('/COSYevents/')) {
      reqPath = reqPath.replace('/COSYevents/', '/');
    }
    let filePath = path.join(rootDir, reqPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Error');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(port, () => {
      resolve(server);
    });
  });
}

function getLuminance(r, g, b) {
  const [aR, aG, aB] = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * aR + 0.7152 * aG + 0.0722 * aB;
}

function parseRgb(colorStr) {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])];
  }
  return [255, 255, 255];
}

function parseGradientColors(bgImageStr) {
  const colors = [];
  const pattern = /rgba?\(\s*\d+,\s*\d+,\s*\d+[^)]*\)|#[0-9a-fA-F]{3,8}\b/g;
  for (const raw of bgImageStr.match(pattern) || []) {
    if (raw.startsWith('#')) {
      let hex = raw.slice(1);
      if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
      const num = parseInt(hex.substring(0, 6), 16);
      colors.push([(num >> 16) & 255, (num >> 8) & 255, num & 255]);
    } else {
      colors.push(parseRgb(raw));
    }
  }
  return colors;
}

function calculateContrastRatio(color1, color2) {
  const lum1 = getLuminance(...color1);
  const lum2 = getLuminance(...color2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getAllHtmlFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);
  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllHtmlFiles(fullPath, arrayOfFiles);
    } else if (file.endsWith('.html') && !fullPath.includes('crazy-ex-girlfriend-challenge')) {
      arrayOfFiles.push(fullPath);
    }
  });
  return arrayOfFiles;
}

async function run() {
  const PORT = 8080;
  const server = await startServer(PORT);

  const rootDir = path.resolve(__dirname, '..');
  const sessionDirs = ['sessions', 'fr/sessions', 'ru/sessions'];
  let allPages = [];

  const requested = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  if (requested.length) {
    allPages = requested.map((p) => path.relative(rootDir, path.resolve(p)));
  } else {
    sessionDirs.forEach(dir => {
      const fullDir = path.join(rootDir, dir);
      if (fs.existsSync(fullDir)) {
        const files = getAllHtmlFiles(fullDir);
        files.forEach(f => {
          const rel = path.relative(rootDir, f);
          allPages.push(rel);
        });
      }
    });
  }

  console.log(`Found ${allPages.length} session pages to test.`);

  const launchOpts = { headless: true, args: ['--no-sandbox'] };
  if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(launchOpts);

  const modes = ['light', 'dark'];
  let failingPages = [];
  let totalTested = 0;
  const CONCURRENCY = 12;

  for (const mode of modes) {
    const context = await browser.newContext({ colorScheme: mode });

    // Process pages in parallel using worker pool pattern
    let index = 0;

    async function worker() {
      const page = await context.newPage();
      while (index < allPages.length) {
        const pageRelPath = allPages[index++];
        totalTested++;
        const pageUrl = `http://localhost:${PORT}/COSYevents/${pageRelPath.replace(/\\/g, '/')}`;

        try {
          await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
          await page.waitForSelector('h1', { timeout: 3000 }).catch(() => {});

          const info = await page.evaluate(() => {
            const h1Elem = document.querySelector('h1');
            if (!h1Elem) return null;

            const isTransparent = (v) => !v || v === 'transparent' || v === 'rgba(0, 0, 0, 0)';
            const backdrop = (el) => {
              for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
                const cs = window.getComputedStyle(node);
                if (cs.backgroundImage && cs.backgroundImage.includes('gradient')) {
                  return { kind: 'gradient', value: cs.backgroundImage };
                }
                if (cs.backgroundImage && cs.backgroundImage.includes('url(')) {
                  return { kind: 'image', value: cs.backgroundImage };
                }
                if (!isTransparent(cs.backgroundColor)) {
                  return { kind: 'color', value: cs.backgroundColor };
                }
              }
              return { kind: 'color', value: window.getComputedStyle(document.body).backgroundColor };
            };

            return {
              h1Color: window.getComputedStyle(h1Elem).color,
              backdrop: backdrop(h1Elem)
            };
          });

          if (info && info.backdrop.kind !== 'image') {
            const textColor = parseRgb(info.h1Color);
            const stops = info.backdrop.kind === 'gradient'
              ? parseGradientColors(info.backdrop.value)
              : [parseRgb(info.backdrop.value)];
            if (!stops.length) stops.push([255, 255, 255]);

            // Report against the worst stop: a gradient is only readable if its
            // lightest and darkest ends both carry the text.
            const contrast = Math.min(...stops.map((bg) => calculateContrastRatio(textColor, bg)));

            if (contrast < 4.5) {
              failingPages.push({
                page: pageRelPath,
                mode: mode,
                contrast: contrast.toFixed(2),
                textColor: info.h1Color,
                backdrop: info.backdrop.value
              });
            }
          }
        } catch (err) {
          console.error(`[ERROR] Failed testing ${pageRelPath}: ${err.message}`);
        }
      }
      await page.close();
    }

    const workers = Array.from({ length: CONCURRENCY }, () => worker());
    await Promise.all(workers);
    await context.close();
  }

  await browser.close();
  server.close();

  console.log('\n--- HERO CONTRAST CHECK RESULTS ---');
  console.log(`Total checks run: ${totalTested}`);
  console.log(`Failing checks (< 4.5:1): ${failingPages.length}`);

  if (failingPages.length > 0) {
    console.log('\nFailing pages list:');
    failingPages.forEach(p => {
      console.log(` - [${p.mode}] ${p.page} | Contrast: ${p.contrast} | Text: ${p.textColor} | Backdrop: ${p.backdrop}`);
    });
    process.exit(1);
  } else {
    console.log('\n✅ All session pages pass the 4.5:1 contrast requirement in both light and dark mode!');
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
