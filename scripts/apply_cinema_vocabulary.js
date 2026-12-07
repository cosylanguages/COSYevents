#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'cinema-vocabulary.json');
const SESSION_DIR = path.join(ROOT, 'sessions', 'cinema-club');
const EVENTS_PATH = path.join(ROOT, 'data', 'events', 'cinema-club.json');

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderUnit(unit) {
  const term = unit.antonym ? `${esc(unit.term)} ≠ ${esc(unit.antonym)}` : esc(unit.term);
  const definition = unit.antonym && unit.antonym_definition
    ? `(${esc(unit.pos)}) ${esc(unit.definition)} ≠ ${esc(unit.antonym_definition)}`
    : `(${esc(unit.pos)}) ${esc(unit.definition)}`;
  const sourceLabel = unit.source === 'script'
    ? '<span class="vocab-source">Script line</span>'
    : '<span class="vocab-source">Film context</span>';
  const example = unit.source === 'script'
    ? `${sourceLabel} “${esc(unit.example)}”${unit.scene ? ` — ${esc(unit.scene)}` : ''}`
    : `${sourceLabel} ${esc(unit.example)}`;
  return `      <div class="vocab-card"><div class="vocab-word">${term}</div>
<div class="vocab-def">${definition}</div>
<div class="vocab-example">${example}</div>
</div>`;
}

function renderGrid(units) {
  return `    <div class="vocab-grid-10">\n${units.map(renderUnit).join('\n')}\n    </div>`;
}

function renderVocabulary(film) {
  const filmUnits = film.units.filter(unit => unit.section === 'film');
  const slangUnits = film.units.filter(unit => unit.section === 'slang');
  const parts = [
    `    <h3 class="vocab-subtitle" style="margin-top: 2rem; margin-bottom: 1rem; font-family: 'Fraunces', 'Literata', Georgia, serif; color: #3D2B1F;">1. Film Vocabulary</h3>`,
    renderGrid(filmUnits),
  ];
  if (slangUnits.length) {
    parts.push(
      `    <h3 class="vocab-subtitle" style="margin-top: 3.5rem; margin-bottom: 1rem; font-family: 'Fraunces', 'Literata', Georgia, serif; color: #3D2B1F;">2. Authentic Film Quotes &amp; Slang</h3>`,
      renderGrid(slangUnits)
    );
  }
  return parts.join('\n\n');
}

function replaceVocabulary(html, film) {
  const startRe = /<h2[^>]*>(?:🎬\s*)?Session Vocabulary<\/h2>/;
  const endRe = /<h2[^>]*>(?:🎥\s*)?Film Analysis Structure<\/h2>/;
  const startMatch = html.match(startRe);
  const endMatch = html.match(endRe);
  if (!startMatch || !endMatch) {
    throw new Error('Could not find vocabulary or analysis section markers');
  }
  const start = startMatch.index + startMatch[0].length;
  const endSection = html.lastIndexOf('</section>', endMatch.index);
  if (endSection <= start) {
    throw new Error('Could not find the closing </section> for the vocabulary block');
  }
  return `${html.slice(0, start)}\n\n${renderVocabulary(film)}\n  ${html.slice(endSection)}`;
}

function normalize(html) {
  return html.replace(/\s*data-cms-id="[^"]*"/g, '');
}

function loadFilms() {
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function main() {
  const check = process.argv.includes('--check');
  const films = loadFilms();
  const ids = Object.keys(films).sort();
  let changed = 0;
  let missing = 0;
  let stale = 0;

  for (const id of ids) {
    if (films[id].language && films[id].language !== 'en') continue;
    const file = path.join(SESSION_DIR, `${id}.html`);
    if (!fs.existsSync(file)) {
      console.error(`Missing session page: ${file}`);
      missing += 1;
      continue;
    }
    const before = fs.readFileSync(file, 'utf8');
    const after = replaceVocabulary(before, films[id]);
    if (normalize(before) !== normalize(after)) {
      changed += 1;
      if (!check) fs.writeFileSync(file, after);
      else console.error(`Out of date: ${path.relative(ROOT, file)}`);
    }
  }

  if (!check) {
    const events = JSON.parse(fs.readFileSync(EVENTS_PATH, 'utf8'));
    let updated = 0;
    for (const session of events.sessions) {
      const film = films[session.id];
      if (!film || (film.language && film.language !== 'en')) continue;
      session.vocabulary_primer = film.units.map(unit => {
        const item = {
          term: unit.term,
          part_of_speech: unit.pos,
          definition: unit.definition,
          example: unit.example,
        };
        if (unit.antonym) item.antonym = unit.antonym;
        if (unit.antonym_definition) item.antonym_definition = unit.antonym_definition;
        if (unit.source) item.source = unit.source;
        if (unit.scene) item.scene = unit.scene;
        return item;
      });
      updated += 1;
    }
    fs.writeFileSync(EVENTS_PATH, `${JSON.stringify(events, null, 2)}\n`);
    console.log(`Updated ${updated} cinema data entries.`);
  }

  console.log(
    `${check ? 'Checked' : 'Applied'} ${ids.length} films: ${changed} page(s) ${check ? 'out of date' : 'changed'}, ${missing} missing.`
  );
  if (check && (changed > 0 || missing > 0)) process.exit(1);
  if (missing > 0) process.exit(1);
}

main();
