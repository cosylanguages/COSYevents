#!/usr/bin/env python3
"""Check the speaking-club round contract.

Six-round sessions: 10 vocabulary units, a run sheet (self-run or teacher-led), and
5 main prompts + 5 personal follow-ups per round.
Two-round sessions: 10 main prompts + 10 personal follow-ups per round.
B1+ sessions: every discussion round carries a synonym/antonym box.
No round may repeat the same main prompt.

Usage:
    python3 scripts/check_club_rounds.py
"""

from __future__ import annotations

import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SESSIONS = os.path.join(ROOT, "sessions")

ITEM_MAIN = re.compile(r'class="round-item-main"')
ITEM_PERSONAL = re.compile(r'class="round-item-personal"')
ITEM_TEXT = re.compile(r'class="round-item-main">(.*?)</div>', re.S)
VOCAB_ITEM = re.compile(r'class="vocab-item"')
RUN_SHEET_MARKERS = (
    "Run this session without a teacher",  # A0–A1 self-run decks
    "Session plan for the teacher",  # A2 and above, teacher-led
)


def level_from_html(source: str) -> str:
    match = re.search(
        r"<h4[^>]*>\s*Level\s*</h4>\s*<p[^>]*>\s*(.*?)\s*</p>",
        source,
        re.S,
    )
    if not match:
        return ""
    return re.sub(r"<[^>]+>", " ", match.group(1)).strip()


def is_b1_plus(level: str) -> bool:
    value = level.lower()
    return any(token in value for token in (
        "b1", "b2", "c1", "c2", "intermediate", "advanced", "proficiency",
    ))


def counts(section: str) -> tuple[int, int]:
    return len(ITEM_MAIN.findall(section)), len(ITEM_PERSONAL.findall(section))


def duplicate_prompts(section: str, label: str) -> list[str]:
    texts = [
        re.sub(r"<[^>]+>", " ", match.group(1)).strip()
        for match in ITEM_TEXT.finditer(section)
    ]
    if len(texts) != len(set(texts)):
        return [f"{label}: duplicate main prompts"]
    return []


def check_six_round(source: str, level: str) -> list[str]:
    errors: list[str] = []
    vocab = len(VOCAB_ITEM.findall(source))
    if vocab != 10:
        errors.append(f"expected 10 vocabulary units, found {vocab}")
    if not any(marker in source for marker in RUN_SHEET_MARKERS):
        errors.append("missing run sheet")
    heads = [(match.start(), int(match.group(1)))
             for match in re.finditer(r"Round\s+(\d+)\s*—", source)]
    if len(heads) != 6:
        return errors + [f"expected 6 rounds, found {len(heads)}"]
    for index, (start, number) in enumerate(heads):
        end = heads[index + 1][0] if index + 1 < len(heads) else len(source)
        main, personal = counts(source[start:end])
        section = source[start:end]
        if (main, personal) != (5, 5):
            errors.append(f"round {number}: {main} main / {personal} personal (expected 5/5)")
        errors.extend(duplicate_prompts(section, f"round {number}"))
        if is_b1_plus(level) and "Synonyms / antonyms" not in section:
            errors.append(f"round {number}: missing synonym/antonym box")
    return errors


def check_two_round(source: str, level: str) -> list[str]:
    errors: list[str] = []
    if 'id="s-r1"' in source:
        for round_id in ("s-r1", "s-r2"):
            match = re.search(
                rf'(<div class="round-block[^"]*" id="{round_id}".*?)'
                r'(?=<div class="round-block|<div class="mistake-block|</main>|<script|</body|</html>)',
                source,
                re.S,
            )
            if not match:
                errors.append(f"{round_id}: not found")
                continue
            section = match.group(1)
            main, personal = counts(section)
            if (main, personal) != (10, 10):
                errors.append(f"{round_id}: {main} main / {personal} personal (expected 10/10)")
            errors.extend(duplicate_prompts(section, round_id))
            if is_b1_plus(level) and "Synonyms / antonyms" not in section:
                errors.append(f"{round_id}: missing synonym/antonym box")
        return errors

    if 'id="discussion"' in source and "Round 1" in source:
        discussion = re.search(
            r'(<div class="round-block[^"]*" id="discussion".*?)'
            r'(?=<div class="round-block|</main>|<script|</body|</html>)',
            source,
            re.S,
        )
        if not discussion:
            return ["discussion block not found"]
        section = discussion.group(1)
        split = section.find('<div class="round-2"')
        if split == -1:
            return ["round-2 block not found"]
        for name, part in (("round 1", section[:split]), ("round 2", section[split:])):
            main, personal = counts(part)
            if (main, personal) != (10, 10):
                errors.append(f"{name}: {main} main / {personal} personal (expected 10/10)")
            errors.extend(duplicate_prompts(part, name))
            if is_b1_plus(level) and "Synonyms / antonyms" not in part:
                errors.append(f"{name}: missing synonym/antonym box")
        return errors

    return []


def main() -> int:
    failures: list[tuple[str, list[str]]] = []
    checked = 0

    for dirpath, _, files in os.walk(SESSIONS):
        for filename in sorted(files):
            if not filename.endswith(".html"):
                continue
            path = os.path.join(dirpath, filename)
            with open(path, encoding="utf-8") as handle:
                source = handle.read()
            level = level_from_html(source)

            if 'class="vocab-grid"' in source and len(re.findall(r"Round\s+\d+\s*—", source)) == 6:
                errors = check_six_round(source, level)
                checked += 1
            elif 'id="s-r1"' in source:
                errors = check_two_round(source, level)
                checked += 1
            elif 'id="discussion"' in source and "Round 1" in source:
                errors = check_two_round(source, level)
                checked += 1
            else:
                continue

            if errors:
                failures.append((os.path.relpath(path, ROOT), errors))

    if failures:
        print(f"Round contract failures ({len(failures)} pages):")
        for path, errors in failures:
            print(f"  {path}")
            for error in errors:
                print(f"    - {error}")
        return 1

    print(f"All {checked} speaking-club sessions satisfy the round contract.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
