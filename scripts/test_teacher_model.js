/**
 * scripts/test_teacher_model.js
 * Guards the delivery model: only the A0–A1 Basic Speaking Club runs without a
 * teacher. A2, B1–B2 and C1–C2 are teacher-led, and no other club may claim
 * self-run delivery.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const SELF_RUN = {
  dir: 'sessions/basic-speaking-club',
  hub: 'basic-speaking-club.html',
  hubFormat: 'Self-run · max 10 people'
};

const TEACHER_LED = [
  { dir: 'sessions/a2-speaking-club', hub: 'a2-speaking-club.html' },
  { dir: 'sessions/b1-b2-speaking-club', hub: 'b1-b2-speaking-club.html' },
  { dir: 'sessions/c1-c2-speaking-club', hub: 'c1-c2-speaking-club.html' }
];

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function decks(dir) {
  return fs.readdirSync(path.join(ROOT, dir))
    .filter(name => name.endsWith('.html'))
    .map(name => `${dir}/${name}`)
    .filter(file => !/<meta[^>]+http-equiv=["']refresh["']/i.test(read(file)));
}

let checks = 0;
function expect(condition, message) {
  checks += 1;
  assert.ok(condition, message);
}

console.log('Testing the teacher-led vs self-run delivery model...\n');

console.log('Test 1: A0–A1 decks are self-run');
for (const file of decks(SELF_RUN.dir)) {
  const html = read(file);
  expect(html.includes('Run this session without a teacher'), `${file} must offer the self-run panel`);
  expect(html.includes('<strong>Format:</strong> Self-run'), `${file} must state Format: Self-run`);
  expect(!html.includes('Session plan for the teacher'), `${file} must not be presented as a teacher plan`);
}
console.log(`PASS: ${decks(SELF_RUN.dir).length} A0–A1 decks are self-run.\n`);

console.log('Test 2: A2, B1–B2 and C1–C2 decks are teacher-led');
for (const { dir } of TEACHER_LED) {
  const files = decks(dir);
  expect(files.length > 0, `${dir} must contain decks`);
  for (const file of files) {
    const html = read(file);
    expect(!html.includes('without a teacher'), `${file} must not claim it runs without a teacher`);
    expect(!html.includes('Host card'), `${file} must use Teacher card, not Host card`);
    expect(html.includes('Session plan for the teacher'), `${file} must offer the teacher plan panel`);
    expect(html.includes('<strong>Format:</strong> Teacher-led'), `${file} must state Format: Teacher-led`);
  }
  console.log(`  ${dir}: ${files.length} decks teacher-led`);
}
console.log('PASS: all non-basic level decks are teacher-led.\n');

console.log('Test 3: Hubs match the model');
const selfHub = read(SELF_RUN.hub);
expect(selfHub.includes(SELF_RUN.hubFormat), `${SELF_RUN.hub} must state "${SELF_RUN.hubFormat}"`);
expect(selfHub.includes('Run it yourself'), `${SELF_RUN.hub} must keep the self-run guidance`);
for (const { hub } of TEACHER_LED) {
  const html = read(hub);
  expect(html.includes('Teacher-led · max 10 people'), `${hub} must state "Teacher-led · max 10 people"`);
  expect(!html.includes('Run it yourself'), `${hub} must not offer "Run it yourself"`);
  expect(!html.includes('No teacher?'), `${hub} must not ask "No teacher?"`);
}
console.log('PASS: all four level hubs state their delivery model.\n');

console.log('Test 4: no other club claims self-run delivery');
const otherDirs = fs.readdirSync(path.join(ROOT, 'sessions')).filter(name => {
  const full = path.join(ROOT, 'sessions', name);
  return fs.statSync(full).isDirectory() && ![
    'basic-speaking-club', 'a2-speaking-club', 'b1-b2-speaking-club', 'c1-c2-speaking-club'
  ].includes(name);
});
for (const dir of otherDirs) {
  for (const file of decks(`sessions/${dir}`)) {
    const html = read(file);
    expect(!html.includes('without a teacher'), `${file} must not claim it runs without a teacher`);
  }
}
console.log(`PASS: ${otherDirs.length} other club folders make no self-run claim.\n`);

console.log(`All teacher-model checks passed (${checks} assertions).`);
