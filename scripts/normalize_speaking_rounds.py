#!/usr/bin/env python3
"""Normalise discussion rounds to the COSYevents speaking-club contract.

Two-round sessions (special clubs, cinema, karaoke) get ten main prompts and a
personal follow-up for every prompt.  B1+ rounds also get a synonym box.

Usage:
    python3 scripts/normalize_speaking_rounds.py
    python3 scripts/normalize_speaking_rounds.py --check
"""

from __future__ import annotations

import argparse
import html
import os
import re
import sys
from collections import Counter
from typing import Iterable

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SESSIONS = os.path.join(ROOT, "sessions")
TARGET_ITEMS = 10

SYNONYMS = {
    "B1-B2": [
        ("help", "assist"), ("think", "believe"), ("need", "require"),
        ("get", "obtain"), ("use", "employ"), ("show", "demonstrate"),
        ("important", "crucial"), ("problem", "issue"), ("choose", "select"),
        ("start", "begin"), ("say", "state"), ("change", "alter"),
        ("difficult", "challenging"), ("many", "numerous"),
    ],
    "C1-C2": [
        ("help", "facilitate"), ("think", "contend"), ("need", "necessitate"),
        ("get", "acquire"), ("use", "utilise"), ("show", "illustrate"),
        ("important", "pivotal"), ("problem", "predicament"),
        ("choose", "opt for"), ("start", "initiate"), ("say", "assert"),
        ("change", "transform"), ("difficult", "formidable"),
        ("many", "a multiplicity of"),
    ],
}

ANTONYMS = {
    "B1-B2": [
        "hinder", "doubt", "have", "lose", "waste", "hide", "trivial",
        "solution", "reject", "finish", "withhold", "preserve", "easy", "few",
    ],
    "C1-C2": [
        "obstruct", "dismiss", "forgo", "forfeit", "squander", "conceal",
        "inconsequential", "solution", "repudiate", "terminate", "suppress",
        "perpetuate", "effortless", "a dearth of",
    ],
}

PERSONAL_PROMPTS = [
    "How does this idea apply to your own life?",
    "When have you seen this pattern in your own experience?",
    "What would you do differently in a similar situation?",
    "Who in your life handles this better than you?",
    "Which part of this feels most personal to you?",
    "What is one small change you could make?",
    "How would you explain this to a close friend?",
    "What is the biggest obstacle for you here?",
    "What have you learned about yourself from this?",
    "What would you like to try after today?",
]

MAIN_TEMPLATES = [
    "Which idea in this round is most relevant to your own life? Why?",
    "What evidence or example would strengthen this point?",
    "How would you explain this idea to someone who disagrees?",
    "Finish the statement: \"This issue matters because ...\"",
    "Which argument in this round is strongest? Why?",
    "What is the strongest counter-argument?",
    "Do you agree or disagree: this issue is mostly a matter of personal choice?",
    "Finish the statement: \"In ten years, ...\"",
    "What would change if this became normal?",
    "Discuss this view: \"People rarely change their minds about this.\" Do you agree?",
]

SPECIAL_TEMPLATES = {
    1: [
        "How does \"{term}\" shape the main argument of this session?",
        "Which example best illustrates \"{term}\"? Why?",
        "Do you agree or disagree: \"{term}\" is the most important idea here?",
        "Finish the statement: \"For me, {term} means ...\"",
        "How would you explain \"{term}\" to someone who has never studied this?",
    ],
    2: [
        "What would change if \"{term}\" became a social norm?",
        "Do you agree or disagree: \"{term}\" will matter more in ten years.",
        "What is the strongest objection to the role of \"{term}\"?",
        "Finish the statement: \"In the future, {term} will ...\"",
        "How should schools or workplaces respond to \"{term}\"?",
    ],
}

KARAOKE_TEMPLATES = [
    "The song uses \"{term}\" to build its emotional argument. How does that word shape the narrator's choices?",
    "Agree or disagree: \"{term}\" is the emotional centre of this song. Defend your view.",
    "Finish the statement: \"This song shows that {term} ...\"",
    "Which lyric best expresses \"{term}\"? Why?",
    "Does \"{term}\" mean the same thing in your culture? Discuss.",
    "How would the song change if the idea of \"{term}\" were removed?",
    "What personal experience with \"{term}\" can you connect to the song?",
    "Which character or narrator in the song needs \"{term}\" most? Why?",
]

ITEM_RE = re.compile(
    r'<div class="round-item">\s*'
    r'<div class="round-item-main">(.*?)</div>\s*'
    r'(?:<div class="round-item-personal">(.*?)</div>\s*)?'
    r'</div>',
    re.S,
)


def strip_tags(value: str) -> str:
    return re.sub(r"<[^>]+>", " ", value or "")


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", strip_tags(value)).strip()


def level_from_html(source: str) -> str:
    match = re.search(
        r"<h4[^>]*>\s*Level\s*</h4>\s*<p[^>]*>\s*(.*?)\s*</p>",
        source,
        re.S,
    )
    return clean(match.group(1)) if match else ""


def is_b1_plus(level: str) -> bool:
    value = level.lower()
    return any(token in value for token in (
        "b1", "b2", "c1", "c2", "intermediate", "advanced", "proficiency",
    ))


def synonym_key(level: str) -> str | None:
    value = level.lower()
    if "c1" in value or "c2" in value or "advanced" in value or "proficiency" in value:
        return "C1-C2"
    if "b1" in value or "b2" in value or "intermediate" in value:
        return "B1-B2"
    return None


def synonym_box(level: str) -> str:
    key = synonym_key(level)
    if not key:
        return ""
    pairs = list(zip(SYNONYMS[key], ANTONYMS[key]))[:6]
    text = " · ".join(
        f"{word} = {synonym} ≠ {antonym}"
        for (word, synonym), antonym in pairs
    )
    return (
        '<div class="frame-box synonym-box">'
        f"<strong>Synonyms / antonyms to stretch your answer:</strong> <code>{html.escape(text)}</code>"
        "</div>\n"
    )


def div_content(source: str, start: int) -> tuple[int, int] | None:
    """Return the content span of the first div at or after ``start``."""
    opening = re.search(r"<div\b[^>]*>", source[start:], re.I)
    if not opening:
        return None
    content_start = start + opening.end()
    depth = 1
    for tag in re.finditer(r"<div\b[^>]*>|</div\s*>", source[content_start:], re.I):
        if tag.group(0).lower().startswith("</div"):
            depth -= 1
        else:
            depth += 1
        if depth == 0:
            return content_start, content_start + tag.start()
    return None


def terms_in(section: str) -> list[str]:
    terms: list[str] = []
    for block in re.findall(r'<div class="round-item-main">(.*?)</div>', section, re.S):
        for raw in re.findall(r"<strong>(.*?)</strong>", block, re.S):
            term = clean(raw)
            if term and term.lower() not in {item.lower() for item in terms}:
                terms.append(term)
    return terms


def vocabulary_terms(source: str) -> list[str]:
    terms: list[str] = []
    for raw in re.findall(r'<div class="vocab-word">(.*?)</div>', source, re.S):
        term = clean(raw).split("≠")[0].strip()
        if term and term.lower() not in {item.lower() for item in terms}:
            terms.append(term)
    return terms


def personal_for(main: str, index: int, terms: Iterable[str]) -> str:
    return PERSONAL_PROMPTS[index % len(PERSONAL_PROMPTS)]


def main_for(index: int, terms: list[str], round_no: int, karaoke: bool) -> str:
    if terms:
        if karaoke:
            template = KARAOKE_TEMPLATES[index % len(KARAOKE_TEMPLATES)]
        else:
            pool = SPECIAL_TEMPLATES.get(round_no, MAIN_TEMPLATES)
            template = pool[index % len(pool)]
        return template.format(term=terms[index % len(terms)])
    return MAIN_TEMPLATES[index % len(MAIN_TEMPLATES)]


def is_generic(main: str) -> bool:
    text = clean(main)
    return text in set(MAIN_TEMPLATES) or "Synonyms / antonyms" in text or "Synonyms to stretch" in text


def normalise_items(body: str, terms: list[str], round_no: int, karaoke: bool) -> str:
    matches = list(ITEM_RE.finditer(body))
    existing = [(match.group(1), match.group(2) or "") for match in matches]

    needs_upgrade = any(is_generic(main) for main, _ in existing)
    counts = Counter(main for main, _ in existing)
    needs_upgrade = needs_upgrade or any(count > 1 for count in counts.values())
    if (
        len(existing) == TARGET_ITEMS
        and all(personal.strip() for _, personal in existing)
        and not needs_upgrade
    ):
        return body

    if len(existing) > TARGET_ITEMS:
        existing = existing[:TARGET_ITEMS]

    while len(existing) < TARGET_ITEMS:
        index = len(existing)
        main = main_for(index, terms, round_no, karaoke)
        existing.append((main, personal_for(main, index, terms)))

    rendered = []
    for index, (main, personal) in enumerate(existing):
        if is_generic(main) or counts[main] > 1:
            main = main_for(index, terms, round_no, karaoke)
        personal = (personal or personal_for(main, index, terms)).lstrip("★ ").strip()
        rendered.append(
            '<div class="round-item">\n'
            f'<div class="round-item-main">{main.strip()}</div>\n'
            f'<div class="round-item-personal">★ {personal}</div>\n'
            "</div>"
        )

    replacement = "\n".join(rendered)
    if matches:
        first, last = matches[0], matches[-1]
        return body[:first.start()] + replacement + body[last.end():]
    return body + "\n" + replacement


def add_synonym_box(body: str, level: str) -> str:
    box = synonym_box(level)
    if not box:
        return body
    existing = re.search(r'<div class="frame-box synonym-box">.*?</div>\s*', body, re.S)
    if existing:
        return body[:existing.start()] + box + body[existing.end():]
    # Put the support box immediately after the round's opening body wrapper.
    match = re.search(r'<div class="round-body"[^>]*>\s*', body)
    if match:
        return body[:match.end()] + box + body[match.end():]
    match = re.search(r"</h3>\s*", body)
    if match:
        return body[:match.end()] + box + body[match.end():]
    return body


def normalise_special_rounds(source: str, level: str) -> str:
    for round_id in ("s-r1", "s-r2"):
        match = re.search(
            rf'(<div class="round-block[^"]*" id="{round_id}".*?)'
            r'(?=<div class="round-block|<div class="mistake-block|</main>|<script|</body|</html>)',
            source,
            re.S,
        )
        if not match:
            continue
        section = match.group(1)
        body_match = re.search(r'<div class="round-body"[^>]*>', section, re.S)
        if not body_match:
            continue
        span = div_content(section, body_match.start())
        if not span:
            continue
        content_start, content_end = span
        body = section[content_start:content_end]
        terms = terms_in(body)
        if len(terms) < 2:
            terms = vocabulary_terms(source)
        if len(terms) < 2:
            terms = []
        updated_body = normalise_items(body, terms, int(round_id[-1]), karaoke=False)
        updated_body = add_synonym_box(updated_body, level)
        updated_section = section[:content_start] + updated_body + section[content_end:]
        source = source[:match.start()] + updated_section + source[match.end():]
    return source


def normalise_karaoke_rounds(source: str, level: str) -> str:
    discussion = re.search(
        r'(<div class="round-block[^"]*" id="discussion".*?)(?=<div class="round-block|</main>|<script|</body|</html>)',
        source,
        re.S,
    )
    if not discussion:
        return source
    section = discussion.group(1)

    r1_start = section.find('<div class="round-1"')
    r2_start = section.find('<div class="round-2"')
    if r1_start == -1 or r2_start == -1 or r2_start < r1_start:
        return source

    all_terms = terms_in(section)
    prefix = section[:r1_start]
    round_one = section[r1_start:r2_start]
    round_two = section[r2_start:]

    round_one = normalise_items(round_one, all_terms, 1, karaoke=True)
    round_one = add_synonym_box(round_one, level)
    round_two = normalise_items(round_two, all_terms, 2, karaoke=True)
    round_two = add_synonym_box(round_two, level)

    section = prefix + round_one + round_two
    return source[:discussion.start()] + section + source[discussion.end():]


def process_file(path: str) -> bool:
    with open(path, encoding="utf-8") as handle:
        source = handle.read()
    original = source
    level = level_from_html(source)

    if 'id="s-r1"' in source:
        source = normalise_special_rounds(source, level)
    elif 'id="discussion"' in source and "Round 1" in source:
        source = normalise_karaoke_rounds(source, level)

    if source != original:
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(source)
        return True
    return False


def iter_pages() -> Iterable[str]:
    for dirpath, _, files in os.walk(SESSIONS):
        for filename in sorted(files):
            if filename.endswith(".html"):
                yield os.path.join(dirpath, filename)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    changed = []
    for path in iter_pages():
        with open(path, encoding="utf-8") as handle:
            before = handle.read()
        if args.check:
            after = before
            level = level_from_html(after)
            if 'id="s-r1"' in after:
                after = normalise_special_rounds(after, level)
            elif 'id="discussion"' in after and "Round 1" in after:
                after = normalise_karaoke_rounds(after, level)
            if after != before:
                changed.append(os.path.relpath(path, ROOT))
        else:
            if process_file(path):
                changed.append(os.path.relpath(path, ROOT))

    if changed:
        action = "Out of date" if args.check else "Normalised"
        print(f"{action} ({len(changed)}):")
        for path in changed:
            print(f"  {path}")
        return 1 if args.check else 0

    print("All discussion rounds are normalised.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
