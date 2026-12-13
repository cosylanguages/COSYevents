#!/usr/bin/env node
/*
 * Derives the product taxonomy for the session catalog.
 *
 * A product family is one of the five event products (Speaking Clubs, Cinema
 * Nights, Karaoke Nights, Game Evenings, Special Nights). A speaking-club
 * theme or level is a strand inside Speaking Clubs, not a sibling product.
 * Target language and CEFR level are product variants, so both are carried
 * explicitly on every session.
 *
 * Usage:
 *   node scripts/build_product_taxonomy.js
 *   node scripts/build_product_taxonomy.js --check
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SESSIONS_PATH = path.join(ROOT, 'data/sessions.json');
const CONFIG_PATH = path.join(ROOT, 'data/product-families.json');
const OUTPUT_PATH = path.join(ROOT, 'data/session-taxonomy.json');

function die(message) {
  console.error('Product taxonomy: ' + message);
  process.exit(1);
}

function buildMaps(config) {
  const familyByFormat = new Map();
  const seriesByClub = new Map();
  const languageByLabel = new Map();

  for (const family of config.families) {
    if (!Array.isArray(family.formats)) die(`family ${family.id} must define formats`);
    for (const format of family.formats) {
      if (familyByFormat.has(format)) die(`format ${format} belongs to two families`);
      familyByFormat.set(format, family.id);
    }

    if (Array.isArray(family.strands)) {
      for (const strand of family.strands) {
        if (!strand.catalog_club) die(`strand ${strand.id} must define catalog_club`);
        if (seriesByClub.has(strand.catalog_club)) {
          die(`catalog club ${strand.catalog_club} belongs to two series`);
        }
        seriesByClub.set(strand.catalog_club, strand.id);
      }
    }

    if (family.catalog_club) {
      if (!family.series_id) die(`family ${family.id} must define series_id`);
      if (seriesByClub.has(family.catalog_club)) {
        die(`catalog club ${family.catalog_club} belongs to two series`);
      }
      seriesByClub.set(family.catalog_club, family.series_id);
    }
  }

  for (const language of config.languages) {
    languageByLabel.set(language.label, language.code);
  }

  return { familyByFormat, seriesByClub, languageByLabel };
}

function normalizeLevelCode(level) {
  return String(level || '').replace(/[–—]/g, '-').trim();
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function main() {
  const check = process.argv.includes('--check');
  const config = readJson(CONFIG_PATH);
  const catalog = readJson(SESSIONS_PATH);

  if (!Array.isArray(catalog)) die('data/sessions.json must be an array');
  if (!Array.isArray(config.families)) die('data/product-families.json has no families');
  if (!Array.isArray(config.languages)) die('data/product-families.json has no languages');
  if (!Array.isArray(config.levels)) die('data/product-families.json has no levels');

  const { familyByFormat, seriesByClub, languageByLabel } = buildMaps(config);
  const families = new Map(config.families.map(f => [f.id, f]));
  const languages = new Map(config.languages.map(l => [l.code, l]));
  const levels = new Map(config.levels.map(l => [l.code, l]));
  const familyOrder = new Map(config.families.map((f, i) => [f.id, i]));
  const languageOrder = new Map(config.languages.map((l, i) => [l.code, i]));
  const levelOrder = new Map(config.levels.map((l, i) => [l.code, i]));

  const speakingFamily = families.get('speaking-clubs');
  if (!speakingFamily || !Array.isArray(speakingFamily.strands)) {
    die('speaking-clubs must define its strands');
  }
  const strands = new Map(speakingFamily.strands.map(s => [s.id, s]));

  const sessions = catalog.map((session, index) => {
    const label = `data/sessions.json[${index}] (${session.href || 'missing href'})`;
    const familyId = familyByFormat.get(session.format);
    if (!familyId) die(`${label}: unknown format ${JSON.stringify(session.format)}`);
    const family = families.get(familyId);
    if (!family) die(`${label}: family ${familyId} is not in product-families.json`);

    const series = seriesByClub.get(session.club);
    if (!series) die(`${label}: unknown club ${JSON.stringify(session.club)}`);

    let seriesKind = null;
    if (familyId === 'speaking-clubs') {
      const strand = strands.get(series);
      if (!strand) die(`${label}: series ${series} is not a Speaking Clubs strand`);
      seriesKind = strand.kind;
    }

    const languageCode = languageByLabel.get(session.lang);
    if (!languageCode) die(`${label}: unknown language ${JSON.stringify(session.lang)}`);
    const language = languages.get(languageCode);
    if (!language) die(`${label}: language ${languageCode} is not in product-families.json`);

    const levelCode = normalizeLevelCode(session.level);
    const level = levels.get(levelCode);
    if (!level) die(`${label}: unknown level ${JSON.stringify(session.level)}`);

    return {
      href: session.href,
      title: session.title,
      product_family: familyId,
      family_label: family.label,
      series,
      series_label: session.club,
      series_kind: seriesKind,
      language_code: languageCode,
      language_label: language.label,
      level_code: level.code,
      level_label: level.label,
      level_min: level.min,
      level_max: level.max,
      product_key: `${familyId}/${series}/${languageCode}/${level.code}`
    };
  });

  const matrixMap = new Map();
  for (const session of sessions) {
    const key = `${session.product_family}|${session.language_code}|${session.level_code}`;
    if (!matrixMap.has(key)) {
      matrixMap.set(key, {
        product_family: session.product_family,
        family_label: session.family_label,
        language_code: session.language_code,
        language_label: session.language_label,
        level_code: session.level_code,
        level_label: session.level_label,
        level_min: session.level_min,
        level_max: session.level_max,
        count: 0,
        series: new Set()
      });
    }
    const row = matrixMap.get(key);
    row.count += 1;
    row.series.add(session.series_label);
  }

  const matrix = [...matrixMap.values()]
    .map(row => ({ ...row, series: [...row.series].sort() }))
    .sort((a, b) => {
      return (familyOrder.get(a.product_family) - familyOrder.get(b.product_family)) ||
        (languageOrder.get(a.language_code) - languageOrder.get(b.language_code)) ||
        (a.level_min - b.level_min) ||
        (a.level_max - b.level_max) ||
        a.level_code.localeCompare(b.level_code);
    });

  const familyCounts = config.families.map(family => {
    const familySessions = sessions.filter(s => s.product_family === family.id);
    const seriesCounts = new Map();
    for (const session of familySessions) {
      seriesCounts.set(session.series, (seriesCounts.get(session.series) || 0) + 1);
    }
    return {
      id: family.id,
      label: family.label,
      count: familySessions.length,
      languages: [...new Set(familySessions.map(s => s.language_code))]
        .sort((a, b) => languageOrder.get(a) - languageOrder.get(b)),
      levels: [...new Set(familySessions.map(s => s.level_code))]
        .sort((a, b) => (levelOrder.get(a) - levelOrder.get(b))),
      series: family.id === 'speaking-clubs'
        ? family.strands.map(strand => ({
          id: strand.id,
          label: strand.label,
          kind: strand.kind,
          count: seriesCounts.get(strand.id) || 0
        }))
        : [...seriesCounts.entries()].map(([id, count]) => ({
          id,
          label: family.catalog_club || family.legacy_label || family.label,
          kind: null,
          count
        }))
    };
  });

  const languageCounts = config.languages.map(language => ({
    code: language.code,
    label: language.label,
    native: language.native,
    count: sessions.filter(s => s.language_code === language.code).length
  }));

  const levelCounts = config.levels.map(level => ({
    code: level.code,
    label: level.label,
    min: level.min,
    max: level.max,
    count: sessions.filter(s => s.level_code === level.code).length
  }));

  const output = {
    schema_version: 1,
    updated: config.updated,
    source: 'data/sessions.json',
    taxonomy: 'data/product-families.json',
    session_count: sessions.length,
    families: familyCounts,
    languages: languageCounts,
    levels: levelCounts,
    matrix,
    sessions
  };

  const serialized = JSON.stringify(output, null, 2) + '\n';

  if (check) {
    if (!fs.existsSync(OUTPUT_PATH)) {
      die('data/session-taxonomy.json is missing; run node scripts/build_product_taxonomy.js');
    }
    const current = fs.readFileSync(OUTPUT_PATH, 'utf8');
    if (current !== serialized) {
      die('data/session-taxonomy.json is stale; run node scripts/build_product_taxonomy.js');
    }
    console.log(`Product taxonomy OK (${sessions.length} sessions)`);
    return;
  }

  fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
  console.log(`Product taxonomy written: ${sessions.length} sessions, ${matrix.length} family/language/level cells`);
  for (const family of familyCounts) {
    const longReads = family.id === 'speaking-clubs'
      ? family.series.find(s => s.id === 'long-reads')
      : null;
    const suffix = longReads ? ` (Long Reads ${longReads.count})` : '';
    console.log(`  ${family.id}: ${family.count}${suffix}`);
  }
  console.log('  languages: ' + languageCounts.filter(l => l.count).map(l => `${l.code}=${l.count}`).join(', '));
  console.log('  levels: ' + levelCounts.filter(l => l.count).map(l => `${l.code}=${l.count}`).join(', '));
}

main();
