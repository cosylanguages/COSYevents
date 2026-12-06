'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const A0_TEXT = /(?<![A-Za-z0-9])a0(?![A-Za-z0-9])/i;
const A0_PATH = /(^|[-_/])a0($|[-_/.])/i;
const TEXT_EXTENSIONS = new Set(['.json', '.html', '.htm', '.md', '.txt', '.csv', '.xml', '.yml', '.yaml']);
const IGNORED_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', 'images', 'img', 'fonts', 'audio', 'sounds']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const roots = ['data', 'events', 'sessions', 'speaking-clubs', 'cinema-club', 'karaoke-club', 'game-evening', 'game-evenings', 'long-reads', 'past-events', 'it', 'fr', 'ru', 'el'];
const files = [
  ...roots.flatMap((dir) => walk(path.join(ROOT, dir))),
  ...['public-events.json', 'public-events-vocab.json', 'manifest.json'].map((file) => path.join(ROOT, file)),
  ...fs.readdirSync(ROOT).filter((file) => file.endsWith('.html')).map((file) => path.join(ROOT, file))
];
const offenders = [];

for (const file of files) {
  const relative = path.relative(ROOT, file);
  if (A0_PATH.test(relative)) offenders.push(`${relative} (path)`);
  if (!TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
  if (A0_TEXT.test(fs.readFileSync(file, 'utf8'))) offenders.push(`${relative} (content)`);
}

if (offenders.length) {
  console.error('CEFR A0 references found:');
  for (const offender of offenders) console.error(`- ${offender}`);
  process.exit(1);
}

console.log('No CEFR A0 references found in event content.');
