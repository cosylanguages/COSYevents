#!/usr/bin/env node
'use strict';
/**
 * Renders the Past Events Archive grid from shared/calendar-data/past-events.json.
 *
 * The page had three hand-written cards while the archive file held eighteen
 * sessions, so the search box searched almost nothing. Cards carry a
 * data-cms-id keyed by event id rather than the positional keys the stamper
 * would assign, so adding a session never renumbers the others.
 *
 *   node scripts/build_past_events.js          write the page
 *   node scripts/build_past_events.js --check  exit 1 when the page is stale
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'past-events', 'index.html');
const DATA = path.join(ROOT, 'shared', 'calendar-data', 'past-events.json');
const SITE = 'https://cosylanguages.github.io/COSYevents';
const START = '<!-- cosy-archive:start -->';
const END = '<!-- cosy-archive:end -->';
const MAX_DESCRIPTION = 180;

const TYPES = {
  'speaking-club': { label: 'Speaking Club', badge: 'badge-speaking-club', action: '📄 Access Discussion Deck' },
  'cinema-night': { label: 'Cinema Night', badge: 'badge-cinema-night', action: '🎬 Access Film Guide' },
  'special-event': { label: 'Special Event', badge: 'badge-special-event', action: '📄 Session Materials' }
};

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function relative(url) {
  return url.startsWith(SITE + '/') ? '../' + url.slice(SITE.length + 1) : url;
}

function trim(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  const cut = clean.slice(0, MAX_DESCRIPTION);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

function card(event) {
  const type = TYPES[event.type] || TYPES['special-event'];
  const id = esc(event.id);
  const actions = [
    `            <a href="${esc(relative(event.materials))}" class="btn-outline">${type.action}</a>`
  ];
  if (event.manuals) {
    actions.push(`            <a href="${esc(event.manuals)}" target="_blank" rel="noopener" class="btn-outline">📖 Related COSYmanuals</a>`);
  }
  return `        <div class="event-card-item">
          <div class="event-meta-header">
            <span class="type-pill ${type.badge}">${type.label}</span>
            <div class="lang-level-pills">
              <span class="pill-sm">${esc(event.language)}</span>
              <span class="pill-sm">${esc(event.level)}</span>
            </div>
          </div>
          <h3 data-cms-id="h3-${id}" class="event-card-title">${esc(event.title)}</h3>
          <div class="event-datetime-info">📅 ${esc(event.date)}</div>
          <p data-cms-id="p-${id}" class="event-card-desc">${esc(trim(event.description))}</p>
          <div class="event-card-actions">
${actions.join('\n')}
          </div>
        </div>`;
}

function render(events) {
  const sorted = events.slice().sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1));
  return sorted.map(card).join('\n\n');
}

function main() {
  const check = process.argv.includes('--check');
  const events = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  const seen = new Set();
  for (const event of events) {
    if (!event.id) throw new Error(`Event without id: ${event.title}`);
    if (seen.has(event.id)) throw new Error(`Duplicate event id ${event.id}: cms keys would collide`);
    seen.add(event.id);
  }
  const page = fs.readFileSync(PAGE, 'utf8');
  const pattern = new RegExp(`${START}[\\s\\S]*?${END}`);
  if (!pattern.test(page)) {
    console.error('past-events/index.html has no archive markers; cannot render cards');
    process.exit(1);
  }
  const updated = page.replace(pattern, () => `${START}\n${render(events)}\n        ${END}`);
  if (check) {
    if (updated !== page) {
      console.error('Past events archive is out of date: run node scripts/build_past_events.js');
      process.exit(1);
    }
    console.log(`Past events archive is up to date (${events.length} sessions).`);
    return;
  }
  if (updated !== page) fs.writeFileSync(PAGE, updated);
  console.log(`Wrote ${events.length} archive cards.`);
}

if (require.main === module) main();
module.exports = { render, card };
