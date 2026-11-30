#!/usr/bin/env node
/**
 * scripts/check_session_slugs.js
 * A session URL must say what the session is. Slugs were once named after the
 * abstract theme while titles were rewritten per level, so
 * session-29-tech-dependence-and-digital-habits.html opened "Phones and Help".
 * Every slug now has to share a word with its own title.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const LEVELS = [
  { file: 'data/basic-speaking-club-sessions.json', prefix: /^session-\d+-/ },
  { file: 'data/a2-speaking-club-sessions.json', prefix: /^a2-\d{2}-/ },
  { file: 'data/b1-b2-speaking-club-sessions.json', prefix: /^b1-b2-\d{2}-/ },
  { file: 'data/c1-c2-speaking-club-sessions.json', prefix: /^c1-c2-\d{2}-/ }
];

const STOP = new Set([
  'and', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'from',
  'vs', 'or', 'your', 'our', 'my', 'their', 'its', 'is', 'are', 'be', 'as', 'by'
]);

function words(text) {
  return new Set(
    (String(text).toLowerCase().match(/[a-z]+/g) || []).filter(word => word.length >= 3 && !STOP.has(word))
  );
}

let checked = 0;
const failures = [];

for (const level of LEVELS) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, level.file), 'utf8'));
  const sessions = Array.isArray(data) ? data : data.sessions;
  const seen = new Map();

  for (const session of sessions) {
    checked += 1;
    const label = `${level.file} #${session.number}`;

    if (!level.prefix.test(session.slug)) {
      failures.push(`${label}: slug "${session.slug}" does not start with the level prefix`);
    }

    const titleWords = words(session.title);
    const shared = [...words(session.slug)].filter(word => titleWords.has(word));
    if (shared.length === 0) {
      failures.push(`${label}: slug "${session.slug}" shares no word with title "${session.title}"`);
    }

    if (seen.has(session.slug)) {
      failures.push(`${label}: slug "${session.slug}" duplicates #${seen.get(session.slug)}`);
    }
    seen.set(session.slug, session.number);
  }
}

if (failures.length) {
  console.error(`❌ ${failures.length} session slug problem(s) across ${checked} sessions:\n`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`All ${checked} session slugs name their own session.`);
