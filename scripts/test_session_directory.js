/**
 * Automated test suite for SessionDirectory filtering logic:
 * - Level filtering (A1, A2, B1, B2, C1-C2, Unspecified)
 * - Event type menu filtering: Speaking Clubs, Cinema, Karaoke, Long Reads, Games
 * - Speaking club sub-selector filtering
 * - Combined filters
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const sessions = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/sessions.json'), 'utf8'));

console.log('Testing session directory filter logic...');
console.log('Total catalog entries:', sessions.length);

function filterSessions(data, { searchQuery = '', selectedLang = 'ALL', selectedType = 'ALL', selectedSpeakingClub = 'ALL', selectedLevel = null, wishlistOnly = false, savedHrefs = new Set() } = {}) {
  return data.filter(session => {
    if (wishlistOnly && !savedHrefs.has(session.href)) {
      return false;
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = session.title && session.title.toLowerCase().includes(q);
      const matchClub = session.club && session.club.toLowerCase().includes(q);
      if (!matchTitle && !matchClub) return false;
    }

    if (selectedType !== 'ALL') {
      if (session.format !== selectedType) return false;

      if (selectedType === 'Speaking Club' && selectedSpeakingClub !== 'ALL') {
        if (session.club !== selectedSpeakingClub) return false;
      }
    }

    if (selectedLang !== 'ALL') {
      if (session.lang !== selectedLang) return false;
    }

    if (selectedLevel !== null) {
      const sessionLevels = session.level
        ? String(session.level).match(/\b(A1|A1|A2|B1|B2|C1|C2)\b/g) || []
        : [];
      if (selectedLevel === 'UNSPECIFIED') {
        if (sessionLevels.length > 0) return false;
      } else if (selectedLevel === 'A1') {
        if (!sessionLevels.some(l => l === 'A1' || l === 'A1')) return false;
      } else if (selectedLevel === 'C1-C2') {
        if (!sessionLevels.some(l => l === 'C1' || l === 'C2')) return false;
      } else if (Array.isArray(selectedLevel)) {
        if (!sessionLevels.some(level => selectedLevel.includes(level))) return false;
      } else {
        if (!sessionLevels.includes(selectedLevel)) return false;
      }
    }

    return true;
  });
}

// 1. Test Event Types
const allTypes = filterSessions(sessions, { selectedType: 'ALL' });
assert.strictEqual(allTypes.length, sessions.length, 'All types should return all sessions');

const speakingClubs = filterSessions(sessions, { selectedType: 'Speaking Club' });
assert.strictEqual(speakingClubs.length, sessions.filter(s => s.format === 'Speaking Club').length, 'Speaking Club count mismatch');
assert.ok(speakingClubs.every(s => s.format === 'Speaking Club'), 'Every item must be Speaking Club');

const cinema = filterSessions(sessions, { selectedType: 'Cinema Club' });
assert.strictEqual(cinema.length, sessions.filter(s => s.format === 'Cinema Club').length, 'Cinema Club count mismatch');
assert.ok(cinema.every(s => s.format === 'Cinema Club'), 'Every item must be Cinema Club');

const karaoke = filterSessions(sessions, { selectedType: 'Karaoke Club' });
assert.strictEqual(karaoke.length, sessions.filter(s => s.format === 'Karaoke Club').length, 'Karaoke Club count mismatch');
assert.ok(karaoke.every(s => s.format === 'Karaoke Club'), 'Every item must be Karaoke Club');

const longReads = filterSessions(sessions, { selectedType: 'Long Read' });
assert.strictEqual(longReads.length, sessions.filter(s => s.format === 'Long Read').length, 'Long Read count mismatch');
assert.ok(longReads.every(s => s.format === 'Long Read'), 'Every item must be Long Read');

const games = filterSessions(sessions, { selectedType: 'Games' });
assert.strictEqual(games.length, sessions.filter(s => s.format === 'Games').length, 'Games count mismatch');
assert.ok(games.every(s => s.format === 'Games'), 'Every item must be Games');

// 2. Test Speaking Club Sub-selection
const scienceClub = filterSessions(sessions, { selectedType: 'Speaking Club', selectedSpeakingClub: 'Keeping Up with Science' });
assert.strictEqual(scienceClub.length, sessions.filter(s => s.format === 'Speaking Club' && s.club === 'Keeping Up with Science').length, 'Keeping Up with Science count mismatch');
assert.ok(scienceClub.every(s => s.club === 'Keeping Up with Science'), 'Every item must be Keeping Up with Science');

const wonderClub = filterSessions(sessions, { selectedType: 'Speaking Club', selectedSpeakingClub: "I Couldn't Help But Wonder" });
assert.strictEqual(wonderClub.length, sessions.filter(s => s.format === 'Speaking Club' && s.club === "I Couldn't Help But Wonder").length, "I Couldn't Help But Wonder count mismatch");

// 3. Test Level Filtering
const a1Sessions = filterSessions(sessions, { selectedLevel: 'A1' });
assert.ok(a1Sessions.length > 0, 'A1 should have sessions');
assert.ok(a1Sessions.every(s => /\b(A1|A1)\b/.test(s.level)), 'A1 level regex check');

const a2 = filterSessions(sessions, { selectedLevel: 'A2' });
assert.ok(a2.length > 0, 'A2 should have sessions');
assert.ok(a2.every(s => /\bA2\b/.test(s.level)), 'A2 level regex check');

const b1 = filterSessions(sessions, { selectedLevel: 'B1' });
assert.ok(b1.length > 0, 'B1 should have sessions');
assert.ok(b1.every(s => /\bB1\b/.test(s.level)), 'B1 level regex check');

const b2 = filterSessions(sessions, { selectedLevel: 'B2' });
assert.ok(b2.length > 0, 'B2 should have sessions');
assert.ok(b2.every(s => /\bB2\b/.test(s.level)), 'B2 level regex check');

const c1c2 = filterSessions(sessions, { selectedLevel: 'C1-C2' });
assert.ok(c1c2.length > 0, 'C1-C2 should have sessions');
assert.ok(c1c2.every(s => /\b(C1|C2)\b/.test(s.level)), 'C1-C2 level regex check');

// 4. Test Combinations: Games + Level
const gamesA2 = filterSessions(sessions, { selectedType: 'Games', selectedLevel: 'A2' });
assert.strictEqual(gamesA2.length, sessions.filter(s => s.format === 'Games' && /\bA2\b/.test(s.level)).length, 'Games with A2 level mismatch');

// Speaking Club + Wonder + B1
const wonderB1 = filterSessions(sessions, { selectedType: 'Speaking Club', selectedSpeakingClub: "I Couldn't Help But Wonder", selectedLevel: 'B1' });
assert.ok(wonderB1.length > 0, 'Wonder club with B1 level mismatch');
assert.ok(wonderB1.every(s => s.club === "I Couldn't Help But Wonder" && /\bB1\b/.test(s.level)));

// 5. Test URL param parsing and serialization simulation
function parseUrlParams(queryString) {
  const params = new URLSearchParams(queryString);
  const state = {
    searchQuery: params.get('q') ? params.get('q').trim().toLowerCase() : '',
    selectedType: params.get('format') || 'ALL',
    selectedSpeakingClub: params.get('club') || 'ALL',
    selectedLang: params.get('lang') || 'ALL',
    selectedLevel: params.has('level') && params.get('level') !== 'ALL' ? params.get('level') : null,
    wishlistOnly: params.get('saved') === 'true'
  };
  return state;
}

const parsedState = parseUrlParams('?format=Speaking+Club&club=Keeping+Up+with+Science&level=B2');
assert.strictEqual(parsedState.selectedType, 'Speaking Club');
assert.strictEqual(parsedState.selectedSpeakingClub, 'Keeping Up with Science');
assert.strictEqual(parsedState.selectedLevel, 'B2');

const scienceB2 = filterSessions(sessions, parsedState);
assert.ok(scienceB2.length > 0);
assert.ok(scienceB2.every(s => s.club === 'Keeping Up with Science' && /\bB2\b/.test(s.level)));

// 6. Scoped directories: each event page embeds the directory pinned to one format.
// A scoped directory must never show another format, even if the URL asks for one.
// Hubs that embed the scoped widget. Cinema Club keeps its hand-curated card
// grid instead, so it is covered by the data-level assertions below only.
const SCOPES = {
  'Speaking Club': 'speaking-clubs/index.html',
  'Karaoke Club': 'karaoke-club.html',
  'Games': 'game-evenings.html',
  'Long Read': 'long-reads.html'
};
const FORMATS = ['Speaking Club', 'Karaoke Club', 'Cinema Club', 'Games', 'Long Read'];

const fs2 = require('fs');
const path2 = require('path');

for (const format of FORMATS) {
  const scoped = filterSessions(sessions, { selectedType: format });
  assert.ok(scoped.length > 0, `Scoped "${format}" should have sessions`);
  assert.ok(
    scoped.every(s => s.format === format),
    `Scoped "${format}" must only contain ${format} sessions`
  );
}

for (const [format, page] of Object.entries(SCOPES)) {
  // The page must declare its scope so the type filter can be hidden.
  const html = fs2.readFileSync(path2.join(__dirname, '..', page), 'utf8');
  assert.ok(
    html.includes(`data-format="${format}"`),
    `${page} must embed a scoped session directory (data-format="${format}")`
  );
  assert.ok(
    html.includes('session-directory.js'),
    `${page} must load session-directory.js`
  );
}

// Scoped pages pin the format regardless of the URL parameter.
function scopeState(scopedFormat, queryString) {
  const params = new URLSearchParams(queryString);
  return {
    searchQuery: '',
    selectedType: scopedFormat || params.get('format') || 'ALL',
    selectedSpeakingClub: 'ALL',
    selectedLang: 'ALL',
    selectedLevel: null,
    wishlistOnly: false
  };
}

const pinned = scopeState('Karaoke Club', '?format=Speaking+Club');
assert.strictEqual(pinned.selectedType, 'Karaoke Club', 'URL must not widen a scoped directory');
assert.ok(
  filterSessions(sessions, pinned).every(s => s.format === 'Karaoke Club'),
  'Scoped karaoke must stay karaoke even with a format param'
);

// browse.html is the only page that lists all 705 sessions, and it fills itself
// from JavaScript. Its <noscript> list of club hubs is therefore hand-written,
// and a new club would silently leave scripting-off readers with no way in.
const browseHtml = fs.readFileSync(path.join(__dirname, '../browse.html'), 'utf8');
const noscript = (browseHtml.match(/<noscript>([\s\S]*?)<\/noscript>/i) || [])[1] || '';
const clubDirs = new Set(
  sessions
    .map(s => (s.href || '').match(/^sessions\/([^/]+)\//))
    .filter(Boolean)
    .map(m => m[1])
);
const hubFor = (dir) => {
  const asFile = `${dir}.html`;
  const asIndex = `${dir}/index.html`;
  const root = path.join(__dirname, '..');
  if (fs.existsSync(path.join(root, asFile))) return asFile;
  if (fs.existsSync(path.join(root, asIndex))) return asIndex;
  return null;
};
const hubs = [...clubDirs].map(hubFor).filter(Boolean);
const missingHubs = hubs.filter(hub => !noscript.includes(`href="${hub}"`));
assert.deepStrictEqual(
  missingHubs,
  [],
  `browse.html noscript list must name every club hub; missing: ${missingHubs.join(', ')}`
);

console.log('✅ All session directory filter tests passed successfully!');
