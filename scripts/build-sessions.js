const fs = require('fs');
const { stampHtml } = require('./lib/cms_stamp');
const path = require('path');
const yaml = require('js-yaml');

const CLUB_CONFIGS = {
  'mind-matters': {
    id: 'mind-matters',
    tag: 'Mind Matters',
    css: '../../shared/css/clubs/mind-matters.css',
    href: '../../mind-matters.html',
    collectionName: 'mind_matters_sessions',
    speakingClubsId: 'mind-matters'
  },
  'the-greatest-quotes': {
    id: 'the-greatest-quotes',
    tag: 'The Greatest Quotes',
    css: '../../shared/css/clubs/the-greatest-quotes.css',
    href: '../../the-greatest-quotes.html',
    collectionName: 'the_greatest_quotes_sessions',
    speakingClubsId: 'the-greatest-quotes'
  },
  'debatable-relatable': {
    id: 'debatable-relatable',
    tag: 'Debatable & Relatable',
    css: '../../shared/css/clubs/debatable-relatable.css',
    href: '../../debatable-relatable.html',
    collectionName: 'debatable_relatable_sessions',
    speakingClubsId: 'debatable-and-relatable'
  },
  'lets-celebrate': {
    id: 'lets-celebrate',
    tag: "Let's Celebrate",
    css: '../../shared/css/clubs/lets-celebrate.css',
    href: '../../lets-celebrate.html',
    collectionName: 'lets_celebrate_sessions',
    speakingClubsId: 'lets-celebrate'
  },
  'my-life-with-without': {
    id: 'my-life-with-without',
    tag: 'My Life With & Without',
    css: '../../shared/css/clubs/my-life-with-without.css',
    href: '../../my-life-with-without.html',
    collectionName: 'my_life_with_without_sessions',
    speakingClubsId: 'my-life-with-without'
  },
  'if-you-were': {
    id: 'if-you-were',
    tag: 'If You Were',
    css: '../../shared/css/clubs/if-you-were.css',
    href: '../../if-you-were.html',
    collectionName: 'if_you_were_sessions',
    speakingClubsId: 'if-you-were'
  }
};

function escapeAttrSingleQuotes(str) {
  return (str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function parseMarkdownFile(filepath) {
  const content = fs.readFileSync(filepath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Invalid YAML frontmatter in file: ${filepath}`);
  }
  const frontmatter = yaml.load(match[1]);
  const markdownBody = match[2].trim();
  return { ...frontmatter, markdownBody };
}

function renderLetsSpeakTogether(lst) {
  if (!lst) return '';
  if (typeof lst === 'string') return lst;
  if (lst.task_title || lst.task_description) {
    let focusHtml = '';
    if (lst.grammar_requirements) {
      const items = Array.isArray(lst.grammar_requirements)
        ? lst.grammar_requirements
        : [lst.grammar_requirements];
      focusHtml = `
<strong style="display:block; margin-bottom:0.5rem; color:#3b368c;">Use these targets in your answer:</strong>
<ul style="margin:0; padding-left:1.5rem; font-size:0.92rem; color:var(--ink); line-height:1.8;">
${items.map(req => `<li>${req}</li>`).join('\n')}
</ul>`;
    }

    return `
<div style="background:#fff; border:1px solid #534AB7; border-radius:12px; padding:1.25rem; box-shadow: var(--shadow-sm);">
<h4 style="margin:0 0 0.75rem 0; color:#534AB7;">🗣️ ${lst.task_title || "The Integration Challenge"}:</h4>
<p style="margin:0 0 1rem 0; font-size:0.95rem; line-height:1.6; color:var(--ink);">${lst.task_description || ''}</p>
${focusHtml}
</div>`;
  }
  return lst.note || '';
}

let quotesPeopleData = null;
function getQuotesPeopleData() {
  if (!quotesPeopleData) {
    const p = path.join(__dirname, '../data/quotes-people.json');
    if (fs.existsSync(p)) {
      quotesPeopleData = JSON.parse(fs.readFileSync(p, 'utf8'));
    } else {
      quotesPeopleData = {};
    }
  }
  return quotesPeopleData;
}

function resolveQuotesPersonKey(slug, data) {
  if (data.author_key) return data.author_key;
  const s = (slug || '').toLowerCase();
  if (s.includes('einstein')) return 'albert-einstein';
  if (s.includes('steve-jobs') || s.includes('jobs')) return 'steve-jobs';
  if (s.includes('feynman')) return 'richard-feynman';
  if (s.includes('socrates')) return 'socrates';
  if (s.includes('voltaire')) return 'voltaire';
  if (s.includes('dostoevsky')) return 'fedor-dostoevsky';
  if (s.includes('dolto')) return 'francoise-dolto';
  if (s.includes('robin-williams')) return 'robin-williams';
  if (s.includes('madonna') || s.includes('ai-opposite-of-art')) return 'madonna';
  if (s.includes('alisa-freindlich')) return 'alisa-freindlich';
  if (s.includes('langle')) return 'alfried-langle';
  if (s.includes('neufeld')) return 'gordon-neufeld';
  if (s.includes('you-are-a-soul') || s.includes('cs-lewis')) return 'cs-lewis';
  if (s.includes('women-mothers-tragedy') || s.includes('wilde')) return 'oscar-wilde';
  if (s.includes('barbra-streisand')) return 'barbra-streisand';
  if (s.includes('virginia-woolf')) return 'virginia-woolf';
  if (s.includes('amish-tripathi')) return 'amish-tripathi';
  if (s.includes('jim-kwik')) return 'jim-kwik';
  if (s.includes('brianna-pastor')) return 'brianna-pastor';
  if (s.includes('sadia-hakim')) return 'sadia-hakim';
  if (s.includes('sonder') || s.includes('john-koenig')) return 'john-koenig';
  if (s.includes('prishvin')) return 'mikhail-prishvin';
  if (s.includes('sukhomlinsky')) return 'vasily-sukhomlinsky';
  if (s.includes('dalai-lama')) return 'dalai-lama';
  if (s.includes('memory-cards-storage') || s.includes('nithya-shri')) return 'nithya-shri';
  if (s.includes('saudade')) return 'fernando-pessoa';
  if (s.includes('rain-seller-umbrella')) return 'proverb';
  return 'anonymous';
}

function renderQuoteAuthorProfile(data, slug, lang = 'en') {
  const people = getQuotesPeopleData();
  const key = resolveQuotesPersonKey(slug, data);
  const person = people[key] || people['anonymous'];
  if (!person) return '';

  const loc = (lang !== 'en' && person.i18n && person.i18n[lang]) ? person.i18n[lang] : {};
  const name = loc.name || person.name;
  const years = loc.years || person.years;
  const job = loc.job || person.job;
  const achievements = loc.achievements || person.achievements;
  const firstIn = loc.first_in || person.first_in;
  const imagePath = `../../${person.image}`;

  const labels = {
    en: { achievements: 'Achievements:', firstIn: 'The First in:' },
    fr: { achievements: 'Réalisations :', firstIn: 'Pionnier / Premier dans :' },
    ru: { achievements: 'Достижения:', firstIn: 'Первопроходец в:' }
  };
  const l = labels[lang] || labels.en;

  return `
<div class="quote-author-profile">
<div class="quote-author-avatar-wrap">
<img src="${imagePath}" alt="${name}" class="quote-author-avatar">
</div>
<div class="quote-author-details">
<div class="quote-author-header">
<p class="box-title quote-author-name">${name}</p>
<span class="quote-author-years">${years}</span>
</div>
<div class="quote-author-job">${job}</div>
<div class="quote-author-facts">
<div class="quote-author-fact"><span class="quote-author-fact-label">${l.achievements}</span> <span>${achievements}</span></div>
<div class="quote-author-fact quote-author-fact-first"><span class="quote-author-fact-label">${l.firstIn}</span> <span>${firstIn}</span></div>
</div>
</div>
</div>`;
}

function renderFormatProfile(data, clubSlug = '', slug = '') {
  if (clubSlug === 'the-greatest-quotes') {
    return renderQuoteAuthorProfile(data, slug, 'en');
  }
  if (data.mind_profile) {
    return `
<div class="mind-profile-box">
<p class="box-title">🧠 Subconscious Mind Profile</p>
<div class="mind-profile-grid">
<div class="mind-profile-item">
<strong>Core Human Tendency</strong>
<span>${data.mind_profile.core_tendency || ''}</span>
</div>
<div class="mind-profile-item">
<strong>Subconscious Trigger</strong>
<span>${data.mind_profile.trigger || ''}</span>
</div>
<div class="mind-profile-item">
<strong>Psychological Phenomenon</strong>
<span>${data.mind_profile.phenomenon || ''}</span>
</div>
<div class="mind-profile-item">
<strong>Self-Reflection Anchor</strong>
<span>${data.mind_profile.anchor || ''}</span>
</div>
</div>
</div>`;
  }

  if (data.debate_duel) {
    const d = data.debate_duel;
    return `
<div class="debate-duel-box">
<p class="box-title">🔥 Debate Duel</p>
<div class="debate-duel-grid">
<div class="debate-duel-item">
<strong>Core Dilemma</strong>
<span>${d.core_dilemma || ''}</span>
</div>
<div class="debate-duel-item">
<strong>Side A (Hot Take)</strong>
<span>${d.side_a || ''}</span>
</div>
<div class="debate-duel-item">
<strong>Side B (Hot Take)</strong>
<span>${d.side_b || ''}</span>
</div>
<div class="debate-duel-item">
<strong>Thematic Symbol</strong>
<span>${d.thematic_symbol || ''}</span>
</div>
</div>
</div>`;
  }

  if (data.celebrate_theme) {
    const c = data.celebrate_theme;
    return `
<div class="celebrate-theme-box">
<p class="box-title">🪔 Celebration Snapshot</p>
<div class="celebrate-theme-box-grid">
<div class="celebrate-theme-item">
<strong>Thematic Symbol</strong>
<span>${c.thematic_symbol || ''}</span>
</div>
<div class="celebrate-theme-item">
<strong>Traditional Rituals</strong>
<span>${c.traditional_rituals || ''}</span>
</div>
<div class="celebrate-theme-item">
<strong>Signature Treat</strong>
<span>${c.signature_treat || ''}</span>
</div>
<div class="celebrate-theme-item">
<strong>Linguistic Focus</strong>
<span>${c.linguistic_focus || ''}</span>
</div>
</div>
</div>`;
  }

  if (data.life_ledger) {
    const l = data.life_ledger;
    return `
<div class="life-ledger-box">
<p class="life-ledger-title">${l.title || '⚖️ Dual-Perspective Balance Sheet'}</p>
<div class="life-ledger-grid">
<div class="life-ledger-column with">
<p class="box-title">${l.with_title || 'Presence (With)'}</p>
<p>${l.with_content || ''}</p>
</div>
<div class="life-ledger-column without">
<p class="box-title">${l.without_title || 'Absence (Without)'}</p>
<p>${l.without_content || ''}</p>
</div>
</div>
</div>`;
  }

  if (data.perspective_mirror) {
    const p = data.perspective_mirror;
    const anchorHtml = p.anchor ? `
<div style="margin-top:1.25rem; border-top:1px solid #D2CFFE; padding-top:0.75rem; font-size:0.88rem; color:#4F46E5; line-height:1.5;">
<strong>🗣️ Speculative Syntactic Anchor:</strong> ${p.anchor}
</div>` : '';
    return `
<div class="perspective-mirror-box">
<h2 style="margin-top:0; margin-bottom:1rem; font-family:'Fraunces', 'Literata', Georgia, serif; font-size:1.3rem; display:flex; align-items:center; gap:0.5rem; color:#4F46E5;">
<span>⚖️</span> ${p.title || 'Perspective Mirror Box'}
</h2>
<div class="perspective-mirror-grid">
<div class="pm-col">
<h3>${p.col1_title || 'Screen Gaze (With Sight)'}</h3>
<p>${p.col1_content || ''}</p>
</div>
<div class="pm-col">
<h3>${p.col2_title || 'Echo Mapping (Without Sight)'}</h3>
<p>${p.col2_content || ''}</p>
</div>
</div>${anchorHtml}
</div>`;
  }

  if (data.philosophers_ledger) {
    const q = data.philosophers_ledger;
    return `
<div class="philosophers-ledger" style="background: #FFFDF9; border: 2px solid #5D4037; border-radius: 12px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: var(--shadow-sm); font-family: 'Fraunces', 'Literata', Georgia, serif; font-style: italic; color: #3E2723;"><div class="quotes-theme-stamp">${q.stamp || '🧭'}</div>
<h4 style="margin: 0 0 0.5rem; font-family: 'Commissioner', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: #5D4037; font-style: normal; font-weight: 700;">${q.title || "☕ The Philosophers' Ledger: Café Debates"}</h4>
<p id="ledger-quote" style="font-size: 1.05rem; line-height: 1.6; margin-bottom: 1rem;">${q.quote || ''}</p>
<button class="btn-primary" id="ledger-next-btn" style="background: #5D4037; color: white; border: none; padding: 0.4rem 0.8rem; border-radius: 6px; font-size: 0.8rem; font-family: 'Commissioner', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-style: normal; cursor: pointer; font-weight: 700; transition: background 0.2s;">${q.button_text || 'Next Page in Ledger 📖'}</button>
</div>`;
  }

  if (data.film_metadata) {
    const f = data.film_metadata;
    return `
<div class="mind-profile-box">
<p class="box-title">🎬 Film Profile</p>
<div class="mind-profile-grid">
<div class="mind-profile-item"><strong>Movie Title</strong><span>${f.movie_title || ''}</span></div>
<div class="mind-profile-item"><strong>Director</strong><span>${f.director || ''}</span></div>
<div class="mind-profile-item"><strong>Release Year / Genre</strong><span>${f.release_year || ''} (${f.suggested_genre || ''})</span></div>
<div class="mind-profile-item"><strong>Age Rating</strong><span>${f.age_rating || 'PG-13'}</span></div>
</div>
</div>`;
  }

  if (data.song_metadata) {
    const s = data.song_metadata;
    let gapFillLines = (s.lyrics_gap_fill_lines || []);
    if (gapFillLines.length > 8) {
      console.warn(`[Copyright Constraint Warning] lyrics_gap_fill_lines capped at 8 lines (found ${gapFillLines.length}).`);
      gapFillLines = gapFillLines.slice(0, 8);
    }
    const gapFillHtml = gapFillLines.length > 0 ? `
<div style="margin-top:1rem; padding:0.75rem; background:#FAF7F2; border-radius:8px;">
<strong>🎵 Key Song Lines / Gap-Fill (Max 8 lines allowed):</strong>
<ol style="margin:0.5rem 0 0 1.25rem; font-size:0.9rem;">
${gapFillLines.map(l => `<li>${l}</li>`).join('\n')}
</ol>
</div>` : '';

    return `
<div class="mind-profile-box">
<p class="box-title">🎤 Song &amp; Lyric Profile</p>
<div class="mind-profile-grid">
<div class="mind-profile-item"><strong>Track Title</strong><span>${s.song_title || ''}</span></div>
<div class="mind-profile-item"><strong>Artist</strong><span>${s.artist || ''}</span></div>
<div class="mind-profile-item"><strong>Release Year</strong><span>${s.release_year || ''}</span></div>
<div class="mind-profile-item"><strong>Genre</strong><span>${s.genre || ''}</span></div>
</div>
${gapFillHtml}
</div>`;
  }

  if (data.science_takeaway) {
    const st = data.science_takeaway;
    return `
<div class="mind-profile-box">
<p class="box-title">🔬 Scientific Profile &amp; Takeaway</p>
<div class="mind-profile-grid">
<div class="mind-profile-item"><strong>Core Finding</strong><span>${st.core_finding || ''}</span></div>
<div class="mind-profile-item"><strong>Field of Study</strong><span>${st.scientific_field || ''}</span></div>
<div class="mind-profile-item"><strong>Real World Application</strong><span>${st.real_world_application || ''}</span></div>
</div>
</div>`;
  }

  if (data.profile_html) {
    return data.profile_html;
  }

  return '';
}

function renderMistakeItem(m) {
  const wrongText = m.wrong || m.wrong_part || '';
  const rightText = m.right || m.right_part || '';
  const noteText = m.note || '';

  return `
<div class="mistake-item">
<span class="mistake-wrong">${wrongText}</span>
<span class="mistake-arrow">→</span>
<span class="mistake-right">${rightText}</span>
${noteText ? `<span class="mistake-note-text">${noteText}</span>` : ''}
</div>`;
}

function generateSessionHtml(data, clubSlug = 'mind-matters', sessionSlug = '') {
  const config = CLUB_CONFIGS[clubSlug] || CLUB_CONFIGS['mind-matters'];
  const pageTitle = data.page_title || `${data.title} : COSYlanguages`;
  const canonicalUrl = `https://cosylanguages.github.io/COSYevents/sessions/${clubSlug}/${sessionSlug}.html`;
  const themeClass = data.theme_class || 'theme-mind';
  const heroStyle = data.hero_background ? ` style="background: ${data.hero_background};"` : '';
  const clubTag = data.club_tag || config.tag;
  const decoratorIcon = data.decorator_icon || '🎙️';
  const breadcrumbCurrent = data.breadcrumbs_current || data.title;
  const duration = data.duration || '60 minutes';
  const languages = data.languages || '🇬🇧 English';
  const targetGrammar = data.target_grammar ? `<div class="meta-item"><p class="meta-label">Grammar Focus</p><p>${data.target_grammar}</p></div>` : '';
  const topicKey = data.topic ? 'Topic' : (data.theme ? 'Theme' : (data.resources ? 'Resources' : 'Topic'));
  const topicValue = data.topic || data.theme || data.resources || '';
  const metaTopicHtml = topicValue ? `<div class="meta-item"><p class="meta-label">${topicKey}</p><p>${topicValue}</p></div>` : '';

  let descriptionHtml = '';
  if (data.description) {
    if (data.description.trim().startsWith('<p>') || data.description.trim().startsWith('<div')) {
      descriptionHtml = data.description.trim();
    } else {
      descriptionHtml = `<p>${data.description.trim()}</p>`;
    }
  }

  const profileHtml = renderFormatProfile(data, clubSlug, sessionSlug);

  let sensitiveTopicHtml = '';
  const warningNote = data.sensitive_topic_warning || data.sensitive_topic_note;
  if (warningNote) {
    sensitiveTopicHtml = `
<div class="sensitive-topic-warning">
<span class="warning-icon">🔞</span>
<div>
<strong>Sensitive Topic Note:</strong> ${warningNote}
</div>
</div>`;
  }

  const vocabCardsHtml = (data.vocabulary || []).map(v => `
<div class="vocab-card">
<div class="vocab-word">${v.word}</div>
<div class="vocab-def">${v.definition}</div>
<div class="vocab-example">${v.example}</div>
</div>`).join('');

  const warmUpQuestionsHtml = (data.warm_up?.questions || []).map(q => `<li>${q}</li>`).join('\n');
  const warmUpInstruction = data.warm_up?.instruction ? `<div class="vim-instruction">${data.warm_up.instruction}</div>\n` : '';

  const grammarHtml = data.grammar_html ? `\n${data.grammar_html}` : '';

  const round1Title = data.round_1?.title || 'Round 1 : Psychological Analysis';
  const round1Badge = data.round_1?.badge ? `<div class="round-type-badge">${data.round_1.badge}</div>` : (data.target_grammar ? `<div class="round-type-badge">${data.target_grammar}</div>` : '');
  const round1Instruction = data.round_1?.instruction ? `<div class="vim-instruction">${data.round_1.instruction}</div>\n` : '';
  const round1ItemsHtml = (data.round_1?.items || []).map(item => `
<div class="round-item">
<div class="round-item-main">${item.main}</div>
${item.personal ? `<div class="round-item-personal">${item.personal}</div>` : ''}
</div>`).join('');

  const lstTitle = data.lets_speak_together?.title || "Let's Speak Together";
  const lstContentHtml = renderLetsSpeakTogether(data.lets_speak_together);

  const round2Title = data.round_2?.title || 'Round 2 : Conditional Practices';
  const round2Badge = data.round_2?.badge ? `<div class="round-type-badge">${data.round_2.badge}</div>` : (data.target_grammar ? `<div class="round-type-badge">${data.target_grammar}</div>` : '');
  const round2Instruction = data.round_2?.instruction ? `<div class="vim-instruction">${data.round_2.instruction}</div>\n` : '';
  const round2ItemsHtml = (data.round_2?.items || []).map(item => `
<div class="round-item">
<div class="round-item-main">${item.main}</div>
${item.personal ? `<div class="round-item-personal">${item.personal}</div>` : ''}
</div>`).join('');

  const closingHtml = data.closing_html ? `\n${data.closing_html}` : '';

  const mistakesHtml = (data.mistakes || []).map(renderMistakeItem).join('');

  const customScriptHtml = data.script_html ? `\n${data.script_html}` : '';

  return `<!DOCTYPE html>

<html lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>${pageTitle}</title>
<link rel="canonical" href="${canonicalUrl}"/>
<link href="../../shared/assets/favicon-32.png" rel="icon"/>
<link rel="apple-touch-icon" href="../../shared/assets/apple-touch-icon.png">
<script src="../../shared/js/cosy-theme.js"></script>
<link rel="stylesheet" href="../../shared/css/tokens.css">
  <link rel="stylesheet" href="../../shared/css/sessions.css">
<link rel="stylesheet" href="${config.css}">
  <link rel="stylesheet" href="../../shared/css/dark-fixes.css">
</head>
<body class="${themeClass}" data-product="social">
<div id="cosy-nav"></div>
<header class="session-hero"${heroStyle}>
<div class="club-tag">${clubTag}</div>
<div class="session-decorator-icon">${decoratorIcon}</div>
<h1>${data.title}</h1>
<p class="session-date">${data.date}</p>
</header>
<main class="content-container">
<nav class="cosy-breadcrumbs" aria-label="Breadcrumb">
<a href="../../index.html">Home</a> <span class="sep">/</span>
<a href="../../">Events</a> <span class="sep">/</span>
<a href="${config.href}">${clubTag}</a> <span class="sep">/</span>
<span class="current">${breadcrumbCurrent}</span>
</nav>
<a class="back-link" href="${config.href}">← Back to Club</a>
<div class="session-meta-grid">
<div class="meta-item"><p class="meta-label">Duration</p><p>${duration}</p></div>
<div class="meta-item"><p class="meta-label">Languages</p><p>${languages}</p></div>
<div class="meta-item"><p class="meta-label">Level</p><p>${data.level}</p></div>
${metaTopicHtml}
${targetGrammar}
</div>
<div style="margin-bottom: 2rem; line-height: 1.6; color: var(--ink-soft); font-size: 0.95rem;">
${descriptionHtml}
</div>${profileHtml}${sensitiveTopicHtml}
<section id="vocabulary">
<h2 class="section-title">📖 Session Vocabulary</h2>
<div class="vocab-grid-10">${vocabCardsHtml}
</div>
</section>
<section id="structure">
<h2 class="section-title">🎙️ Discussion Structure</h2>
<div class="rounds-container">
<div class="round-block warm-up open" id="s-warm">
<h3 class="round-header" onclick="COSY.toggleRound('s-warm')" style="background:#EFFCFB;">
<span>🟠 Warm-up</span><span class="round-toggle">▲</span>
</h3>
<div class="round-body" style="display:block;">
${warmUpInstruction}<ul class="round-questions">
${warmUpQuestionsHtml}
</ul>
</div>
</div>${grammarHtml}
<div class="round-block round-1 open" id="s-r1">
<h3 class="round-header" onclick="COSY.toggleRound('s-r1')" style="background:#E1F5EE;">
<span>🔵 ${round1Title}</span><span class="round-toggle">▲</span>
</h3>
<div class="round-body" style="display:block;">
${round1Badge}
${round1Instruction}${round1ItemsHtml}
</div>
</div>
<div class="round-block lst open" id="s-lst">
<h3 class="round-header" onclick="COSY.toggleRound('s-lst')" style="background:#EEEDFE;">
<span>🟣 ${lstTitle}</span><span class="round-toggle">▲</span>
</h3>
<div class="round-body" style="display:block; padding: 1.5rem 1.25rem;">
${lstContentHtml}
</div>
</div>
<div class="round-block round-2 open" id="s-r2">
<h3 class="round-header" onclick="COSY.toggleRound('s-r2')" style="background:#EAF3DE;">
<span>🟢 ${round2Title}</span><span class="round-toggle">▲</span>
</h3>
<div class="round-body" style="display:block;">
${round2Badge}
${round2Instruction}${round2ItemsHtml}
</div>
</div>${closingHtml}
<div class="mistake-block open" id="s-mistakes">
<div class="mistake-header" onclick="COSY.toggleBlock('s-mistakes')">
<span>🗣️ Speaking Fixes: Say It Better</span><span class="round-toggle">▲</span>
</div>
<div class="mistake-body" style="display:block;">${mistakesHtml}
</div>
</div>
</div>
</section>
</main>
<footer>
<div class="footer-inner">
<div class="footer-brand">
<div class="fb-logo">
<img width="96" height="96" alt="COSYlanguages logo" src="../../shared/images/logo-96.png"/>
<span class="fb-name">COSYlanguages</span>
</div>
<p data-translate-key="footer_fb_p">Your friendly corner to master new languages and connect with the world. 🌍</p>
</div>
<div class="footer-links-col">
<h3 data-translate-key="footer_h5_courses">Courses</h3>
<a data-translate-key="course_general" href="https://cosylanguages.github.io/COSYlanguages/courses/general.html">General Course 📖</a>
<a data-translate-key="course_spoken" href="https://cosylanguages.github.io/COSYlanguages/courses/spoken.html">Spoken Course 🗣️</a>
<a data-translate-key="course_exam" href="https://cosylanguages.github.io/COSYlanguages/courses/exam-preparation.html">Exam Preparation 📝</a>
<a data-translate-key="course_travelling" href="https://cosylanguages.github.io/COSYlanguages/courses/travelling.html">Travelling Course ✈️</a>
<a data-translate-key="course_professional" href="https://cosylanguages.github.io/COSYlanguages/courses/professional.html">Professional Course 💼</a>
<a data-translate-key="course_relocation" href="https://cosylanguages.github.io/COSYlanguages/courses/relocation.html">Relocation Course 🏡</a>
</div>
<div class="footer-links-col">
<h3 data-translate-key="footer_h5_explore">Explore</h3>
<a data-translate-key="nav_languages" href="../../../#languages">Languages 🌍</a>
<a data-translate-key="nav_practice" href="../../practice/index.html">Free Practice 💡</a>
<a data-translate-key="nav_events" href="../../index.html">Events 🎉</a>
<a data-translate-key="nav_games" href="../../games/index.html">Games 🎮</a>
</div>
<div class="footer-links-col">
<h3>Project</h3>
<a href="../../privacy.html" data-translate-key="footer_privacy">Privacy &amp; Safety 🛡️</a>
</div>
<div class="footer-links-col">
<h3 data-translate-key="footer_h5_contact">Contact</h3>
<a href="https://wa.me/330766784195">WhatsApp 📱</a>
<a href="https://t.me/cosylanguagesproject">Telegram ✈️</a>
<a href="mailto:cosylanguages@gmail.com">cosylanguages@gmail.com ✉️</a>
</div>
</div>
<div class="footer-bottom" data-translate-key="footer_copy">© 2026 COSYlanguages: All rights reserved</div>
</footer>
<script src="../../shared/js/cosyevents-session.js"></script>${customScriptHtml}
</body>
</html>
`;
}

function updateCatalog(clubSlug, slug, sessionData) {
  const relHtmlPath = `sessions/${clubSlug}/${slug}.html`;
  const config = CLUB_CONFIGS[clubSlug] || { tag: sessionData.club_tag || 'Speaking Club', speakingClubsId: clubSlug };

  // 1. Update data/sessions.json
  const sessionsJsonPath = path.join(__dirname, '../data/sessions.json');
  if (fs.existsSync(sessionsJsonPath)) {
    let sessions = JSON.parse(fs.readFileSync(sessionsJsonPath, 'utf8'));
    let levelCode = '';
    if (sessionData.level) {
      const levels = [...new Set(sessionData.level.match(/\b(A[0-2]|B[1-2]|C[1-2])\b/gi) || [])]
        .map(level => level.toUpperCase());
      if (levels.length > 0) levelCode = levels.join('-');
    }

    const existingIndex = sessions.findIndex(item => item.href === relHtmlPath);
    const catalogItem = {
      title: sessionData.title,
      href: relHtmlPath,
      level: levelCode,
      lang: 'English',
      club: config.tag,
      format: 'Speaking Club'
    };

    if (existingIndex >= 0) {
      // Catalog titles are curated labels, not the page's SEO title, so keep
      // the existing one unless the entry is new.
      const existing = sessions[existingIndex];
      sessions[existingIndex] = { ...existing, ...catalogItem, title: existing.title || catalogItem.title };
    } else {
      sessions.push(catalogItem);
    }
    fs.writeFileSync(sessionsJsonPath, JSON.stringify(sessions, null, 2) + '\n', 'utf8');
  }

  // 2. Update data/events/speaking-clubs.json
  const speakingClubsPath = path.join(__dirname, '../data/events/speaking-clubs.json');
  if (fs.existsSync(speakingClubsPath)) {
    let clubsData = JSON.parse(fs.readFileSync(speakingClubsPath, 'utf8'));
    const targetClub = clubsData.clubs.find(c => c.id === config.speakingClubsId);
    if (targetClub) {
      if (!targetClub.sessions) targetClub.sessions = [];
      const sessionHref = `../sessions/${clubSlug}/${slug}.html`;
      const sIndex = targetClub.sessions.findIndex(s => s.href === sessionHref || s.url === `sessions/${clubSlug}/${slug}.html`);
      const sessionItem = {
        title: sessionData.title,
        href: sessionHref
      };
      if (sIndex >= 0) {
        targetClub.sessions[sIndex] = { ...targetClub.sessions[sIndex], ...sessionItem };
      } else {
        targetClub.sessions.push(sessionItem);
      }
      fs.writeFileSync(speakingClubsPath, JSON.stringify(clubsData, null, 2) + '\n', 'utf8');
    }
  }
}

// Some head and footer refinements were applied by hand after the first build
// and have no generator of their own: session descriptions, hreflang alternates
// and the lazy footer logo. A rebuild must not drop them, so each one is carried
// forward from the page it replaces instead of being invented here.
function carryForward(htmlPath, html) {
  if (!fs.existsSync(htmlPath)) return html;
  const previous = fs.readFileSync(htmlPath, 'utf8');

  if (!html.includes('name="description"')) {
    const description = previous.match(/<meta name="description"[^>]*\/>\n/);
    if (description) html = html.replace(/(<link rel="canonical"[^>]*\/>\n)/, `$1${description[0]}`);
  }

  if (!html.includes('hreflang')) {
    const alternates = previous.match(/(?:<link rel="alternate" hreflang="[^"]*"[^>]*\/>\n)+/);
    if (alternates) {
      const anchor = html.includes('name="description"')
        ? /(<meta name="description"[^>]*\/>\n)/
        : /(<link rel="canonical"[^>]*\/>\n)/;
      html = html.replace(anchor, `$1${alternates[0]}`);
    }
  }

  const previousLogo = previous.match(/<img alt="COSYlanguages logo"[^>]*>/);
  if (previousLogo && previousLogo[0].includes('loading=')) {
    html = html.replace(/<img alt="COSYlanguages logo"[^>]*\/>/, previousLogo[0]);
  }

  return html;
}

function buildSessionsForClub(clubSlug, isGated = false) {
  const targetDir = path.join(__dirname, `../sessions/${clubSlug}`);
  if (!fs.existsSync(targetDir)) return;

  const files = fs.readdirSync(targetDir);
  const mdFiles = files.filter(f => f.endsWith('.md'));

  console.log(`Found ${mdFiles.length} Markdown session files in sessions/${clubSlug}/`);

  for (const file of mdFiles) {
    const slug = file.replace(/\.md$/, '');
    const mdPath = path.join(targetDir, file);
    const htmlPath = path.join(targetDir, `${slug}.html`);

    try {
      const data = parseMarkdownFile(mdPath);
      const sid = `session-${clubSlug}-${slug}`;
      const htmlContent = isGated
        ? generateGatedSessionHtml(data, clubSlug, sid)
        : generateSessionHtml(data, clubSlug, slug);
      fs.writeFileSync(htmlPath, stampHtml(carryForward(htmlPath, htmlContent)).html, 'utf8');
      console.log(`[Generated] ${htmlPath}`);

      updateCatalog(clubSlug, slug, data);
      console.log(`[Catalog Updated] ${clubSlug}/${slug}`);
    } catch (err) {
      console.error(`Error processing ${file}:`, err);
    }
  }
}

function buildMindMattersSessions() {
  buildSessionsForClub('mind-matters');
}

function generateGatedSessionHtml(data, clubSlug = 'mind-matters', sessionId = '') {
  const templatePath = path.join(__dirname, '../templates/gated-session.html');
  let html = fs.readFileSync(templatePath, 'utf8');

  const config = CLUB_CONFIGS[clubSlug] || CLUB_CONFIGS['mind-matters'];
  const pageTitle = data.page_title || `${data.title} : COSYlanguages`;
  const themeClass = data.theme_class || 'theme-mind';
  const heroStyle = data.hero_background ? ` style="background: ${data.hero_background};"` : '';
  const clubTag = data.club_tag || config.tag;
  const decoratorIcon = data.decorator_icon || '🎙️';
  const breadcrumbCurrent = data.breadcrumbs_current || data.title;
  const duration = data.duration || '60 minutes';
  const languages = data.languages || '🇬🇧 English';
  const topicKey = data.topic ? 'Topic' : (data.theme ? 'Theme' : (data.resources ? 'Resources' : 'Topic'));
  const topicValue = data.topic || data.theme || data.resources || '';
  const metaTopicHtml = topicValue ? `<div class="meta-item"><p class="meta-label">${topicKey}</p><p>${topicValue}</p></div>` : '';
  const summary = (data.description || data.summary || '').replace(/<[^>]+>/g, '').trim();

  const sid = sessionId || `session-${clubSlug}-${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const vocabCardsHtml = (data.vocabulary || []).map(v => `
<div class="vocab-card">
<div class="vocab-word">${v.word}</div>
<div class="vocab-def">${v.definition}</div>
<div class="vocab-example">${v.example}</div>
</div>`).join('');

  html = html
    .replace('{{LANG}}', 'en')
    .replace('{{SESSION_ID}}', sid)
    .replace('{{PAGE_TITLE}}', pageTitle)
    .replace('{{CLUB_CSS}}', config.css)
    .replace('{{THEME_CLASS}}', themeClass)
    .replace('{{HERO_STYLE}}', heroStyle)
    .replace(/{{CLUB_TAG}}/g, clubTag)
    .replace('{{DECORATOR_ICON}}', decoratorIcon)
    .replace('{{TITLE}}', data.title)
    .replace('{{DATE}}', data.date || '')
    .replace(/{{CLUB_HREF}}/g, config.href)
    .replace('{{BREADCRUMB_CURRENT}}', breadcrumbCurrent)
    .replace('{{DURATION}}', duration)
    .replace('{{LANGUAGES}}', languages)
    .replace('{{LEVEL}}', data.level || 'B1-B2')
    .replace('{{META_TOPIC_HTML}}', metaTopicHtml)
    .replace('{{SUMMARY}}', summary)
    .replace('{{VOCABULARY_HTML}}', vocabCardsHtml);

  return html;
}

function buildAllSessions(isGated = false) {
  const clubs = Object.keys(CLUB_CONFIGS);
  for (const clubSlug of clubs) {
    buildSessionsForClub(clubSlug, isGated);
  }
}

if (require.main === module) {
  const isGated = process.argv.includes('--gated');
  buildAllSessions(isGated);
}

module.exports = {
  CLUB_CONFIGS,
  buildAllSessions,
  buildSessionsForClub,
  buildMindMattersSessions,
  generateSessionHtml,
  generateGatedSessionHtml,
  parseMarkdownFile
};
