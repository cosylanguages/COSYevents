#!/usr/bin/env node
/**
 * scripts/test_localized_wheels.js
 * Structure and parity checks for the translated daily wheels.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'data', 'wheels');
const BANDS = ['a1', 'a2', 'b1-b2', 'c1-c2'];
const LOCALES = ['fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const BASE = fs.readdirSync(ROOT)
    .filter((name) => name.endsWith('.json'))
    .sort();

assert(BASE.length === 7, 'seven English wheels required');

for (const locale of LOCALES) {
    const dir = path.join(ROOT, locale);
    assert(fs.existsSync(dir), `${locale}: localized wheel directory required`);

    const files = fs.readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
    assert.deepStrictEqual(files, BASE, `${locale}: must mirror the seven English wheels`);

    for (const file of files) {
        const base = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf-8'));
        const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

        assert.deepStrictEqual(Object.keys(data).sort(), Object.keys(base).sort(), `${locale}/${file}: top-level keys`);
        assert.strictEqual(data.lang, locale, `${locale}/${file}: lang`);
        assert.strictEqual(data.title, data.title.trim(), `${locale}/${file}: title`);
        assert.notStrictEqual(data.title, base.title, `${locale}/${file}: title must be translated`);
        assert.deepStrictEqual(data.bands, BANDS, `${locale}/${file}: bands`);
        assert.deepStrictEqual(data.task, base.task, `${locale}/${file}: task metadata`);
        assert.deepStrictEqual(data.rules, base.rules, `${locale}/${file}: rules metadata`);
        assert.strictEqual(data.prompts.length, 40, `${locale}/${file}: 40 prompts`);

        const ids = new Set();
        for (const band of BANDS) {
            const pool = data.prompts.filter((p) => p.band === band);
            assert.strictEqual(pool.length, 10, `${locale}/${file}/${band}: ten prompts`);
            for (const prompt of pool) {
                assert(prompt.id.startsWith(`${locale}:wheel-${base.id}:${band}:`), `${prompt.id}: id must name locale, wheel and band`);
                assert(!ids.has(prompt.id), `${prompt.id}: duplicate id`);
                ids.add(prompt.id);
                assert.strictEqual(prompt.lang, locale, `${prompt.id}: prompt lang`);
                assert(prompt.prompt && prompt.prompt.trim(), `${prompt.id}: prompt`);
                assert(Array.isArray(prompt.follow_ups) && prompt.follow_ups.length, `${prompt.id}: follow-ups`);
                assert(Array.isArray(prompt.structures) && prompt.structures.length, `${prompt.id}: structures`);
                assert(Array.isArray(prompt.vocabulary) && prompt.vocabulary.length >= 3, `${prompt.id}: vocabulary`);
            }
        }

        for (const basePrompt of base.prompts) {
            const translated = data.prompts.find((p) => p.id.endsWith(basePrompt.id.slice(basePrompt.id.indexOf(':wheel-'))));
            assert(translated, `${locale}/${file}: missing ${basePrompt.id}`);
            assert.strictEqual(translated.follow_ups.length, basePrompt.follow_ups.length, `${translated.id}: follow-up count`);
            assert.strictEqual(translated.structures.length, basePrompt.structures.length, `${translated.id}: structure count`);
            assert.strictEqual(translated.vocabulary.length, basePrompt.vocabulary.length, `${translated.id}: vocabulary count`);
            assert.strictEqual(Boolean(translated.side_a), Boolean(basePrompt.side_a), `${translated.id}: side_a parity`);
            assert.strictEqual(Boolean(translated.side_b), Boolean(basePrompt.side_b), `${translated.id}: side_b parity`);
            assert.strictEqual(Boolean(translated.attribution), Boolean(basePrompt.attribution), `${translated.id}: attribution parity`);
            assert.strictEqual(Boolean(translated.sing), Boolean(basePrompt.sing), `${translated.id}: sing parity`);
        }
    }
    console.log(`  PASS: ${locale} — 7 wheels, 40 prompts each, structure matches English`);
}

console.log('✧ Localized daily wheel tests passed');
