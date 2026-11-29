#!/usr/bin/env node
'use strict';

/**
 * Builds level-calibrated speaking-club session pages from data/*-speaking-club-sessions.json.
 *
 * Every session is the same six rounds: ten core words, one discussion question,
 * three this-or-that choices, one real-life task, one forward-looking frame and a
 * takeaway. The data files hold only the topic content; the structure lives here.
 *
 *   node scripts/build_basic_speaking_club.js          # write pages and markdown
 *   node scripts/build_basic_speaking_club.js --check  # exit 1 if a page is out of date
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { stampHtml } = require('./lib/cms_stamp');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://cosylanguages.github.io/COSYevents';
const ROUND_MINUTES = [10, 10, 10, 15, 8, 5];

const LEVELS = [
  {
    key: 'A0-A1',
    roundMinutes: [12, 10, 8, 15, 8, 5],
    data: 'data/basic-speaking-club-sessions.json',
    out: 'sessions/basic-speaking-club',
    hub: 'basic-speaking-club',
    clubTag: 'Basic Speaking Club',
    levelLabel: 'Beginner (A0–A1)',
    levelRange: 'A0–A1',
    themeClass: 'theme-basic-speaking',
    decorator: '🌱',
    duration: '60 minutes',
    languages: '🇬🇧 English',
    hero: 'linear-gradient(135deg, #087A80, #0B4749)',
    defaultTopic: 'Everyday Life',
    wordLevel: 'A1',
    run: 'Show the model with one pair (2 min). Breakout rooms of 2 (5 min). Swap roles (5 min). One pair shares one sentence in the main room (3 min).',
    opinionChunks: 'I think… / For me… / It is good. / It is bad.',
    preferenceChunks: 'I prefer… / I like [A] more than [B]. / [A] is better for me.',
    roundTitles: [
      'Vocabulary + 10 core words',
      'Discussion + opinion chunks',
      'This or that + preference chunks',
      'Real-life mini-action',
      'Looking ahead',
      'Outro & takeaway'
    ],
    roundGoals: [
      'Recognise and say ten core words.',
      'Give one opinion.',
      'Choose between two options and say why.',
      'Complete a short real-life exchange.',
      'Say one simple plan.',
      'Keep one word and one small goal.'
    ],
    ladderHeaders: ['Function', 'A0', 'A0+', 'A1'],
    ladderRows: s => [
      ['Opinion', 'Good. Bad.', 'I think it is good.', s.model],
      ['Preference', 'This. That.', 'I prefer this one.', s.pref_example],
      ['Future', 'Tomorrow — home.', 'Tomorrow I will go home.', s.future.model]
    ]
  },
  {
    key: 'A2',
    roundMinutes: [10, 10, 10, 15, 8, 5],
    data: 'data/a2-speaking-club-sessions.json',
    out: 'sessions/a2-speaking-club',
    hub: 'a2-speaking-club',
    clubTag: 'A2 Speaking Club',
    levelLabel: 'Elementary (A2)',
    levelRange: 'A2',
    themeClass: 'theme-a2-speaking',
    decorator: '🌿',
    duration: '60 minutes',
    languages: '🇬🇧 English',
    hero: 'linear-gradient(135deg, #0F6E56, #064E4A)',
    defaultTopic: 'Everyday Life',
    wordLevel: 'A2',
    run: 'Show the model with one pair (2 min). Breakout rooms of 2 (5 min). Swap roles (5 min). Two pairs report one idea (3 min).',
    opinionChunks: 'In my opinion… / I think… because… / For me… / I agree because…',
    preferenceChunks: 'I would rather… / I prefer… because… / … is better for me because…',
    roundTitles: [
      'Vocabulary + 10 key words',
      'Discussion + opinion frames',
      'This or that + preference frames',
      'Real-life task',
      'Plans & predictions',
      'Outro & takeaway'
    ],
    roundGoals: [
      'Use ten key words in short sentences.',
      'Give an opinion with a reason.',
      'Compare two options and choose.',
      'Complete a practical everyday task.',
      'Talk about plans and predictions.',
      'Review one phrase and one next step.'
    ],
    ladderHeaders: ['Function', 'A2', 'A2+', 'B1'],
    ladderRows: s => [
      ['Opinion', 'I think…', 'I think… because…', s.model],
      ['Preference', 'I prefer…', 'I would rather… because…', s.pref_example],
      ['Future', 'I am going to…', 'I think I will…', s.future.model]
    ]
  },
  {
    key: 'B1-B2',
    roundMinutes: [8, 12, 10, 15, 8, 5],
    data: 'data/b1-b2-speaking-club-sessions.json',
    out: 'sessions/b1-b2-speaking-club',
    hub: 'b1-b2-speaking-club',
    clubTag: 'B1–B2 Speaking Club',
    levelLabel: 'Intermediate (B1–B2)',
    levelRange: 'B1–B2',
    themeClass: 'theme-b1-b2-speaking',
    decorator: '🚀',
    duration: '60 minutes',
    languages: '🇬🇧 English',
    hero: 'linear-gradient(135deg, #1e2f6b, #0F6E56)',
    defaultTopic: 'Culture & Society',
    wordLevel: 'B1',
    run: 'Model one exchange (2 min). Breakout rooms of 2–3 (5 min). Swap roles (5 min). Each group shares its decision (3 min).',
    opinionChunks: 'From my point of view… / It seems to me… / I would argue that… / I take your point, but…',
    preferenceChunks: 'I would opt for… / I lean towards… because… / … appeals to me because…',
    roundTitles: [
      'Vocabulary + 10 target words',
      'Discussion + hedging language',
      'Dilemma + stance frames',
      'Scenario task',
      'Speculation & projection',
      'Outro & takeaway'
    ],
    roundGoals: [
      'Use ten target words accurately.',
      'Develop an argument with hedging.',
      'Take a stance on a dilemma.',
      'Negotiate a realistic scenario.',
      'Speculate about causes and effects.',
      'Consolidate one structure and one correction.'
    ],
    ladderHeaders: ['Function', 'B1', 'B1+', 'B2'],
    ladderRows: s => [
      ['Opinion', 'I think…', 'It seems to me…', s.model],
      ['Preference', 'I prefer…', 'I would opt for…', s.pref_example],
      ['Future', 'It will probably…', 'It is likely that…', s.future.model]
    ]
  },
  {
    key: 'C1-C2',
    roundMinutes: [8, 12, 10, 15, 8, 5],
    data: 'data/c1-c2-speaking-club-sessions.json',
    out: 'sessions/c1-c2-speaking-club',
    hub: 'c1-c2-speaking-club',
    clubTag: 'C1–C2 Speaking Club',
    levelLabel: 'Advanced (C1–C2)',
    levelRange: 'C1–C2',
    themeClass: 'theme-c1-c2-speaking',
    decorator: '🧠',
    duration: '60 minutes',
    languages: '🇬🇧 English',
    hero: 'linear-gradient(135deg, #3b1f4d, #7A280B)',
    defaultTopic: 'Philosophy & Ethics',
    wordLevel: 'C1',
    run: 'Model one position (2 min). Breakout rooms of 2–3 (5 min). Swap roles (5 min). Hold a short whole-room debate (3 min).',
    opinionChunks: 'It is worth considering… / One could argue… / The way I see it… / That may be true up to a point, but…',
    preferenceChunks: 'I would favour… / I am inclined to… because… / On balance, … seems preferable because…',
    roundTitles: [
      'Vocabulary + 10 nuanced items',
      'Debate + rhetorical frames',
      'Position choice + concession',
      'Scenario / roleplay',
      'Projection & implications',
      'Outro & takeaway'
    ],
    roundGoals: [
      'Use ten nuanced items with precision.',
      'Build a structured argument.',
      'Defend a position and concede a point.',
      'Handle a complex scenario.',
      'Project consequences and implications.',
      'Refine register and repair one error.'
    ],
    ladderHeaders: ['Function', 'C1', 'C1+', 'C2'],
    ladderRows: s => [
      ['Opinion', 'I would argue…', 'It could be contended…', s.model],
      ['Preference', 'I favour…', 'On balance, I favour…', s.pref_example],
      ['Future', 'This may well…', 'The likely upshot is…', s.future.model]
    ]
  }
];


const ROUND_SKILLS = {
  'A0-A1': ['Notice & repeat', 'Say your opinion', 'Choose & say why', 'Mini-action roleplay', 'One simple plan', 'Reflect & self-check'],
  'A2': ['Words in context', 'Opinion with reason', 'Compare & choose', 'Everyday task', 'Plans & predictions', 'Reflect & self-check'],
  'B1-B2': ['Collocation & nuance', 'Argument with hedging', 'Dilemma & stance', 'Negotiation / mediation', 'Speculation & projection', 'Reflect & self-check'],
  'C1-C2': ['Nuance & register', 'Structured argument', 'Concession & rebuttal', 'Mediation / complex scenario', 'Implications & stance', 'Reflect & self-check']
};

const HOST_CARDS = {
  'A0-A1': '1. Say hello. 2. Read the words. 3. Ask the question. 4. Start the timer. 5. Say "two stars and a wish".',
  'A2': '1. Say hello. 2. Read the words. 3. Ask for a reason. 4. Start the timer. 5. Say "two stars and a wish".',
  'B1-B2': '1. Say hello. 2. Read the words. 3. Ask for a claim and a hedge. 4. Start the timer. 5. Say "two stars and a wish".',
  'C1-C2': '1. Say hello. 2. Read the items. 3. Ask for a claim, evidence and a concession. 4. Start the timer. 5. Say "two stars and a wish".'
};

const HOST_SCRIPTS = {
  'A0-A1': [
    'Read the ten words. Repeat each one. Then each person says one sentence with a word.',
    'Read the question and the model. 30 seconds to think. Each person answers. Then compare.',
    'Read the choice. Each person chooses and says why. Use the frame.',
    'put pairs in breakout rooms. A and B read the roles. Swap after 5 minutes. One pair shares one sentence.',
    'Read the prompts. Each person says one plan for next week.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'A2': [
    'Read the ten words and examples. Each person uses three words in a sentence.',
    'Read the question and model. 30 seconds to prepare. Each person gives an opinion with because.',
    'Read the choices. Each person chooses and gives one reason.',
    'put pairs in breakout rooms. Read the roles. Swap after 5 minutes. Two pairs report one idea.',
    'Read the prompts. Each person talks about a plan or prediction.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'B1-B2': [
    'Read the ten words and examples. Each person uses three words in a precise sentence.',
    'Read the question and model. Prepare one claim, one reason and one hedge.',
    'Read the dilemma. Each person takes a stance and concedes one point.',
    'put pairs or trios in breakout rooms. Read the roles. Swap after 5 minutes. Each group shares its decision.',
    'Read the prompts. Each person speculates about causes and effects.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'C1-C2': [
    'Read the ten items and examples. Each person uses three items with precision.',
    'Read the question and model. Prepare a claim, evidence and a concession.',
    'Read the position choice. Each person defends a position and concedes a point.',
    'put pairs or trios in breakout rooms. Read the roles. Swap after 5 minutes. Hold a short whole-room debate.',
    'Read the prompts. Each person projects consequences and implications.',
    'Do the self-check. Each person gives two stars and a wish.'
  ]
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function attr(str) {
  return esc(str).replace(/"/g, '&quot;');
}

function sayBtn(text) {
  return `<button class="say-btn" type="button" data-say="${attr(text)}" aria-label="Say: ${attr(text)}">🔊</button>`;
}

function sessionHeading(s) {
  return `Session ${s.number}: ${s.title}`;
}

function pageTitle(s, cfg) {
  return `${sessionHeading(s)} — ${cfg.clubTag} (${cfg.levelRange})`;
}

function roundHead(cfg, n, extra) {
  const title = cfg.roundTitles[n - 1];
  const skill = (ROUND_SKILLS[cfg.key] || [])[n - 1] || '';
  return `            <div class="card-head">
              <div>
                <h2>Round ${n} — ${esc(title)}${extra ? ': ' + esc(extra) : ''}</h2>
                <span class="card-skill">Skill focus: ${esc(skill)}</span>
              </div>
              <span class="card-time">${(cfg.roundMinutes || ROUND_MINUTES)[n - 1]} min</span>
            </div>`;
}

function round1(s, cfg) {
  const items = s.words.map(w => `              <div class="vocab-item">
                <span class="vocab-word">${esc(w[0])} ${sayBtn(w[0])}</span>
                <span class="vocab-cue">${esc(w[1])}</span>
                <span class="vocab-pron">${esc(w[2])}</span>
              </div>`).join('\n');
  return `          <section class="card">
${roundHead(cfg, 1)}
            <p>Meet the ten words. Tap 🔊 to hear each word, repeat it, then use it in a sentence with your partner.</p>
            <div class="vocab-grid">
${items}
            </div>
            <div class="question-card">
              <p><strong>Warm-up:</strong> ${esc(s.warmup)}</p>
            </div>
            <div class="frame-box">
              <strong>Say it:</strong> <code>${esc(s.say)}</code>
            </div>
          </section>`;
}

function round2(s, cfg) {
  return `          <section class="card">
${roundHead(cfg, 2)}
            <p>Think for 30 seconds, tell your partner, then three people share in the main room.</p>
            <div class="frame-box">
              <strong>Opinion frames:</strong> <code>${esc(cfg.opinionChunks)}</code>
            </div>
            <div class="question-card">
              <p><strong>Question:</strong> ${esc(s.question)} ${sayBtn(s.question)}</p>
              <p><strong>Model:</strong> ${esc(s.model)} ${sayBtn(s.model)}</p>
            </div>
            <p class="care-note"><strong>Care note:</strong> Personal stories are optional. You can pass or use a fictional example.</p>
          </section>`;
}

function round3(s, cfg) {
  const choices = s.choices.map(c => `              <li>${esc(c)}</li>`).join('\n');
  return `          <section class="card">
${roundHead(cfg, 3)}
            <p>Choose a side for each pair, then say your line with a reason.</p>
            <div class="frame-box">
              <strong>Preference frames:</strong> <code>${esc(cfg.preferenceChunks)}</code>
            </div>
            <ul>
${choices}
            </ul>
            <p><strong>Example:</strong> ${esc(s.pref_example)}</p>
${s.play ? `            <div class="question-card">
              <p><strong>Quick play:</strong> ${esc(s.play)}</p>
            </div>` : ''}
          </section>`;
}

function round4(s, cfg) {
  const frames = s.roleplay.frames.map(f => `              <li>${esc(f)}</li>`).join('\n');
  return `          <section class="card">
${roundHead(cfg, 4, s.roleplay.title)}
            <p>${esc(s.roleplay.scenario)}</p>
            <ul>
${frames}
            </ul>
            <p><strong>Host script:</strong> ${esc(cfg.run)}</p>
          </section>`;
}

function round5(s, cfg) {
  return `          <section class="card">
${roundHead(cfg, 5)}
            <div class="frame-box">
              <strong>Future frames:</strong> <code>${esc(s.future.chunks)}</code>
            </div>
            <div class="question-card">
              <p><strong>Prompts:</strong> ${esc(s.future.prompts)} ${sayBtn(s.future.prompts)}</p>
              <p><strong>Model:</strong> ${esc(s.future.model)} ${sayBtn(s.future.model)}</p>
            </div>
          </section>`;
}

function round6(s, cfg) {
  return `          <section class="card">
${roundHead(cfg, 6)}
            <p><strong>Wrap-up:</strong> ${esc(s.takeaway)}</p>
${Array.isArray(s.self_check) && s.self_check.length ? `            <div class="question-card">
              <p><strong>Self-check:</strong> tick the statements you can do.</p>
              <ul>
${s.self_check.map(x => `                <li>${esc(x)}</li>`).join('\n')}
              </ul>
            </div>` : ''}
            <div class="question-card">
              <p><strong>Exit ticket:</strong> write one word, one sentence and one question for next time.</p>
            </div>
            <p><strong>Host recap:</strong> ask each person for one sentence they are proud of. Type three good sentences in the chat. Then ask for one "we said / we can say" correction. Do not interrupt during the rounds.</p>
          </section>`;
}

function ladder(s, cfg) {
  const head = cfg.ladderHeaders.map(h => `<th>${esc(h)}</th>`).join('');
  const rows = cfg.ladderRows(s).map(r => `                <tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n');
  return `          <section class="card card-ladder">
            <div class="card-head">
              <h2>Helper sheet — the language ladder</h2>
              <span class="card-time">use the rung you are ready for</span>
            </div>
            <table class="ladder">
              <thead>
                <tr>${head}</tr>
              </thead>
              <tbody>
${rows}
              </tbody>
            </table>
            <p><strong>Choose your rung.</strong> Comfortable: ${esc(s.weaker)} Stretch: ${esc(s.stronger)}</p>
          </section>`;
}

function contentHtml(s, cfg) {
  const skills = (ROUND_SKILLS[cfg.key] || []).map((x, i) => `<li><strong>Round ${i + 1}:</strong> ${esc(x)}</li>`).join('');
  const script = (HOST_SCRIPTS[cfg.key] || []).map((x, i) => `<li><strong>Round ${i + 1}:</strong> ${esc(x)}</li>`).join('');
  return `        <details class="run-sheet">
          <summary>▶ Run this session without a teacher (click to open)</summary>
          <div class="run-sheet-body">
            <p><strong>Before you start.</strong> Choose a host and a timekeeper. Check your mic, camera (optional), chat and breakout rooms. Agree: English only, help each other, no interrupting, keep time, you can pass, share only what you are comfortable with. The host invites each person to speak, quieter voices first. Pair a more confident speaker with a quieter speaker, and rotate partners each round. The timekeeper gives a one-minute warning.</p>
            <p><strong>If you are online.</strong> Use breakout rooms of 2. Platforms: Zoom Breakout Rooms · Teams Rooms · Meet Breakout rooms. With 3 people, C observes and times, then swap. With 4, make two pairs. With 6–10, make 3–5 rooms of 2; the host visits one room and the timekeeper keeps the main timer. With 10+, split into two groups, each with a host and a timekeeper; compare one idea at the end. If you cannot create breakout rooms, use the main room: one pair speaks, the others listen and note one sentence, then swap. If you are alone, record a voice note or use the chat, then join another room. If your camera is off, type your answer in the chat or describe instead of showing. Vote in the poll or type A/B/C in the chat — do not move around. Camera optional; mute when not speaking. Type HOST in the chat if your room needs help. Do not record without everyone's consent. Use captions if available.</p>
            <p><strong>Repair kit.</strong> Use these when you get stuck: <em>Can you repeat that? · What does … mean? · How do you say …? · Can you speak more slowly? · I don't understand.</em></p>
            <p><strong>Round map and skills.</strong></p>
            <ul>${skills}</ul>
            <p><strong>Host script.</strong> The host reads the round goal, starts the timer, and brings everyone back. <strong>Grammar challenge:</strong> use the target structure at least twice in Round 2 or Round 5.</p>
            <ul>${script}</ul>
            <p><strong>At the end.</strong> Do the self-check. Then each person gives <strong>two stars and a wish</strong>: two things they did well and one thing they will try next time. Keep a notebook: one word, one sentence and one question for next time. Choose a different host for the next session.</p>
          </div>
        </details>

        <div class="frame-box host-card">
          <p><strong>Host card.</strong> ${esc(HOST_CARDS[cfg.key] || '')}</p>
          <p><strong>If you are stuck:</strong> "Can you repeat that?" · "What does … mean?" · "How do you say …?" · "I don't understand."</p>
          <p><strong>Online:</strong> pairs in rooms · 3 people = C times · vote in the chat. Personal stories are optional. Use captions; ask for repeats; use the chat if speaking is hard.</p>
        </div>

        <p class="session-lead">${esc(s.lead)}</p>

        <div class="frame-box session-meta">
          <p><strong>By the end:</strong> ${esc(s.can_do || '')}</p>
          <p><strong>Grammar focus (target):</strong> ${esc(s.grammar_focus || '')} — e.g. ${esc(s.grammar_example || '')} ${sayBtn(s.grammar_example || '')}</p>
          <p><strong>Pronunciation:</strong> ${esc(s.pronunciation || '')}</p>
        </div>

        <div class="card-grid">

${round1(s, cfg)}

${round2(s, cfg)}

${round3(s, cfg)}

${round4(s, cfg)}

${round5(s, cfg)}

${round6(s, cfg)}

${ladder(s, cfg)}

        </div>`;
}

function renderHtml(s, cfg, template) {
  const html = template
    .replace(/{{PAGE_TITLE}}/g, () => attr(pageTitle(s, cfg)))
    .replace(/{{CANONICAL_URL}}/g, () => `${SITE}/${cfg.out}/${s.slug}.html`)
    .replace(/{{DESCRIPTION}}/g, () => attr(`${sessionHeading(s)} — ${s.date}. ${cfg.clubTag} (${cfg.levelRange}) session with vocabulary, discussion questions and free materials.`))
    .replace(/{{TITLE}}/g, () => esc(sessionHeading(s)))
    .replace(/{{DATE}}/g, () => esc(s.date))
    .replace(/{{LEVEL}}/g, () => esc(cfg.levelLabel))
    .replace(/{{BREADCRUMB}}/g, () => esc(sessionHeading(s)))
    .replace(/{{CLUB_TAG}}/g, () => esc(cfg.clubTag))
    .replace(/{{DECORATOR}}/g, () => esc(cfg.decorator))
    .replace(/{{HERO}}/g, () => cfg.hero)
    .replace(/{{THEME_CLASS}}/g, () => cfg.themeClass)
    .replace(/{{HUB}}/g, () => cfg.hub)
    .replace(/{{CONTENT}}/g, () => contentHtml(s, cfg));
  return stampHtml(html).html;
}

function renderMarkdown(s, cfg) {
  const vocabulary = s.words.map(w => ({
    word: w[0],
    pos: w[3],
    definition: w[4],
    example: w[5],
    level: cfg.wordLevel,
    primary_theme: s.primary_theme || 'everyday-life',
    sub_theme: s.sub_theme || 'routines'
  }));

  const front = {
    title: sessionHeading(s),
    page_title: pageTitle(s, cfg),
    breadcrumbs_current: sessionHeading(s),
    club_tag: cfg.clubTag,
    date: s.date,
    theme_class: cfg.themeClass,
    decorator_icon: cfg.decorator,
    duration: cfg.duration,
    languages: cfg.languages,
    level: cfg.levelLabel,
    topic: s.topic || cfg.defaultTopic,
    vocabulary_theme: s.vocabulary_theme || s.title,
    description: s.lead,
    vocabulary,
    rounds: cfg.roundTitles.map((title, i) => ({
      round: i + 1,
      title,
      minutes: (cfg.roundMinutes || ROUND_MINUTES)[i],
      goal: cfg.roundGoals[i],
      frame: [s.say, cfg.opinionChunks, cfg.preferenceChunks, s.roleplay.frames[0], s.future.chunks, s.takeaway][i]
    })),
    mistakes: []
  };

  const wordRows = s.words
    .map(w => `| ${w[0]} | ${w[1]} | ${w[2]} |`)
    .join('\n');

  const ladderRows = cfg.ladderRows(s)
    .map(r => `| ${r.join(' | ')} |`)
    .join('\n');

  const body = `# ${sessionHeading(s)}

${s.lead}

**By the end:** ${s.can_do || ''}

**Grammar focus (target):** ${s.grammar_focus || ''} — e.g. ${s.grammar_example || ''}

**Pronunciation:** ${s.pronunciation || ''}

## Round 1 — ${cfg.roundTitles[0]} (${(cfg.roundMinutes || ROUND_MINUTES)[0]} min)

| Word | Picture cue | Say it |
|---|---|---|
${wordRows}

Warm-up: ${s.warmup}

Say it: ${s.say}

## Round 2 — ${cfg.roundTitles[1]} (${(cfg.roundMinutes || ROUND_MINUTES)[1]} min)

Frames: ${cfg.opinionChunks}

Question: ${s.question}

Model: ${s.model}

Care note: Personal stories are optional. You can pass or use a fictional example.

## Round 3 — ${cfg.roundTitles[2]} (${(cfg.roundMinutes || ROUND_MINUTES)[2]} min)

Frames: ${cfg.preferenceChunks}

${s.choices.map(c => `- ${c}`).join('\n')}

Example: ${s.pref_example}

Quick play: ${s.play || ''}

## Round 4 — ${cfg.roundTitles[3]}: ${s.roleplay.title} (${(cfg.roundMinutes || ROUND_MINUTES)[3]} min)

${s.roleplay.scenario}

${s.roleplay.frames.map(f => `- ${f}`).join('\n')}

Host script: ${cfg.run}

## Round 5 — ${cfg.roundTitles[4]} (${(cfg.roundMinutes || ROUND_MINUTES)[4]} min)

Frames: ${s.future.chunks}

Prompts: ${s.future.prompts}

Model: ${s.future.model}

## Round 6 — ${cfg.roundTitles[5]} (${(cfg.roundMinutes || ROUND_MINUTES)[5]} min)

${s.takeaway}

Self-check — tick the statements you can do:
${(s.self_check || []).map(x => `- ${x}`).join('\n')}

Exit ticket: write one word, one sentence and one question for next time.

Host recap: ask each person for one sentence they are proud of. Type three good sentences in the chat. Then ask for one "we said / we can say" correction. Do not interrupt during the rounds.

## Helper sheet — the language ladder

| ${cfg.ladderHeaders.join(' | ')} |
|---${cfg.ladderHeaders.slice(1).map(() => '|---').join('')}|
${ladderRows}

Weaker group: ${s.weaker} Stronger group: ${s.stronger}
`;

  return `---\n${yaml.dump(front, { lineWidth: -1, noRefs: true, forceQuotes: false })}---\n\n${body}`;
}

function build({ check = false } = {}) {
  const template = fs.readFileSync(path.join(ROOT, 'templates/basic-speaking-club-session.html'), 'utf8');
  const stale = [];
  let total = 0;

  for (const cfg of LEVELS) {
    const dataPath = path.join(ROOT, cfg.data);
    if (!fs.existsSync(dataPath)) continue;
    const sessions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    const outDir = path.join(ROOT, cfg.out);
    if (!check && !fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

    for (const s of sessions) {
      total++;
      const htmlPath = path.join(outDir, `${s.slug}.html`);
      const mdPath = path.join(outDir, `${s.slug}.md`);
      const html = renderHtml(s, cfg, template);
      const md = renderMarkdown(s, cfg);

      for (const [file, next] of [[htmlPath, html], [mdPath, md]]) {
        const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
        if (current === next) continue;
        if (check) {
          stale.push(path.relative(ROOT, file));
        } else {
          fs.writeFileSync(file, next, 'utf8');
          console.log(`[written] ${path.relative(ROOT, file)}`);
        }
      }
    }
  }

  if (check && stale.length) {
    console.error(`Out of date (${stale.length}):`);
    stale.forEach(f => console.error(`  ${f}`));
    process.exit(1);
  }
  if (check) console.log(`All ${total} speaking-club sessions are up to date.`);
}

if (require.main === module) {
  build({ check: process.argv.includes('--check') });
}

module.exports = { build, renderHtml, renderMarkdown, LEVELS };
