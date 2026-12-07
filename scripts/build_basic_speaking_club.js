#!/usr/bin/env node
'use strict';

/**
 * Builds level-calibrated speaking-club session pages from data/*-speaking-club-sessions.json.
 *
 * Every session is the same six rounds: ten core words, one discussion question,
 * three this-or-that choices, one real-life task, one forward-looking frame and a
 * takeaway. All six rounds calibrate their prompts by level. The data files hold
 * only the topic content; the structure lives here.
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
    key: 'A1',
    roundMinutes: [12, 10, 8, 15, 8, 5],
    data: 'data/basic-speaking-club-sessions.json',
    out: 'sessions/basic-speaking-club',
    hub: 'basic-speaking-club',
    clubTag: 'Basic Speaking Club',
    clubLabel: 'Basic Speaking Club (A1)',
    levelLabel: 'Beginner (A1)',
    levelRange: 'A1',
    teacherLed: false,
    themeClass: 'theme-basic-speaking',
    decorator: '🌱',
    duration: '60 minutes',
    languages: 'English',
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
    ladderHeaders: ['Function', 'A1', 'A1+', 'A1'],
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
    clubLabel: 'A2 Speaking Club',
    levelLabel: 'Elementary (A2)',
    levelRange: 'A2',
    teacherLed: true,
    themeClass: 'theme-a2-speaking',
    decorator: '🌿',
    duration: '60 minutes',
    languages: 'English',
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
    clubLabel: 'B1–B2 Speaking Club',
    levelLabel: 'Intermediate (B1–B2)',
    levelRange: 'B1–B2',
    teacherLed: true,
    themeClass: 'theme-b1-b2-speaking',
    decorator: '🚀',
    duration: '60 minutes',
    languages: 'English',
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
    clubLabel: 'C1–C2 Speaking Club',
    levelLabel: 'Advanced (C1–C2)',
    levelRange: 'C1–C2',
    teacherLed: true,
    themeClass: 'theme-c1-c2-speaking',
    decorator: '🧠',
    duration: '60 minutes',
    languages: 'English',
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
  'A1': ['Notice & repeat', 'Say your opinion', 'Choose & say why', 'Mini-action roleplay', 'One simple plan', 'Reflect & self-check'],
  'A2': ['Words in context', 'Opinion with reason', 'Compare & choose', 'Everyday task', 'Plans & predictions', 'Reflect & self-check'],
  'B1-B2': ['Collocation & nuance', 'Argument with hedging', 'Dilemma & stance', 'Negotiation / mediation', 'Speculation & projection', 'Reflect & self-check'],
  'C1-C2': ['Nuance & register', 'Structured argument', 'Concession & rebuttal', 'Mediation / complex scenario', 'Implications & stance', 'Reflect & self-check']
};

const HOST_CARDS = {
  'A1': '1. Say hello. 2. Read the words. 3. Ask the question. 4. Start the timer. 5. Say "two stars and a wish".',
  'A2': '1. Say hello. 2. Read the words. 3. Ask for a reason. 4. Start the timer. 5. Say "two stars and a wish".',
  'B1-B2': '1. Say hello. 2. Read the words. 3. Ask for a claim and a hedge. 4. Start the timer. 5. Say "two stars and a wish".',
  'C1-C2': '1. Say hello. 2. Read the items. 3. Ask for a claim, evidence and a concession. 4. Start the timer. 5. Say "two stars and a wish".'
};

const HOST_SCRIPTS = {
  'A1': [
    'Read the ten words. Repeat each one. Then each person says one sentence with a word.',
    'Read the question and the model. 30 seconds to think. Each person answers. Then compare.',
    'Read the choice. Each person chooses and says why. Use the frame.',
    'Put pairs in breakout rooms. A and B read the roles. Swap after 5 minutes. One pair shares one sentence.',
    'Read the prompts. Each person says one plan for next week.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'A2': [
    'Read the ten words and examples. Each person uses three words in a sentence.',
    'Read the question and model. 30 seconds to prepare. Each person gives an opinion with because.',
    'Read the choices. Each person chooses and gives one reason.',
    'Put pairs in breakout rooms. Read the roles. Swap after 5 minutes. Two pairs report one idea.',
    'Read the prompts. Each person talks about a plan or prediction.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'B1-B2': [
    'Read the ten words and examples. Each person uses three words in a precise sentence.',
    'Read the question and model. Prepare one claim, one reason and one hedge.',
    'Read the dilemma. Each person takes a stance and concedes one point.',
    'Put pairs or trios in breakout rooms. Read the roles. Swap after 5 minutes. Each group shares its decision.',
    'Read the prompts. Each person speculates about causes and effects.',
    'Do the self-check. Each person gives two stars and a wish.'
  ],
  'C1-C2': [
    'Read the ten items and examples. Each person uses three items with precision.',
    'Read the question and model. Prepare a claim, evidence and a concession.',
    'Read the position choice. Each person defends a position and concedes a point.',
    'Put pairs or trios in breakout rooms. Read the roles. Swap after 5 minutes. Hold a short whole-room debate.',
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
  return `<button class="say-btn" type="button" data-say="${attr(text)}" aria-label="Say: ${attr(text)}">▸</button>`;
}

function sessionHeading(s) {
  return `Session ${s.number}: ${s.title}`;
}

function pageTitle(s, cfg) {
  return `${sessionHeading(s)} — ${cfg.clubLabel}`;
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

const SYNONYM_PAIRS = {
  'B1-B2': [
    ['help', 'assist', 'hinder'], ['think', 'believe', 'doubt'], ['need', 'require', 'have'],
    ['get', 'obtain', 'lose'], ['use', 'employ', 'waste'], ['show', 'demonstrate', 'hide'],
    ['important', 'crucial', 'trivial'], ['problem', 'issue', 'solution'],
    ['choose', 'select', 'reject'], ['start', 'begin', 'finish'], ['say', 'state', 'withhold'],
    ['change', 'alter', 'preserve'], ['difficult', 'challenging', 'easy'],
    ['many', 'numerous', 'few'], ['often', 'frequently', 'rarely'],
    ['really', 'genuinely', 'barely']
  ],
  'C1-C2': [
    ['help', 'facilitate', 'obstruct'], ['think', 'contend', 'dismiss'],
    ['need', 'necessitate', 'forgo'], ['get', 'acquire', 'forfeit'],
    ['use', 'utilise', 'squander'], ['show', 'illustrate', 'conceal'],
    ['important', 'pivotal', 'inconsequential'], ['problem', 'predicament', 'solution'],
    ['choose', 'opt for', 'repudiate'], ['start', 'initiate', 'terminate'],
    ['say', 'assert', 'suppress'], ['change', 'transform', 'perpetuate'],
    ['difficult', 'formidable', 'effortless'], ['many', 'a multiplicity of', 'a dearth of'],
    ['often', 'with frequency', 'infrequently'], ['really', 'veritably', 'scarcely']
  ]
};

function themeName(s) {
  return s.vocabulary_theme || s.title;
}

function themeLower(s) {
  return themeName(s).toLowerCase();
}

function splitQuestions(text) {
  return String(text || '')
    .split(/\?+/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => `${part}?`);
}

function roundItems(s, cfg, n) {
  const words = s.words.map(w => w[0]);
  const defs = s.words.map(w => w[4]);
  const examples = s.words.map(w => w[5]);
  const theme = themeName(s);
  const lower = themeLower(s);
  const w = i => words[i % words.length];
  const d = i => defs[i % defs.length];
  const ex = i => examples[i % examples.length];
  const exq = i => examples[i % examples.length].replace(/[.?!]$/, '');
  const question = String(s.question || '').replace(/[?.!]+$/, '');
  const mq = String(s.model || '').replace(/\.$/, '');
  const roleTitle = s.roleplay && s.roleplay.title ? s.roleplay.title : lower;
  const roleScenario = s.roleplay && s.roleplay.scenario ? s.roleplay.scenario : s.question;
  const roleScenarioQuote = String(roleScenario).replace(/\.$/, '');
  if (n === 1) {
    if (cfg.key === 'A1') {
      return [
        { main: `Say “${w(0)}”. Say “${w(1)}”. Which one do you like more?`, personal: `Why?` },
        { main: `Use “${w(2)}” in one short sentence. Then use “${w(3)}” in one short sentence.`, personal: `Which sentence was easier?` },
        { main: `Explain “${w(4)}” with three words. Your partner guesses the word. Then do “${w(5)}”.`, personal: `Which word was harder to guess?` },
        { main: `Read: “${exq(6)}”. Which word is it: “${w(6)}” or “${w(8)}”?`, personal: `Which word is in “${exq(8)}”?` },
        { main: `Choose “${w(7)}” or “${w(9)}” for “${roleTitle}”. Say it in a short sentence.`, personal: `Which word will you use today?` }
      ];
    }
    if (cfg.key === 'A2') {
      return [
        { main: `Which pair is easier to confuse: “${w(0)}” / “${w(1)}” or “${w(2)}” / “${w(3)}”? Use the definitions to explain.`, personal: `Which pair would you use in “${roleTitle}”?` },
        { main: `Use “${w(4)}” and “${w(5)}” in one sentence about “${question}”.`, personal: `Which word was easier to use?` },
        { main: `Explain “${w(6)}” in two simple sentences. Do not say the word. Then do “${w(7)}”.`, personal: `Which word was easier to explain?` },
        { main: `Which example sounds more natural: “${ex(8)}” for “${w(8)}” or “${ex(9)}” for “${w(9)}”? Why?`, personal: `Which example can you use this week?` },
        { main: `Choose two words for “${roleScenarioQuote}”. Say why each one matters.`, personal: `Which word will you use first?` }
      ];
    }
    if (cfg.key === 'C1-C2') {
      return [
        { main: `Which of “${w(0)}” and “${w(1)}” is more ideologically loaded in “${theme}”? Use the definitions to justify your choice.`, personal: `Which term would you avoid in a formal policy text, and why?` },
        { main: `Put “${w(2)}” and “${w(3)}” into a sentence that could appear in a policy debate about “${question}”. Which word carries more rhetorical weight?`, personal: `What would an opponent say about your sentence?` },
        { main: `Define “${w(4)}” without using its root or synonyms. Your partner guesses. Then do the same with “${w(5)}”.`, personal: `Which definition was more precise?` },
        { main: `The examples are “${ex(6)}” for “${w(6)}” and “${ex(8)}” for “${w(8)}”. Which register do they belong to, and how would you rewrite one for a formal audience?`, personal: `Which example would persuade a sceptical reader?` },
        { main: `Choose “${w(7)}” or “${w(9)}” as the most persuasive word for “${roleScenarioQuote}”. Justify your choice.`, personal: `Which word would you cut first?` }
      ];
    }
    return [
      { main: `In “${theme}”, do “${w(0)}” and “${w(1)}” belong in the same category? Use the definitions (“${d(0)}” / “${d(1)}”) to explain your answer.`, personal: `Which of the two would you use first in “${roleTitle}”?` },
      { main: `Put “${w(2)}” and “${w(3)}” into one sentence about “${question}”. Then say which word does more work.`, personal: `Which word is easier to pronounce: “${w(2)}” or “${w(3)}”?` },
      { main: `Explain “${w(4)}” without saying the word. Your partner guesses. Then do the same with “${w(5)}”.`, personal: `Which definition was harder to explain: “${w(4)}” or “${w(5)}”? Why?` },
      { main: `The examples are “${ex(6)}” for “${w(6)}” and “${ex(8)}” for “${w(8)}”. Which one sounds more like real speech? Replace “${w(7)}” with “${w(9)}” in one of them and say what changes.`, personal: `What picture or memory helps you remember “${w(6)}”?` },
      { main: `Choose three words from today that you would need in “${roleScenarioQuote}”. Say why each one matters.`, personal: `Which word from the ten would you like to use more confidently?` }
    ];
  }
  if (n === 2) {
    if (cfg.key === 'A1') {
      return [
        { main: `${s.question} Use one word from today. Then say which word.`, personal: `Why did you choose it?` },
        { main: `Read the model answer aloud. Then change one word.`, personal: `Which word did you change?` },
        { main: `Do you agree with the model answer? Say yes or no. Then say why.`, personal: `Which word helped you say why?` },
        { main: `Say two sentences about “${theme}”. Use “${w(7)}” and “${w(8)}”.`, personal: `Were your sentences real or invented?` },
        { main: `Which word is most important for “${theme}”: “${w(9)}” or “${w(0)}”? Say why.`, personal: `Which word will you use again?` }
      ];
    }
    if (cfg.key === 'A2') {
      return [
        { main: `${s.question} Use “${w(0)}” and “${w(1)}” in your answer.`, personal: `Which word helped you answer?` },
        { main: `The model answer is “${mq}”. Replace one word with “${w(2)}”. Does the meaning change?`, personal: `Which version sounds better?` },
        { main: `Some people say “${mq}”. Use “${w(3)}” or “${w(4)}” to agree or disagree.`, personal: `What is your reason?` },
        { main: `Tell a short story about “${theme}” using “${w(5)}”, “${w(6)}”, and “${w(7)}”.`, personal: `Which word was hardest to use?` },
        { main: `Which of the ten words is most useful in “${theme}”? Choose one and explain why.`, personal: `Who would disagree?` }
      ];
    }
    if (cfg.key === 'C1-C2') {
      return [
        { main: `${s.question} Take a position and use “${w(0)}” and “${w(1)}” to defend it.`, personal: `What is the strongest counter-argument?` },
        { main: `The model answer is “${mq}”. Rewrite it for a sceptical academic audience, keeping “${w(2)}”.`, personal: `Which words or tone did you change? Say the new version aloud.` },
        { main: `Some people say “${mq}”. Use “${w(3)}” or “${w(4)}” to challenge the claim, then qualify your challenge.`, personal: `What evidence would you need?` },
        { main: `Tell a short case study about “${theme}” using “${w(5)}”, “${w(6)}”, and “${w(7)}”. End with a policy implication.`, personal: `Who would benefit from your proposal?` },
        { main: `Which of the ten words is most contested in “${theme}”? Choose one and explain the disagreement.`, personal: `Which stakeholder would disagree most?` }
      ];
    }
    return [
      { main: s.question, personal: `Which word from today helps you answer: “${w(0)}”, “${w(1)}”, or “${w(2)}”? Use it in your answer.` },
      { main: `The model answer is “${mq}”. Replace one word in it with “${w(3)}” or “${w(4)}”. Does the meaning change?`, personal: `Which version sounds more like you?` },
      { main: `Some people say “${mq}”. Which word from today (“${w(5)}” or “${w(6)}”) would you use to challenge or support that view?`, personal: `What would change your mind?` },
      { main: `Tell a short story about “${theme}” using “${w(7)}”, “${w(8)}”, and “${w(9)}”. It can be real or invented.`, personal: `Which word was hardest to fit into the story?` },
      { main: `Which of the ten words is the most controversial in a discussion about “${theme}”? Choose one and explain why.`, personal: `Who would disagree with you?` }
    ];
  }
  if (n === 3) {
    const choices = (s.choices || []).slice(0, 3);
    const choice = i => choices[i % Math.max(choices.length, 1)] || lower;
    if (cfg.key === 'A1') {
      return [
        { main: `Choose one: ${choice(0)}.`, personal: `Why?` },
        { main: `Choose one: ${choice(1)}. Use “${w(2)}”.`, personal: `Is “${w(2)}” important for you?` },
        { main: `Choose one: ${choice(2)}.`, personal: `Which is easier for you?` },
        { main: `Say “${w(5)}” or “${w(6)}”. Which one do you like more?`, personal: `Why?` },
        { main: `Choose one: “${w(7)}” or “${w(8)}”. Say it in a short sentence.`, personal: `What do you choose?` }
      ];
    }
    if (cfg.key === 'A2') {
      return [
        { main: `Choose one: ${choice(0)}. Give one reason with “${w(0)}”.`, personal: `What would someone who chose the other option say?` },
        { main: `Choose one: ${choice(1)}. Use “${w(2)}” in your reason.`, personal: `Has “${w(2)}” always been important to you?` },
        { main: `Choose one: ${choice(2)}. Compare the two sides with “${w(3)}” and “${w(4)}”.`, personal: `Which side matters more in “${roleTitle}”?` },
        { main: `Rank the three choices. Which one matters most because of “${w(5)}”?`, personal: `What would change your ranking?` },
        { main: `Choose “${w(7)}” or “${w(8)}”. Which word is more important for “${theme}”? Use “${w(9)}” in your answer.`, personal: `What would you miss most?` }
      ];
    }
    if (cfg.key === 'C1-C2') {
      return [
        { main: `Choose one: ${choice(0)}. Take a position and use “${w(0)}” and “${w(1)}” to justify it.`, personal: `What is the strongest objection to your position?` },
        { main: `Choose one: ${choice(1)}. Argue for one side, then concede one point to the other. Use “${w(2)}”.`, personal: `What would make you switch sides?` },
        { main: `Choose one: ${choice(2)}. Compare the two sides in terms of “${w(3)}” and “${w(4)}”. Which trade-off is more defensible?`, personal: `Which side would matter more in “${roleTitle}”?` },
        { main: `Rank the three choices by how much “${w(5)}” should shape the decision. Justify the ranking with “${w(6)}”.`, personal: `What evidence would change your ranking?` },
        { main: `Choose “${w(7)}” or “${w(8)}”. Which word is more important for “${theme}”? Use “${w(9)}” to justify your choice.`, personal: `What would you miss most, and why does that matter?` }
      ];
    }
    return [
      { main: `Which do you prefer: ${choice(0)}? Use “${w(0)}” and “${w(1)}” in your reason.`, personal: `What would someone who chose the opposite say about “${w(0)}”?` },
      { main: `Which do you prefer: ${choice(1)}? Use “${w(2)}” in your reason.`, personal: `Has “${w(2)}” always been important to you?` },
      { main: `Which do you prefer: ${choice(2)}? Use “${w(3)}” and “${w(4)}” to compare the two sides.`, personal: `Which side would matter more in “${roleTitle}”?` },
      { main: `Rank the three choices by how much “${w(5)}” matters to you. Explain your ranking with “${w(6)}”.`, personal: `What would change your ranking?` },
      { main: `Choose “${w(7)}” or “${w(8)}”. Which word is more important for “${theme}”? Use “${w(9)}” in your answer.`, personal: `What would you miss most?` }
    ];
  }
  if (n === 4) {
    if (cfg.key === 'A1') {
      return [
        { main: `Roleplay: ${roleTitle}. Start with “hello”.`, personal: `Have you done this before?` },
        { main: `In the roleplay, use “${w(4)}” in one sentence.`, personal: `Was it easy to use?` },
        { main: `Your partner says “Tell me about you.” Answer with “${w(5)}” or “${w(6)}”.`, personal: `How do you feel?` },
        { main: `Which word was useful: “${w(7)}” or “${w(8)}”? Use it in a sentence.`, personal: `What will you say next time?` },
        { main: `Say the roleplay again. Use “${w(9)}” one time.`, personal: `Which version was better?` }
      ];
    }
    if (cfg.key === 'A2') {
      return [
        { main: `Roleplay: ${roleScenario} Choose two words you will use: “${w(0)}”, “${w(1)}”, “${w(2)}”, or “${w(3)}”.`, personal: `Have you ever been in a similar situation?` },
        { main: `In this roleplay, when would you use “${w(4)}”? Give the exact line.`, personal: `Which phrase from the box fits that line?` },
        { main: `Your partner uses “${w(5)}” in an unexpected way. Respond with “${w(6)}”.`, personal: `How do you feel when you improvise in English?` },
        { main: `After the roleplay, which word was more useful: “${w(7)}” or “${w(8)}”? Give an example.`, personal: `What would you say differently next time?` },
        { main: `Change the scenario so that using “${w(9)}” becomes the focus. What changes?`, personal: `Which version was more interesting?` }
      ];
    }
    if (cfg.key === 'C1-C2') {
      return [
        { main: `Roleplay: ${roleScenario} Choose two words your character would use to gain leverage: “${w(0)}”, “${w(1)}”, “${w(2)}”, or “${w(3)}”. Justify the choice.`, personal: `What is your character's hidden agenda?` },
        { main: `In this roleplay, use “${w(4)}” to reframe the conversation. Give the exact line and explain the rhetorical effect.`, personal: `Which frame from the box best supports that move?` },
        { main: `Your partner uses “${w(5)}” to challenge you. Respond with “${w(6)}”, then soften or harden your position.`, personal: `What does that response reveal about your character?` },
        { main: `After the roleplay, which word did more work: “${w(7)}” or “${w(8)}”? Analyse the power dynamic.`, personal: `What would you say differently to change the outcome?` },
        { main: `Rewrite the scenario so that using “${w(9)}” becomes the focus. How does the negotiation change?`, personal: `Which version is more realistic, and why?` }
      ];
    }
    return [
      { main: `Roleplay: ${roleScenario} Before you start, choose two words your character would definitely use from “${w(0)}”, “${w(1)}”, “${w(2)}”, “${w(3)}”. Say why.`, personal: `Have you ever been in a similar situation?` },
      { main: `In this roleplay, when would you use “${w(4)}”? Give the exact line.`, personal: `Which frame from the box fits that line?` },
      { main: `Your partner uses “${w(5)}” in a way you did not expect. How do you respond with “${w(6)}”?`, personal: `How do you feel when you have to improvise in English?` },
      { main: `After the roleplay, which word was most useful: “${w(7)}” or “${w(8)}”? Explain with an example from your conversation.`, personal: `What would you say differently next time?` },
      { main: `Rewrite the scenario so that using “${w(9)}” becomes the focus. How does the conversation change?`, personal: `Which version was more interesting?` }
    ];
  }
  if (n === 5) {
    const prompts = splitQuestions(s.future && s.future.prompts).slice(0, 2);
    while (prompts.length < 2) prompts.push(`What will you do next week?`);
    if (cfg.key === 'A1') {
      return [
        { main: `“${prompts[0]}” Answer with “${w(0)}”.`, personal: `What are you looking forward to?` },
        { main: `“${prompts[1]}” Answer with “${w(2)}”.`, personal: `What might be difficult?` },
        { main: `What will you do next week? Use “${w(4)}”.`, personal: `Who can help you?` },
        { main: `Next year, will “${w(6)}” be important? Say yes or no.`, personal: `Why?` },
        { main: `Finish: “Next month, I want to ...” Use “${w(9)}”.`, personal: `What is your first step?` }
      ];
    }
    if (cfg.key === 'A2') {
      return [
        { main: `“${prompts[0]}” Use “${w(0)}” and “${w(1)}” in your answer.`, personal: `What are you looking forward to?` },
        { main: `“${prompts[1]}” Use “${w(2)}”. Add one condition with “${w(3)}”.`, personal: `What might get in the way?` },
        { main: `What will you avoid next week so “${w(4)}” is not a problem? Use “${w(5)}”.`, personal: `Who can help you?` },
        { main: `In five years, which words will still matter: “${w(6)}”, “${w(7)}”, or “${w(8)}”? Why?`, personal: `Which word might disappear?` },
        { main: `Finish: “Next month, I hope ... because ...” Use “${w(9)}”.`, personal: `What is your first step?` }
      ];
    }
    if (cfg.key === 'C1-C2') {
      return [
        { main: `“${prompts[0]}” Take a position and use “${w(0)}” and “${w(1)}” to defend it.`, personal: `What is the strongest counter-argument?` },
        { main: `“${prompts[1]}” Use “${w(2)}” and add a condition with “${w(3)}”. What would have to change for your prediction to fail?`, personal: `What evidence would you need?` },
        { main: `What should be avoided next week so “${w(4)}” does not become a systemic problem? Use “${w(5)}”.`, personal: `Who bears responsibility?` },
        { main: `Imagine “${theme}” in ten years. Which words will still matter: “${w(6)}”, “${w(7)}”, or “${w(8)}”? Justify your forecast.`, personal: `Which word might disappear, and what would replace it?` },
        { main: `Finish with a policy recommendation: “Next month, ... because ...” Use “${w(9)}”.`, personal: `What is the first step, and who should take it?` }
      ];
    }
    return [
      { main: `Use the future prompt “${prompts[0]}” and include “${w(0)}” and “${w(1)}” in your answer.`, personal: `What are you looking forward to?` },
      { main: `Use “${prompts[1]}” and include “${w(2)}”. Then add one condition with “${w(3)}”.`, personal: `What might get in the way?` },
      { main: `What will you avoid next week so that “${w(4)}” does not become a problem? Use “${w(5)}” in your reason.`, personal: `Who can help you keep that boundary?` },
      { main: `Imagine “${theme}” in five years. Which of these words will still matter: “${w(6)}”, “${w(7)}”, “${w(8)}”? Why?`, personal: `Which word might disappear?` },
      { main: `Finish this sentence with “${w(9)}”: “Next month, I hope ... because ...”`, personal: `What is your first step?` }
    ];
  }
  if (cfg.key === 'A1') {
    return [
      { main: `Which word was easy today: “${w(0)}”, “${w(1)}”, or “${w(2)}”? Say a sentence.`, personal: `How do you feel today?` },
      { main: `Which word was hard: “${w(3)}”, “${w(4)}”, or “${w(5)}”? Say it again.`, personal: `What will you do to remember it?` },
      { main: `Use “${w(6)}” and “${w(7)}” in one sentence.`, personal: `Say your sentence again.` },
      { main: `Use “${w(8)}” in a short sentence.`, personal: `What will you practise?` },
      { main: `Finish: “Today I learned ... and I will use “${w(0)}” when ...”`, personal: `What is your one small goal?` }
    ];
  }
  if (cfg.key === 'A2') {
    return [
      { main: `Which word was easiest today: “${w(0)}”, “${w(1)}”, or “${w(2)}”? Say a sentence.`, personal: `How do you feel about your speaking today?` },
      { main: `Which word was hardest: “${w(3)}”, “${w(4)}”, or “${w(5)}”? How will you remember it?`, personal: `What helped you most?` },
      { main: `Use “${w(6)}” and “${w(7)}” in one sentence you are proud of.`, personal: `What made that sentence work?` },
      { main: `Which statement can you now do because of “${w(8)}”? Which one still needs “${w(9)}”?`, personal: `What will you practise before next time?` },
      { main: `Finish: “Today I learned ... and I will use “${w(0)}” when ...”`, personal: `What is your one small goal?` }
    ];
  }
  if (cfg.key === 'C1-C2') {
    return [
      { main: `Which word was most useful today: “${w(0)}”, “${w(1)}”, or “${w(2)}”? Use it in a sentence with a qualification.`, personal: `How would you rate your precision today?` },
      { main: `Which word was hardest: “${w(3)}”, “${w(4)}”, or “${w(5)}”? What will you do to make it active?`, personal: `What helped you most?` },
      { main: `Use “${w(6)}” and “${w(7)}” in one sentence you would defend in a debate.`, personal: `What makes that sentence defensible?` },
      { main: `Look at the self-check. Which claim can you now substantiate with “${w(8)}”? Which still needs “${w(9)}”?`, personal: `What evidence would close the gap?` },
      { main: `Finish: “Today I learned ... and I will use “${w(0)}” when ...” Add one caveat.`, personal: `What is your one next step?` }
    ];
  }
  return [
    { main: `Which of the ten words was easiest to use today: “${w(0)}”, “${w(1)}”, or “${w(2)}”? Say a sentence with it.`, personal: `How do you feel about your speaking today?` },
    { main: `Which word was hardest: “${w(3)}”, “${w(4)}”, or “${w(5)}”? What will you do to remember it?`, personal: `What helped you most?` },
    { main: `Use “${w(6)}” and “${w(7)}” in one sentence you are proud of from today.`, personal: `What made that sentence work?` },
    { main: `Look at the self-check. Which statement can you now do because of “${w(8)}”? Which one still needs “${w(9)}”?`, personal: `What will you practise before the next session?` },
    { main: `Finish the statement: “Today I learned ... and I will use “${w(0)}” when ...”`, personal: `What is your one small goal?` }
  ];
}
function roundItemsHtml(items) {
  return `            <div class="round-items">
${items.map(item => `              <div class="round-item">
                <div class="round-item-main">${esc(item.main)}</div>
                <div class="round-item-personal">★ ${esc(item.personal)}</div>
              </div>`).join('\n')}
            </div>`;
}

function synonymBox(cfg, items, s) {
  const pairs = SYNONYM_PAIRS[cfg.key];
  if (!pairs) return '';
  const text = items.map(item => `${item.main} ${item.personal}`).join(' ').toLowerCase();
  const present = pairs.filter(([word]) => new RegExp(`\\b${word}\\b`).test(text));
  const selected = (present.length >= 5 ? present : pairs).slice(0, 6);
  const list = selected.map(([word, synonym, antonym]) => `${word} = ${synonym} ≠ ${antonym}`).join(' · ');
  const sessionWords = s && Array.isArray(s.words)
    ? s.words.slice(0, 6).map(word => `${word[0]} — ${word[4]}`).join(' · ')
    : '';
  const sessionLine = sessionWords
    ? `<br><strong>Precise words from today:</strong> <code>${esc(sessionWords)}</code>`
    : '';
  return `            <div class="frame-box synonym-box">
              <strong>Synonyms / antonyms to stretch your answer:</strong> <code>${esc(list)}</code>${sessionLine}
            </div>`;
}


function countryBank(s) {
  const bank = s.country_bank;
  if (!bank || !Array.isArray(bank.items) || !bank.items.length) return '';
  const cards = bank.items.map(([country, nationality, language]) => `              <div class="country-card">
                <span class="country-name">${esc(country)} ${sayBtn(country)}</span>
                <span class="country-meta"><strong>${esc(nationality)}</strong> · ${esc(language)}</span>
              </div>`).join('\n');
  return `            <details class="country-bank">
              <summary class="country-bank-title">${esc(bank.title || 'Countries and nationalities')} (${bank.items.length})</summary>
              <p class="country-bank-note">${esc(bank.note || '')}</p>
              <div class="country-grid">
${cards}
              </div>
            </details>
`;
}

function round1(s, cfg) {
  const items = s.words.map(w => `              <div class="vocab-item">
                <span class="vocab-word">${esc(w[0])} ${sayBtn(w[0])}</span>
                <span class="vocab-cue">${esc(w[1])}</span>
                <span class="vocab-def">${esc(w[4])}</span>
                <span class="vocab-pron">${esc(w[2])}</span>
              </div>`).join('\n');
  const prompts = roundItems(s, cfg, 1);
  return `          <section class="card">
${roundHead(cfg, 1)}
            <p>Meet the ten words. Tap ▸ to hear each word, repeat it, then use it in a sentence with your partner.</p>
            <div class="vocab-grid">
${items}
            </div>
${countryBank(s)}${synonymBox(cfg, prompts, s)}
            <div class="question-card">
              <p><strong>Warm-up:</strong> ${esc(s.warmup)}</p>
            </div>
            <div class="frame-box">
              <strong>Say it:</strong> <code>${esc(s.say)}</code>
            </div>
${roundItemsHtml(prompts)}
          </section>`;
}

function round2(s, cfg) {
  const prompts = roundItems(s, cfg, 2);
  return `          <section class="card">
${roundHead(cfg, 2)}
            <p>Think for 30 seconds, tell your partner, then three people share in the main room.</p>
            <div class="frame-box">
              <strong>Opinion frames:</strong> <code>${esc(cfg.opinionChunks)}</code>
            </div>
${s.grammar_example ? `            <div class="frame-box speaking-box">
              <strong>Say it in your answer:</strong> <code>${esc(s.grammar_example)}</code> ${sayBtn(s.grammar_example)}
              <span class="speaking-hint">Use this sentence at least twice when you speak in Round 2 or Round 5.</span>
            </div>
` : ''}${synonymBox(cfg, prompts, s)}
${roundItemsHtml(prompts)}
            <div class="frame-box">
              <strong>Model answer:</strong> ${esc(s.model)} ${sayBtn(s.model)}
            </div>
            <p class="care-note"><strong>Care note:</strong> Personal stories are optional. You can pass or use a fictional example.</p>
          </section>`;
}

function round3(s, cfg) {
  const prompts = roundItems(s, cfg, 3);
  return `          <section class="card">
${roundHead(cfg, 3)}
            <p>Choose a side for each pair, then say your line with a reason.</p>
            <div class="frame-box">
              <strong>Preference frames:</strong> <code>${esc(cfg.preferenceChunks)}</code>
            </div>
${synonymBox(cfg, prompts, s)}
${roundItemsHtml(prompts)}
            <p><strong>Example:</strong> ${esc(s.pref_example)}</p>
${s.play ? `            <div class="question-card">
              <p><strong>Quick play:</strong> ${esc(s.play)}</p>
            </div>` : ''}
          </section>`;
}

function round4(s, cfg) {
  const frames = s.roleplay.frames.map(f => `              <li>${esc(f)}</li>`).join('\n');
  const prompts = roundItems(s, cfg, 4);
  return `          <section class="card">
${roundHead(cfg, 4, s.roleplay.title)}
            <p>${esc(s.roleplay.scenario)}</p>
${synonymBox(cfg, prompts, s)}
${roundItemsHtml(prompts)}
            <div class="frame-box">
              <strong>Useful frames:</strong>
              <ul>
${frames}
              </ul>
            </div>
            <p><strong>Host script:</strong> ${esc(cfg.run)}</p>
          </section>`;
}

function round5(s, cfg) {
  const prompts = roundItems(s, cfg, 5);
  return `          <section class="card">
${roundHead(cfg, 5)}
            <div class="frame-box">
              <strong>Future frames:</strong> <code>${esc(s.future.chunks)}</code>
            </div>
${synonymBox(cfg, prompts, s)}
${roundItemsHtml(prompts)}
            <div class="frame-box">
              <strong>Model answer:</strong> ${esc(s.future.model)} ${sayBtn(s.future.model)}
            </div>
          </section>`;
}

function speakingSelfCheck(line, s) {
  if (/^I can use( the target grammar)?:/i.test(line)) {
    return `I can use this when I speak: “${s.grammar_example || ''}”`;
  }
  return line;
}

function round6(s, cfg) {
  const prompts = roundItems(s, cfg, 6);
  return `          <section class="card">
${roundHead(cfg, 6)}
            <p><strong>Wrap-up:</strong> ${esc(s.takeaway)}</p>
${synonymBox(cfg, prompts, s)}
${roundItemsHtml(prompts)}
${Array.isArray(s.self_check) && s.self_check.length ? `            <div class="question-card">
              <p><strong>Self-check:</strong> tick the statements you can do.</p>
              <ul>
${s.self_check.map(x => `                <li>${esc(speakingSelfCheck(x, s))}</li>`).join('\n')}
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

function runSheetBody(cfg, skills, script) {
  const led = cfg.teacherLed;
  const leader = led ? 'teacher' : 'host';
  const Leader = led ? 'Teacher' : 'Host';

  if (cfg.key === 'A1') {
    const open = led
      ? `<p><strong>Before you start.</strong> The teacher leads. A volunteer keeps time. Check your mic and chat. Speak English. Help each other. Do not interrupt. You can pass. Share only what you want.</p>`
      : `<p><strong>Before you start.</strong> Choose a host. Choose a timekeeper. Check your mic and chat. Speak English. Help each other. Do not interrupt. You can pass. Share only what you want.</p>`;
    const close = led
      ? `<p><strong>At the end.</strong> Do the self-check. Each person says two good things and one wish. Write one word, one sentence and one question for next time. The teacher notes one thing to carry into the next session.</p>`
      : `<p><strong>At the end.</strong> Do the self-check. Each person says two good things and one wish. Write one word, one sentence and one question for next time. Choose a new host.</p>`;
    return `${open}
            <p><strong>If you are online.</strong> Work in pairs. Use breakout rooms. 3 people: A and B speak, C listens and times, then swap. 4 people: two pairs. 6–10 people: rooms of 2. Alone: record a voice note. Camera off: type in the chat. Mute when you are not speaking.</p>
            <p><strong>If you get stuck.</strong> <em>Can you repeat that? · What does … mean? · How do you say …? · Can you speak more slowly? · I don't understand.</em></p>
            <p><strong>Round map and skills.</strong></p>
            <ul>${skills}</ul>
            <p><strong>${Leader} script.</strong> The ${leader} reads the round goal. The ${leader} starts the timer. The ${leader} brings everyone back. <strong>Speaking challenge:</strong> use the Round 2 model sentence two times in Round 2 or Round 5.</p>
            <ul>${script}</ul>
            ${close}`;
  }
  if (cfg.key === 'A2') {
    const open = led
      ? `<p><strong>Before you start.</strong> The teacher leads, with a volunteer timekeeper. Check your mic and chat. Agree: English only, help each other, no interrupting, keep time, you can pass. The teacher invites each person to speak. The timekeeper gives a one-minute warning.</p>`
      : `<p><strong>Before you start.</strong> Choose a host and a timekeeper. Check your mic and chat. Agree: English only, help each other, no interrupting, keep time, you can pass. The host invites each person to speak. The timekeeper gives a one-minute warning.</p>`;
    const close = led
      ? `<p><strong>At the end.</strong> Do the self-check. Each person says two good things and one wish. Write one word, one sentence and one question for next time. The teacher notes one thing to carry into the next session.</p>`
      : `<p><strong>At the end.</strong> Do the self-check. Each person says two good things and one wish. Write one word, one sentence and one question for next time. Choose a new host.</p>`;
    return `${open}
            <p><strong>If you are online.</strong> Work in pairs in breakout rooms. 3 people: A and B speak, C listens and times, then swap. 4 people: two pairs. 6–10 people: rooms of 2. Alone: record a voice note. Camera off: type in the chat. Mute when you are not speaking.</p>
            <p><strong>If you get stuck.</strong> <em>Can you repeat that? · What does … mean? · How do you say …? · Can you speak more slowly? · I don't understand.</em></p>
            <p><strong>Round map and skills.</strong></p>
            <ul>${skills}</ul>
            <p><strong>${Leader} script.</strong> The ${leader} reads the round goal. The ${leader} starts the timer. The ${leader} brings everyone back. <strong>Speaking challenge:</strong> use the Round 2 model sentence at least twice in Round 2 or Round 5.</p>
            <ul>${script}</ul>
            ${close}`;
  }
  const open = led
    ? `<p><strong>Before you start.</strong> The teacher leads, with a volunteer timekeeper. Check your mic, camera (optional), chat and breakout rooms. Agree: English only, help each other, no interrupting, keep time, you can pass, share only what you are comfortable with. The teacher invites each person to speak, quieter voices first, and pairs a more confident speaker with a quieter one. Rotate partners each round. The timekeeper gives a one-minute warning.</p>`
    : `<p><strong>Before you start.</strong> Choose a host and a timekeeper. Check your mic, camera (optional), chat and breakout rooms. Agree: English only, help each other, no interrupting, keep time, you can pass, share only what you are comfortable with. The host invites each person to speak, quieter voices first. Pair a more confident speaker with a quieter speaker, and rotate partners each round. The timekeeper gives a one-minute warning.</p>`;
  const online = led
    ? `<p><strong>If you are online.</strong> Use breakout rooms of 2. Platforms: Zoom Breakout Rooms · Teams Rooms · Meet Breakout rooms. With 3 people, C observes and times, then swap. With 4, make two pairs. With 6–10, make 3–5 rooms of 2; the teacher visits one room and the timekeeper keeps the main timer. With 10+, split into two groups, each with a teacher and a timekeeper; compare one idea at the end. If you cannot create breakout rooms, use the main room: one pair speaks, the others listen and note one sentence, then swap. If you are alone, record a voice note or use the chat, then join another room. If your camera is off, type your answer in the chat or describe instead of showing. Vote in the poll or type A/B/C in the chat — do not move around. Camera optional; mute when not speaking. Type HELP in the chat if your room needs help. Do not record without everyone's consent. Use captions if available.</p>`
    : `<p><strong>If you are online.</strong> Use breakout rooms of 2. Platforms: Zoom Breakout Rooms · Teams Rooms · Meet Breakout rooms. With 3 people, C observes and times, then swap. With 4, make two pairs. With 6–10, make 3–5 rooms of 2; the host visits one room and the timekeeper keeps the main timer. With 10+, split into two groups, each with a host and a timekeeper; compare one idea at the end. If you cannot create breakout rooms, use the main room: one pair speaks, the others listen and note one sentence, then swap. If you are alone, record a voice note or use the chat, then join another room. If your camera is off, type your answer in the chat or describe instead of showing. Vote in the poll or type A/B/C in the chat — do not move around. Camera optional; mute when not speaking. Type HOST in the chat if your room needs help. Do not record without everyone's consent. Use captions if available.</p>`;
  const close = led
    ? `<p><strong>At the end.</strong> Do the self-check. Then each person gives <strong>two stars and a wish</strong>: two things they did well and one thing they will try next time. Keep a notebook: one word, one sentence and one question for next time. The teacher notes one thing to carry into the next session.</p>`
    : `<p><strong>At the end.</strong> Do the self-check. Then each person gives <strong>two stars and a wish</strong>: two things they did well and one thing they will try next time. Keep a notebook: one word, one sentence and one question for next time. Choose a different host for the next session.</p>`;
  return `${open}
            ${online}
            <p><strong>Repair kit.</strong> Use these when you get stuck: <em>Can you repeat that? · What does … mean? · How do you say …? · Can you speak more slowly? · I don't understand.</em></p>
            <p><strong>Round map and skills.</strong></p>
            <ul>${skills}</ul>
            <p><strong>${Leader} script.</strong> The ${leader} reads the round goal, starts the timer, and brings everyone back. <strong>Speaking challenge:</strong> use the Round 2 model sentence at least twice in Round 2 or Round 5.</p>
            <ul>${script}</ul>
            ${close}`;
}

function contentHtml(s, cfg) {
  const skills = (ROUND_SKILLS[cfg.key] || []).map((x, i) => `<li><strong>Round ${i + 1}:</strong> ${esc(x)}</li>`).join('');
  const script = (HOST_SCRIPTS[cfg.key] || []).map((x, i) => `<li><strong>Round ${i + 1}:</strong> ${esc(x)}</li>`).join('');
  return `        <details class="run-sheet">
          <summary>${cfg.teacherLed ? '▶ Session plan for the teacher (click to open)' : '▶ Run this session without a teacher (click to open)'}</summary>
          <div class="run-sheet-body">
            ${runSheetBody(cfg, skills, script)}
          </div>
        </details>

        <div class="frame-box host-card">
          <p><strong>${cfg.teacherLed ? 'Teacher card' : 'Host card'}.</strong> ${esc(HOST_CARDS[cfg.key] || '')}</p>
          <p><strong>If you are stuck:</strong> "Can you repeat that?" · "What does … mean?" · "How do you say …?" · "I don't understand."</p>
          <p><strong>Online:</strong> pairs in rooms · 3 people = C times · vote in the chat. Personal stories are optional. Use captions; ask for repeats; use the chat if speaking is hard.</p>
        </div>

        <p class="session-lead">${esc(s.lead)}</p>

        <div class="frame-box session-meta">
          <p><strong>Format:</strong> ${cfg.teacherLed ? 'Teacher-led · max 10 people' : 'Self-run · max 10 people'}</p>
          <p><strong>By the end:</strong> ${esc(s.can_do || '')}</p>
          <p><strong>Say it in the session:</strong> ${esc(s.grammar_example || '')} ${sayBtn(s.grammar_example || '')}</p>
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

function structuredData(s, cfg) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: sessionHeading(s),
    description: s.lead,
    url: `${SITE}/${cfg.out}/${s.slug}.html`,
    inLanguage: 'en',
    educationalLevel: `${cfg.levelRange} (CEFR)`,
    teaches: s.words.map(w => w[0]),
    isPartOf: {
      '@type': 'Course',
      name: cfg.clubLabel,
      url: `${SITE}/${cfg.hub}.html`
    },
    provider: { '@type': 'Organization', name: 'COSYevents', url: `${SITE}/` },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT1H' }
  };
  const json = JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function renderHtml(s, cfg, template) {
  const html = template
    .replace(/{{PAGE_TITLE}}/g, () => attr(pageTitle(s, cfg)))
    .replace(/{{CANONICAL_URL}}/g, () => `${SITE}/${cfg.out}/${s.slug}.html`)
    .replace(/{{JSON_LD}}/g, () => structuredData(s, cfg))
    .replace(/{{DESCRIPTION}}/g, () => attr(`${sessionHeading(s)} — ${s.date}. ${cfg.clubLabel} ${cfg.teacherLed ? 'teacher-led' : 'self-run'} session with vocabulary, discussion questions and free materials.`))
    .replace(/{{FORMAT}}/g, () => esc(cfg.teacherLed ? 'Teacher-led' : 'Self-run'))
    .replace(/{{TITLE}}/g, () => esc(sessionHeading(s)))
    .replace(/{{DATE}}/g, () => esc(s.date))
    .replace(/{{LEVEL}}/g, () => esc(cfg.levelLabel))
    .replace(/{{BREADCRUMB}}/g, () => esc(sessionHeading(s)))
    .replace(/{{CLUB_TAG}}/g, () => esc(cfg.clubTag))
    .replace(/{{DECORATOR}}/g, '')
    .replace(/{{HERO}}/g, () => cfg.hero)
    .replace(/{{THEME_CLASS}}/g, () => cfg.themeClass)
    .replace(/{{HUB}}/g, () => cfg.hub)
    .replace(/{{CONTENT}}/g, () => contentHtml(s, cfg));
  return stampHtml(html).html;
}

function mdRoundItems(items) {
  return items.map((item, i) => `${i + 1}. **Main:** ${item.main}\n   **Personal:** ${item.personal}`).join('\n');
}

function mdSynonyms(cfg, items) {
  const pairs = SYNONYM_PAIRS[cfg.key];
  if (!pairs) return '';
  const text = items.map(item => `${item.main} ${item.personal}`).join(' ').toLowerCase();
  const present = pairs.filter(([word]) => new RegExp(`\\b${word}\\b`).test(text));
  const selected = (present.length >= 5 ? present : pairs).slice(0, 6);
  return `Synonyms / antonyms: ${selected.map(([word, synonym, antonym]) => `${word} = ${synonym} ≠ ${antonym}`).join(' · ')}\n\n`;
}

function renderMarkdown(s, cfg) {
  const roundPrompts = [1, 2, 3, 4, 5, 6].map(n => roundItems(s, cfg, n));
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
      frame: [s.say, cfg.opinionChunks, cfg.preferenceChunks, s.roleplay.frames[0], s.future.chunks, s.takeaway][i],
      items: roundPrompts[i]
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

**Language to use in speech:** ${s.grammar_focus || ''} — e.g. ${s.grammar_example || ''}

**Pronunciation:** ${s.pronunciation || ''}

## Round 1 — ${cfg.roundTitles[0]} (${(cfg.roundMinutes || ROUND_MINUTES)[0]} min)

| Word | Picture cue | Say it |
|---|---|---|
${wordRows}

Warm-up: ${s.warmup}

Say it: ${s.say}

${mdSynonyms(cfg, roundPrompts[0])}${mdRoundItems(roundPrompts[0])}

## Round 2 — ${cfg.roundTitles[1]} (${(cfg.roundMinutes || ROUND_MINUTES)[1]} min)

Frames: ${cfg.opinionChunks}

${mdSynonyms(cfg, roundPrompts[1])}${mdRoundItems(roundPrompts[1])}

Model: ${s.model}

Care note: Personal stories are optional. You can pass or use a fictional example.

## Round 3 — ${cfg.roundTitles[2]} (${(cfg.roundMinutes || ROUND_MINUTES)[2]} min)

Frames: ${cfg.preferenceChunks}

${mdSynonyms(cfg, roundPrompts[2])}${mdRoundItems(roundPrompts[2])}

Example: ${s.pref_example}

Quick play: ${s.play || ''}

## Round 4 — ${cfg.roundTitles[3]}: ${s.roleplay.title} (${(cfg.roundMinutes || ROUND_MINUTES)[3]} min)

${mdSynonyms(cfg, roundPrompts[3])}${mdRoundItems(roundPrompts[3])}

Useful frames:
${s.roleplay.frames.map(f => `- ${f}`).join('\n')}

Host script: ${cfg.run}

## Round 5 — ${cfg.roundTitles[4]} (${(cfg.roundMinutes || ROUND_MINUTES)[4]} min)

Frames: ${s.future.chunks}

${mdSynonyms(cfg, roundPrompts[4])}${mdRoundItems(roundPrompts[4])}

Model: ${s.future.model}

## Round 6 — ${cfg.roundTitles[5]} (${(cfg.roundMinutes || ROUND_MINUTES)[5]} min)

${s.takeaway}

${mdSynonyms(cfg, roundPrompts[5])}${mdRoundItems(roundPrompts[5])}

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
  const normalize = text => text.replace(/\s*data-cms-id="[^"]*"/g, '');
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
        if (current !== null && normalize(current) === normalize(next)) continue;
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
