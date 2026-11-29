#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'cinema-vocabulary.json');
const SESSION_DIR = path.join(ROOT, 'sessions', 'cinema-club');

const BANNED = [
  'Generic Discussion Vocabulary',
  'The core thematic concept',
  'The main theme of',
  'as explored and highlighted in',
  'The narrative of',
  'brilliantly dissects',
  'An authentic slang term',
  'to establish context',
  'A common expression used in',
  'Deconstruct the visceral opening sequence',
  'When we first enter the world of',
  'How does the opening of',
  'is very sad, and they should be more careful',
  'If you were a director, how would you show the concept',
];

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function vocabularySection(html) {
  const start = html.indexOf('🎬 Session Vocabulary');
  const end = html.indexOf('🎥 Film Analysis Structure');
  if (start < 0 || end < 0 || end <= start) return null;
  return html.slice(start, end);
}

function main() {
  const all = process.argv.includes('--all');
  const films = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const failures = [];
  const warnings = [];
  let checked = 0;

  for (const [id, film] of Object.entries(films)) {
    const file = path.join(SESSION_DIR, `${id}.html`);
    if (!fs.existsSync(file)) {
      failures.push(`${id}: missing session page`);
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    const section = vocabularySection(html);
    if (!section) {
      failures.push(`${id}: vocabulary section markers not found`);
      continue;
    }
    checked += 1;

    const expected = film.units.length;
    const cards = (section.match(/class="vocab-card"/g) || []).length;
    if (cards !== expected) {
      failures.push(`${id}: expected ${expected} vocabulary cards, found ${cards}`);
    }

    for (const phrase of BANNED) {
      if (section.includes(phrase)) failures.push(`${id}: banned phrase in vocabulary: "${phrase}"`);
    }

    for (const unit of film.units) {
      for (const [field, value] of Object.entries({
        term: unit.term,
        definition: unit.definition,
        example: unit.example,
      })) {
        if (!value || !value.trim()) {
          failures.push(`${id}: empty ${field} for "${unit.term}"`);
        } else if (!section.includes(esc(value))) {
          failures.push(`${id}: ${field} for "${unit.term}" not rendered`);
        }
      }
    }

    if (section.includes('btn-add-dict')) {
      failures.push(`${id}: dictionary button must not appear in session vocabulary`);
    }
  }

  const allPages = fs.readdirSync(SESSION_DIR).filter(name => name.endsWith('.html'));
  let remaining = 0;
  for (const name of allPages) {
    const id = name.slice(0, -5);
    if (films[id]) continue;
    const html = fs.readFileSync(path.join(SESSION_DIR, name), 'utf8');
    const section = vocabularySection(html);
    if (section && BANNED.some(phrase => section.includes(phrase))) {
      remaining += 1;
      if (all) failures.push(`${id}: banned vocabulary filler remains`);
    }
  }

  if (remaining > 0) {
    warnings.push(`${remaining} cinema page(s) outside data/cinema-vocabulary.json still contain filler vocabulary.`);
  }

  for (const warning of warnings) console.warn(`WARN ${warning}`);
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.log(
    `Checked ${checked} curated film(s); ${failures.length} failure(s); ${remaining} legacy page(s) remaining.`
  );
  if (failures.length > 0) process.exit(1);
}

main();
