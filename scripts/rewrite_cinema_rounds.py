#!/usr/bin/env python3
"""Replace generic cinema analysis prompts with film- and vocabulary-specific rounds."""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SESSIONS = ROOT / "sessions" / "cinema-club"
VOCAB = json.loads((ROOT / "data" / "cinema-vocabulary.json").read_text(encoding="utf-8"))
MARKER = "<!-- cinema-rounds:v2 -->"

R1 = [
    "In <em>{title}</em>, the line “{example}” uses <strong>{term}</strong>. What does that word reveal about {protagonist}'s situation in {setting}?",
    "The film pairs <strong>{term}</strong> with its opposite <strong>{antonym}</strong>. Where does {protagonist} move from one to the other, and what causes the shift?",
    "Read the definition of <strong>{term}</strong>: “{definition}”. Which scene in <em>{title}</em> tests that definition most directly? Use one visual detail.",
    "In <em>{title}</em>, the word <strong>{term}</strong> appears near {motif}. What does that proximity suggest about the film's themes?",
    "The conflict is {conflict}. Where does the word <strong>{term}</strong> appear, and how does it make that conflict harder for {protagonist}?",
    "Which character in <em>{title}</em> would use <strong>{term}</strong> most naturally, and which would avoid it? Explain with a line.",
    "Compare the words <strong>{term}</strong> and <strong>{antonym}</strong>. Which one drives the ending of <em>{title}</em>, and which one is left behind?",
    "The grammar focus is {grammar}. Find one sentence where that structure changes the force of the word <strong>{term}</strong>. Explain the effect.",
    "If you removed the word <strong>{term}</strong> from the script, which scene would collapse? Why?",
    "Which of the ten words best captures the central theme of <em>{title}</em>? Defend your choice with one quote and one scene.",
]

R2 = [
    "The film uses the word <strong>{term}</strong> as a visual or verbal motif. Where do you see it, and what does it make you feel?",
    "Does <strong>{term}</strong> mean the same in your culture as in <em>{title}</em>? Give an example.",
    "The opposite of the word <strong>{term}</strong> is <strong>{antonym}</strong>. Which one does the ending leave us with? Use evidence.",
    "The line “{example}” is a turning point. How do camera, sound, or editing support the meaning of the word <strong>{term}</strong> there?",
    "Which character treats <strong>{term}</strong> as a strength, and which treats it as a weakness? Argue with one scene.",
    "The grammar focus ({grammar}) shapes how we understand the word <strong>{term}</strong>. Identify one sentence and explain its effect.",
    "The film sets the word <strong>{term}</strong> alongside {motif}. What does that juxtaposition suggest about {conflict}?",
    "Which scene would be stronger if the word <strong>{term}</strong> were replaced by <strong>{antonym}</strong>? Explain.",
    "The title <em>{title}</em> and the word <strong>{term}</strong> are connected. What does the title promise, and does the film deliver it?",
    "Choose two words from today's list and explain how they create the atmosphere of <em>{title}</em>. Use one quote for each.",
]

P1 = [
    "Have you ever needed <strong>{term}</strong> in a real conversation? What happened?",
    "Which of the two, <strong>{term}</strong> or <strong>{antonym}</strong>, describes your own experience more closely?",
    "What image or memory helps you remember <strong>{term}</strong>?",
    "Would you use <strong>{term}</strong> to describe someone you know? Who?",
    "What would you have done in {protagonist}'s place when <strong>{term}</strong> became central?",
    "Which word in your language is closest to <strong>{term}</strong>?",
    "When did you last see <strong>{term}</strong> change a situation in real life?",
    "How would you explain <strong>{term}</strong> to a friend who has not seen the film?",
    "Which scene made <strong>{term}</strong> memorable for you?",
    "Which word from today would you like to use more confidently?",
]

P2 = [
    "If you directed that scene, how would you show <strong>{term}</strong> without words?",
    "Which word in your language is closest to <strong>{term}</strong>, and what does it miss?",
    "Would you have chosen the opposite ending? Why?",
    "What would you change about that scene?",
    "Have you seen <strong>{term}</strong> in someone you know?",
    "How would you rewrite that sentence in a simpler way?",
    "Which pairing would you choose for a film about your own life?",
    "Would that change the genre? How?",
    "What title would you give the film after watching it?",
    "Which atmosphere would you like to create in your own creative work?",
]


def text(fragment: str) -> str:
    value = re.sub(r"<[^>]+>", " ", fragment)
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def esc(value: str) -> str:
    return html.escape(str(value), quote=True)


WARM = [
    "Look at the first minute of <em>{title}</em>. Which detail of {setting} tells you what kind of story this will be?",
    "What does <em>{title}</em> show us about {protagonist} before the first line of dialogue?",
]


def replace_warm(page: str, meta: dict) -> str:
    start = page.index('id="s-warm"')
    end = page.index('id="s-r1"', start)
    section = page[start:end]
    match = re.search(r'<ul class="round-questions">.*?</ul>', section, re.S)
    if not match:
        return page
    values = {key: esc(meta[key]) for key in ("title", "setting", "protagonist")}
    items = "\n".join(f"            <li>{template.format(**values)}</li>" for template in WARM)
    new_ul = f'<ul class="round-questions">\n{items}\n          </ul>'
    new_section = section[:match.start()] + new_ul + section[match.end():]
    return page[:start] + new_section + page[end:]


def parse_vocab(page: str, film_id: str) -> list[dict]:
    data = VOCAB.get(film_id)
    if not data:
        base = re.sub(r"-(intermediate|upper-intermediate)$", "", film_id)
        data = VOCAB.get(base)
    if data:
        units = []
        for unit in data["units"]:
            units.append({
                "term": unit["term"],
                "definition": unit.get("definition", "").rstrip(". "),
                "example": unit.get("example", ""),
                "antonym": unit.get("antonym", ""),
            })
        if len(units) >= 10:
            return units[:10]

    start = page.find('<div class="vocab-grid-10">')
    end = page.find("</section>", start)
    section = page[start:end]
    words = [text(x) for x in re.findall(r'<div class="vocab-word">(.*?)</div>', section, re.S)]
    defs = [text(x) for x in re.findall(r'<div class="vocab-def">(.*?)</div>', section, re.S)]
    examples = [text(x) for x in re.findall(r'<div class="vocab-example">(.*?)</div>', section, re.S)]
    units = []
    for index, word in enumerate(words[:10]):
        term, _, antonym = word.partition("≠")
        definition = defs[index] if index < len(defs) else ""
        definition = re.sub(r"^\([^)]*\)\s*", "", definition)
        main_def, _, _ = definition.partition("≠")
        units.append({
            "term": term.strip(),
            "definition": main_def.strip().rstrip(". "),
            "example": examples[index].strip("“”\"") if index < len(examples) else "",
            "antonym": antonym.strip(),
        })
    return units


def parse_meta(page: str) -> dict:
    title = text(re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S).group(1))
    level_match = re.search(r"<title>.*?\(([^)]+)\)", page, re.S)
    level = level_match.group(1).strip() if level_match else ""
    grammar_match = re.search(r"<h4[^>]*>\s*Grammar[^<]*</h4>\s*<p[^>]*>(.*?)</p>", page, re.S)
    grammar = text(grammar_match.group(1)) if grammar_match else "the target grammar"

    slate = {}
    for label, key in (("Protagonist", "protagonist"), ("Setting", "setting"),
                       ("Core Conflict", "conflict"), ("Conflict", "conflict"),
                       ("Main Conflict", "conflict")):
        match = re.search(
            rf'<div class="cinema-slate-item">\s*<strong>{label}</strong>\s*<span>(.*?)</span>',
            page,
            re.S,
        )
        if match:
            slate[key] = text(match.group(1))
    return {
        "title": title,
        "level": level,
        "grammar": grammar,
        "protagonist": slate.get("protagonist") or "the protagonist",
        "setting": slate.get("setting") or "the film's world",
        "conflict": slate.get("conflict") or "the central conflict",
    }


def motifs_from(page: str, meta: dict) -> list[str]:
    start = page.index('id="s-r1"')
    end = page.index('id="s-director"', start) if 'id="s-director"' in page[start:] else page.index('</main>', start)
    section = page[start:end]
    excluded = {
        meta["title"], meta["grammar"], "Protagonist", "Setting", "Conflict",
        "Grammar", "Grammar Focus", "Level", "Duration", "Language",
        "Synonyms / antonyms to stretch your answer:", "its opposite",
    }
    values = []
    for value in re.findall(r"<strong>(.*?)</strong>", section, re.S):
        clean = text(value)
        if clean and clean not in values and clean not in excluded and len(clean) < 70:
            values.append(clean)
    return values[:6]


def item(main: str, personal: str) -> str:
    return (
        '          <div class="round-item"><div class="round-item-main">' + main + "</div>\n"
        '<div class="round-item-personal">★ ' + personal + "</div>\n"
        "          </div>"
    )


def build_items(templates: list[str], personal: list[str], units: list[dict], meta: dict, motifs: list[str], offset: int) -> str:
    rows = []
    for index in range(10):
        unit = units[(index + offset) % 10]
        template = templates[(index + offset * 2) % 10]
        personal_template = personal[(index + offset) % 10]
        motif = next(
            (m for m in motifs if m.lower() not in {unit["term"].lower(), unit["antonym"].lower()}),
            "the film's central image",
        )
        values = {
            "term": esc(unit["term"]),
            "definition": esc(unit["definition"]),
            "example": esc(unit["example"]),
            "antonym": esc(unit["antonym"] or "its opposite"),
            "title": esc(meta["title"]),
            "grammar": esc(meta["grammar"]),
            "protagonist": esc(meta["protagonist"]),
            "setting": esc(meta["setting"]),
            "conflict": esc(meta["conflict"]),
            "motif": esc(motif),
        }
        rows.append(item(template.format(**values), personal_template.format(**values)))
    return "\n".join(rows)


def replace_round(page: str, start_id: str, end_ids: list[str], block: str) -> str:
    start = page.index(f'id="{start_id}"')
    end = len(page)
    for end_id in end_ids:
        try:
            end = page.index(f'id="{end_id}"', start)
            break
        except ValueError:
            continue
    section = page[start:end]
    pattern = re.compile(
        r'<div class="round-item">\s*<div class="round-item-main">.*?</div>\s*'
        r'<div class="round-item-personal">.*?</div>\s*</div>',
        re.S,
    )
    matches = list(pattern.finditer(section))
    if len(matches) != 10:
        return page
    new_section = section[:matches[0].start()] + block + section[matches[-1].end():]
    return page[:start] + new_section + page[end:]


def main() -> int:
    force = "--force" in sys.argv
    changed = 0
    skipped = 0
    for path in sorted(SESSIONS.glob("*.html")):
        page = path.read_text(encoding="utf-8")
        if 'id="s-r1"' not in page or 'id="s-r2"' not in page:
            continue
        lang_match = re.search(r'<html[^>]*lang="([^"]+)"', page)
        if lang_match and not lang_match.group(1).lower().startswith("en"):
            skipped += 1
            continue
        if MARKER in page and not force:
            continue
        units = parse_vocab(page, path.stem)
        if len(units) < 10:
            print(f"skip {path.name}: only {len(units)} vocabulary units", file=sys.stderr)
            skipped += 1
            continue
        meta = parse_meta(page)
        motifs = motifs_from(page, meta)
        offset = sum(ord(c) for c in path.stem) % 10
        r1 = build_items(R1, P1, units, meta, motifs, offset)
        r2 = build_items(R2, P2, units, meta, motifs, offset + 3)
        page = replace_warm(page, meta)
        page = replace_round(page, "s-r1", ["s-lst", "s-r2", "s-director", "s-mistakes"], r1)
        page = replace_round(page, "s-r2", ["s-director", "s-mistakes"], r2)

        stretch = " · ".join(
            f'{esc(u["term"])} = {esc(u["antonym"])}' if u["antonym"] else f'{esc(u["term"])} — {esc(u["definition"])}'
            for u in units[:6]
        )
        page = re.sub(
            r'(<div class="frame-box synonym-box">\s*<strong>Synonyms / antonyms to stretch your answer:</strong>\s*<code>).*?(</code>)',
            lambda m: m.group(1) + stretch + m.group(2),
            page,
            flags=re.S,
        )
        if MARKER not in page:
            page = page.replace("</head>", f"{MARKER}\n</head>", 1)
        path.write_text(page, encoding="utf-8")
        changed += 1
    print(f"Rewrote {changed} cinema page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
