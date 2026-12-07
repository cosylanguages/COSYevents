#!/usr/bin/env python3
"""Turn karaoke Stage 5 from grammar analysis into spoken production.

The original block explained a grammar point and then asked learners to
"notice" and "incorporate the grammatical structure". Karaoke is a speaking
club, so the block now gives the learner a lyric line to say, vary and use in
the final challenge.

Blocks that already contain three example sentences keep those examples; only
the heading and the practice label change. Blocks built around
"This structure supports:" are rewritten around the speaking function.

    python3 scripts/rewrite_karaoke_speaking_focus.py
    python3 scripts/rewrite_karaoke_speaking_focus.py --check
"""

from __future__ import annotations

import argparse
import glob
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KARAOKE = ROOT / "sessions" / "karaoke-club"

HEADER_RE = re.compile(
    r"<span>\s*(?:✨\s*)?Stage 5:\s*Language Focus\s*</span>", re.I
)
PRACTICE_RE = re.compile(
    r"(<strong[^>]*>)\s*Let['’]s Practise\s*:\s*Three Examples:\s*(</strong>)", re.I
)
GAUGE_TITLE_RE = re.compile(r'title="Language Focus \(10%\)"')
GAUGE_LABEL_RE = re.compile(r"<span>\s*✨\s*Language Focus \(10%\)\s*</span>")
H3_RE = re.compile(r"(<h3[^>]*>)(.*?)(</h3>)", re.S | re.I)
P_RE = re.compile(r"(<p[^>]*>)(.*?)(</p>)", re.S | re.I)
LI_RE = re.compile(r"(<li[^>]*>)(.*?)(</li>)", re.S | re.I)
BLOCK_RE = re.compile(
    r'(<div class="round-block open" id="lang-focus">)(.*?)(?=<div class="round-block|</main>)',
    re.S,
)
STAGE3_BODY_RE = re.compile(
    r'(<span>\s*Stage 3:\s*Listening\s*</span>.*?<div class="round-body"[^>]*>)',
    re.S | re.I,
)
MISTAKE_BODY_RE = re.compile(r'(<div class="mistake-body"[^>]*>)', re.I)
SPEAK_NOTE_CLASS = "speaking-application-note"
STAGE3_NOTE = (
    '<p class="speaking-application-note">Listen once without writing. Then say the '
    'line or phrase you remember aloud, and read it to a partner before you check '
    'the lyrics.</p>'
)
FIXES_NOTE = (
    '<p class="speaking-application-note">Read each pair aloud. Say the correct line, '
    'then use it in a new sentence about your own life.</p>'
)

TITLE_RE = re.compile(r"In the song\s+(.+?),\s+", re.I | re.S)

SPEAKING_VERB_MAP = {
    "Analyzing": "Talking about",
    "Exploring": "Talking about",
    "Evaluating": "Giving your view on",
    "Identifying": "Talking about",
}

HEADING_MAP = {
    "Present Continuous for search and waiting": "Speaking Focus: Describing what is happening now",
    "Adjectival Participles ('mixed-up') & Relatives": "Speaking Focus: Describing emotional states",
    "The Second Conditional ('would')": "Speaking Focus: Talking about hypothetical situations",
    "The Conjunction 'No matter how'": "Speaking Focus: Saying something is true regardless",
    "The Modal Verb 'Must' for Obligation and Deduction": "Speaking Focus: Stating obligation and deduction",
    "Expressing Regret & Hypotheticals using 'Should Have' and 'Could Have'": "Speaking Focus: Expressing regret about the past",
    "Reflexive Pronouns (-self / -selves)": "Speaking Focus: Talking about yourself and others",
    "Relative Clauses with 'Who', 'Which', and 'That'": "Speaking Focus: Adding detail about people and things",
}
CHUNK_RE = re.compile(r'lyric chunk\s*["“](.+?)["”]', re.I | re.S)
FUNCTION_RE = re.compile(r"This structure supports\s*:?\s*(.+?)(?:\.\s*)?$", re.I | re.S)


def text_of(markup: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", markup)).split())


def lower_first(value: str) -> str:
    return value[:1].lower() + value[1:] if value else value


def rewrite_support_block(block: str) -> tuple[str, bool]:
    """Rewrite a grammar-analysis block. Returns (markup, changed)."""
    h3 = H3_RE.search(block)
    p = P_RE.search(block)
    if not h3 or not p:
        return block, False

    paragraph = text_of(p.group(2))
    if "This structure supports" not in paragraph:
        return block, False

    title_match = TITLE_RE.search(paragraph)
    chunk_match = CHUNK_RE.search(paragraph)
    function_match = FUNCTION_RE.search(paragraph)
    if not (title_match and function_match):
        return block, False

    title = title_match.group(1).strip().rstrip(".")
    chunk = chunk_match.group(1).strip() if chunk_match else ""
    function = function_match.group(1).strip().rstrip(".")
    if not title or not function:
        return block, False

    heading = f"Speaking Focus: {function[:1].upper() + function[1:]}"
    if chunk:
        lead = (
            f"In the song <strong>{html.escape(title, quote=False)}</strong>, the line "
            f"<em>{html.escape(chunk, quote=False)}</em> gives you a ready-made phrase for "
            f"<strong>{html.escape(lower_first(function), quote=False)}</strong>. "
            "Say it aloud, then make it your own."
        )
        tasks = [
            f'Say <em>“{html.escape(chunk, quote=False)}”</em> aloud with the feeling the song gives it.',
            "Change one word in the line and say your own version.",
            "Use the line in a 30-second answer during Stage 6.",
        ]
    else:
        examples = P_RE.search(block)
        em = re.search(r"<em>(.*?)</em>", examples.group(2), re.S | re.I) if examples else None
        example_text = text_of(em.group(1)) if em else ""
        lead = (
            f"In the song <strong>{html.escape(title, quote=False)}</strong>, these lines "
            f"give you ready-made phrases for "
            f"<strong>{html.escape(lower_first(function), quote=False)}</strong>"
            + (f": <em>{html.escape(example_text, quote=False)}</em>" if example_text else "")
            + ". Say one aloud, then change it for your own answer."
        )
        tasks = []

    block = H3_RE.sub(
        lambda m: m.group(1) + html.escape(heading, quote=False) + m.group(3),
        block,
        count=1,
    )
    block = P_RE.sub(lambda m: m.group(1) + lead + m.group(3), block, count=1)

    if tasks:
        task_iter = iter(tasks)
        block = LI_RE.sub(
            lambda m: m.group(1) + next(task_iter, m.group(2)) + m.group(3),
            block,
        )

    return block, True


def rewrite_page(path: Path) -> bool:
    source = path.read_text(encoding="utf-8")
    if 'id="lang-focus"' not in source:
        return False
    if not re.search(r'<html[^>]*\blang="en"', source, re.I):
        return False

    updated = HEADER_RE.sub("<span>Stage 5: Speaking Focus</span>", source)
    updated = PRACTICE_RE.sub(r"\1Say It Three Ways:\2", updated)
    updated = GAUGE_TITLE_RE.sub('title="Speaking Focus (10%)"', updated)
    updated = GAUGE_LABEL_RE.sub("<span>Speaking Focus (10%)</span>", updated)
    updated = updated.replace(">Language Focus:", ">Speaking Focus:")

    def rewrite_heading(match: re.Match[str]) -> str:
        current = text_of(match.group(2))
        replacement = HEADING_MAP.get(current)
        if not replacement:
            for old, new in SPEAKING_VERB_MAP.items():
                prefix = f"Speaking Focus: {old} "
                if current.startswith(prefix):
                    replacement = f"Speaking Focus: {new} {current[len(prefix):]}"
                    break
        if not replacement:
            return match.group(0)
        return match.group(1) + html.escape(replacement, quote=False) + match.group(3)

    updated = H3_RE.sub(rewrite_heading, updated)
    for old, new in SPEAKING_VERB_MAP.items():
        updated = updated.replace(
            f"<strong>{old.lower()} ", f"<strong>{new.lower()} "
        )

    def replace_block(match: re.Match[str]) -> str:
        rewritten, _ = rewrite_support_block(match.group(2))
        return match.group(1) + rewritten

    updated = BLOCK_RE.sub(replace_block, updated)

    if SPEAK_NOTE_CLASS not in updated:
        updated = STAGE3_BODY_RE.sub(
            lambda m: m.group(1) + STAGE3_NOTE, updated, count=1
        )
        updated = MISTAKE_BODY_RE.sub(
            lambda m: m.group(1) + FIXES_NOTE, updated, count=1
        )

    if updated == source:
        return False
    path.write_text(updated, encoding="utf-8")
    return True


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--check",
        action="store_true",
        help="report pages that still need rewriting instead of changing them",
    )
    args = parser.parse_args()

    pages = sorted(glob.glob(str(KARAOKE / "**" / "*.html"), recursive=True))
    stale = []
    for name in pages:
        path = Path(name)
        source = path.read_text(encoding="utf-8")
        if 'id="lang-focus"' not in source:
            continue
        if not re.search(r'<html[^>]*\blang="en"', source, re.I):
            continue
        if args.check:
            changed = (
                HEADER_RE.search(source)
                or PRACTICE_RE.search(source)
                or GAUGE_TITLE_RE.search(source)
                or GAUGE_LABEL_RE.search(source)
                or any(text_of(m.group(2)) in HEADING_MAP for m in H3_RE.finditer(source))
            )
            block_needs_work = any(
                "This structure supports" in match.group(2)
                and rewrite_support_block(match.group(2))[1]
                for match in BLOCK_RE.finditer(source)
            )
            missing_note = (
                SPEAK_NOTE_CLASS not in source
                and (STAGE3_BODY_RE.search(source) or MISTAKE_BODY_RE.search(source))
            )
            if changed or block_needs_work or missing_note:
                stale.append(path)
        elif rewrite_page(path):
            stale.append(path)

    if args.check:
        if stale:
            print("Karaoke Stage 5 still uses grammar-analysis framing:")
            for path in stale:
                print(f"  {path.relative_to(ROOT)}")
            return 1
        print("Karaoke Stage 5 uses speaking-focus framing.")
        return 0

    print(f"Rewrote {len(stale)} karaoke page(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
