#!/usr/bin/env python3
"""Fail when session rounds fall back to generic prompts or ignore the vocabulary list."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

from karaoke_challenge_themes import THEMES

ROOT = Path(__file__).resolve().parent.parent
SESSIONS = ROOT / "sessions"
SPEAKING = [
    SESSIONS / "basic-speaking-club",
    SESSIONS / "a2-speaking-club",
    SESSIONS / "b1-b2-speaking-club",
    SESSIONS / "c1-c2-speaking-club",
]
CINEMA = SESSIONS / "cinema-club"
KARAOKE = SESSIONS / "karaoke-club"
KARAOKE_CHALLENGES = KARAOKE / "challenges"
CHALLENGE_MARKER = "<!-- karaoke-challenge-themes:v1 -->"
CHALLENGE_LOCALIZED_MARKER = "<!-- karaoke-challenge-themes-localized:v1 -->"
KARAOKE_ROOT_LOCALIZED_MARKER = "<!-- karaoke-root-themes-localized:v1 -->"
CINEMA_MARKER = "<!-- cinema-themes:v1 -->"

SPEAKING_GENERIC = [
    "important in everyday life",
    "is mostly a matter of habit",
    "is a matter of personal taste",
    "What would you say first in this situation?",
    "Which phrase from the frame box fits best?",
    "What could go wrong, and how would you repair it?",
    "What is one thing you will not do next week?",
    "small plans are better than big plans",
    "Which self-check statement is easiest?",
    "What is one sentence you are proud of from today?",
    "What will you do differently next time?",
]

CINEMA_GENERIC = [
    "How does the director introduce the theme of",
    "As the narrative progresses, how do the rising anxieties",
    "What psychological defense mechanisms",
    "Which subtle narrative clues and secrets",
    "How does the screenplay use the expression",
    "How does the characters' usage of",
    "How does the final revelation",
    "What is your visual impression of the opening scenes",
    "How does the director introduce the main character",
]

KARAOKE_GENERIC = [
    "How would the song change if the idea of",
    "What personal experience with",
    "Which character or narrator in the song needs",
    "to build its emotional argument",
    "is the emotional centre of this song",
    "Which lyric best expresses",
    "This song shows that",
    "mean the same thing in your culture",
    "How important is this discussion theme in your daily life?",
    "What kind of emotions does this style of music bring to you?",
]


def text(fragment: str) -> str:
    value = re.sub(r"<[^>]+>", " ", fragment)
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def vocab_words(page: str) -> list[str]:
    words = []
    for raw in re.findall(r'<div class="vocab-word"[^>]*>(.*?)</div>', page, re.S):
        value = text(raw).split("≠")[0].strip()
        if value and value not in words:
            words.append(value)
    return words


def normalize_vocab(value: str) -> str:
    value = re.sub(r"\s*\([^)]*\)", "", value).strip()
    value = re.sub(r"^l['’]\s*", "", value, flags=re.I)
    value = re.sub(
        r"^(?:le|la|les|un|une|des|du|de|el|los|las|il|lo|gli|ο|η|το|οι|τα)\s+",
        "",
        value,
        flags=re.I,
    )
    return value.strip().lower()


def has_vocab(section: str, words: list[str], minimum: int = 5) -> bool:
    lower = text(section).lower()
    hits = 0
    for word in words:
        needle = normalize_vocab(word)
        if needle and needle in lower:
            hits += 1
    return hits >= minimum


def round_sections(page: str) -> list[tuple[str, str]]:
    matches = list(re.finditer(r"<h2[^>]*>\s*Round\s+(\d+)", page, re.S))
    sections = []
    for index, match in enumerate(matches):
        start = match.start()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(page)
        sections.append((f"Round {match.group(1)}", page[start:end]))
    return sections


def check_speaking() -> list[str]:
    problems = []
    for directory in SPEAKING:
        for path in sorted(directory.glob("*.html")):
            page = path.read_text(encoding="utf-8")
            words = vocab_words(page)
            if len(words) < 5:
                continue
            for label, section in round_sections(page):
                if not has_vocab(section, words):
                    problems.append(f"{path.relative_to(ROOT)} {label}: fewer than 5 target words")
    return problems


def check_cinema() -> list[str]:
    problems = []
    for path in sorted(CINEMA.glob("*.html")):
        page = path.read_text(encoding="utf-8")
        if 'id="s-r1"' not in page:
            continue
        lang = re.search(r'<html[^>]*lang="([^"]+)"', page)
        if lang and not lang.group(1).lower().startswith("en"):
            continue
        words = vocab_words(page)
        if len(words) < 5:
            continue
        for label, start_id, end_ids in (
            ("Round 1", "s-r1", ["s-lst", "s-r2", "s-director", "s-mistakes"]),
            ("Round 2", "s-r2", ["s-director", "s-mistakes"]),
        ):
            start = page.index(f'id="{start_id}"')
            end = len(page)
            for end_id in end_ids:
                try:
                    end = page.index(f'id="{end_id}"', start)
                    break
                except ValueError:
                    continue
            if not has_vocab(page[start:end], words):
                problems.append(f"{path.relative_to(ROOT)} {label}: fewer than 5 target words")
    return problems


def check_karaoke() -> list[str]:
    problems = []
    for path in sorted(KARAOKE.glob("*.html")):
        page = path.read_text(encoding="utf-8")
        if 'id="discussion"' not in page:
            continue
        lang = re.search(r'<html[^>]*lang="([^"]+)"', page)
        if lang and not lang.group(1).lower().startswith("en"):
            continue
        words = vocab_words(page)
        if len(words) < 5:
            continue
        start = page.index('id="discussion"')
        end = page.index('id="lang-focus"', start)
        section = page[start:end]
        split = section.find('<div class="round-2"')
        parts = [("Round 1", section[:split]), ("Round 2", section[split:])]
        for label, part in parts:
            if not has_vocab(part, words):
                problems.append(f"{path.relative_to(ROOT)} {label}: fewer than 5 target words")
    return problems


def check_karaoke_challenges() -> list[str]:
    problems = []
    for path in sorted(KARAOKE_CHALLENGES.glob("*/*.html")):
        if path.name == "index.html" or path.parent.name in {"fr", "ru", "es", "it", "el"}:
            continue
        key = f"{path.parent.name}/{path.stem}"
        meta = THEMES.get(key)
        if not meta:
            problems.append(f"{path.relative_to(ROOT)}: no theme entry")
            continue
        page = path.read_text(encoding="utf-8")
        if CHALLENGE_MARKER not in page:
            problems.append(f"{path.relative_to(ROOT)}: missing challenge theme marker")
            continue
        words = vocab_words(page)[:10]
        if len(words) < 5:
            continue
        start = page.index('id="discussion"')
        end = page.index('<div class="round-block open" id="lang-focus">', start)
        section = page[start:end]
        split = section.find('<div class="round-2"')
        parts = [("Round 1", section[:split]), ("Round 2", section[split:])]
        combined = text(section).lower()
        if not any(angle.lower() in combined for angle in meta["angles"]):
            problems.append(f"{path.relative_to(ROOT)}: no song-specific theme angle in discussion")
        for label, part in parts:
            if not has_vocab(part, words):
                problems.append(f"{path.relative_to(ROOT)} {label}: fewer than 5 target words")
    return problems


def check_karaoke_challenges_localized() -> list[str]:
    problems = []
    for lang in ("fr", "ru", "es", "it", "el"):
        for path in sorted((KARAOKE_CHALLENGES / lang).glob("*/*.html")):
            if path.name == "index.html":
                continue
            page = path.read_text(encoding="utf-8")
            if CHALLENGE_LOCALIZED_MARKER not in page:
                problems.append(f"{path.relative_to(ROOT)}: missing localized challenge marker")
                continue
            theme_match = re.search(r"❤[\uFE0E\uFE0F]?\s*(?:Theme|Thème|Тема|Tema|Θέμα)\s*:\s*(.*?)</(?:h3|p)>", page, re.S)
            theme = text(theme_match.group(1)) if theme_match else ""
            if not theme:
                problems.append(f"{path.relative_to(ROOT)}: no localized theme heading")
                continue
            words = vocab_words(page)[:10]
            if len(words) < 5:
                continue
            start = page.index('id="discussion"')
            end = page.index('<div class="round-block open" id="lang-focus">', start)
            section = page[start:end]
            split = section.find('<div class="round-2"')
            parts = [("Round 1", section[:split]), ("Round 2", section[split:])]
            if theme.lower() not in text(section).lower():
                problems.append(f"{path.relative_to(ROOT)}: theme heading missing from discussion")
            for label, part in parts:
                if not has_vocab(part, words):
                    problems.append(f"{path.relative_to(ROOT)} {label}: fewer than 5 target words")
            if "Personal reflection" in page:
                problems.append(f"{path.relative_to(ROOT)}: untranslated “Personal reflection”")
            if "Broad Themes &amp; Philosophy Debate" in page:
                problems.append(f"{path.relative_to(ROOT)}: untranslated Round 2 heading")
    return problems


def check_karaoke_roots_localized() -> list[str]:
    problems = []
    for lang in ("fr", "ru", "es", "it", "el"):
        for path in sorted((KARAOKE / lang).glob("*.html")):
            page = path.read_text(encoding="utf-8")
            if 'id="discussion"' not in page:
                continue
            if KARAOKE_ROOT_LOCALIZED_MARKER not in page:
                problems.append(f"{path.relative_to(ROOT)}: missing localized root marker")
                continue
            theme_match = re.search(r"❤[\uFE0E\uFE0F]?\s*(?:Theme|Thème|Тема|Tema|Θέμα)\s*:\s*(.*?)</(?:h3|p)>", page, re.S)
            theme = text(theme_match.group(1)) if theme_match else ""
            if not theme:
                problems.append(f"{path.relative_to(ROOT)}: no localized theme heading")
                continue
            words = vocab_words(page)
            core = words[:10]
            lyric = words[10:15]
            start = page.index('id="discussion"')
            end = page.index('<div class="round-block open" id="lang-focus">', start)
            section = page[start:end]
            split = section.find('<div class="round-2"')
            r1, r2 = section[:split], section[split:]
            if theme.lower() not in text(section).lower():
                problems.append(f"{path.relative_to(ROOT)}: theme heading missing from discussion")
            if not has_vocab(r1, core):
                problems.append(f"{path.relative_to(ROOT)} Round 1: fewer than 5 target words")
            if not has_vocab(r2, core):
                problems.append(f"{path.relative_to(ROOT)} Round 2: fewer than 5 target words")
            if lyric and not has_vocab(r2, lyric, minimum=2):
                problems.append(f"{path.relative_to(ROOT)} Round 2: fewer than 2 lyric expressions")
            if "Personal reflection" in page:
                problems.append(f"{path.relative_to(ROOT)}: untranslated “Personal reflection”")
            if "Broad Themes &amp; Philosophy Debate" in page:
                problems.append(f"{path.relative_to(ROOT)}: untranslated Round 2 heading")
    return problems


def cinema_section(page: str, start_id: str) -> str:
    start = page.find(f'id="{start_id}"')
    if start < 0:
        return ""
    following = re.search(r'id="s-[^"]+"', page[start + 1:])
    end = start + 1 + following.start() if following else len(page)
    return page[start:end]


def check_cinema_themes() -> list[str]:
    problems = []
    for path in sorted((ROOT / "sessions" / "cinema-club").glob("*.html")):
        page = path.read_text(encoding="utf-8")
        labels = "|".join(re.escape(label) for label in ("Thematic Focus", "Focus thématique", "Тематический фокус", "Enfoque temático"))
        theme_match = re.search(rf"<h4[^>]*>(?:{labels})</h4>\s*<p[^>]*>(.*?)</p>", page, re.S)
        if not theme_match:
            continue
        theme = text(theme_match.group(1)).rstrip(" .;:")
        if CINEMA_MARKER not in page:
            problems.append(f"{path.relative_to(ROOT)}: missing cinema theme marker")
            continue
        r1 = cinema_section(page, "s-r1")
        r2 = cinema_section(page, "s-r2")
        if not r1 or not r2:
            problems.append(f"{path.relative_to(ROOT)}: missing cinema rounds")
            continue
        if theme.lower() not in text(r1).lower():
            problems.append(f"{path.relative_to(ROOT)} Round 1: thematic focus missing")
        if theme.lower() not in text(r2).lower():
            problems.append(f"{path.relative_to(ROOT)} Round 2: thematic focus missing")
        words = vocab_words(page)[:10]
        if not has_vocab(r1, words):
            problems.append(f"{path.relative_to(ROOT)} Round 1: fewer than 5 target words")
        if not has_vocab(r2, words):
            problems.append(f"{path.relative_to(ROOT)} Round 2: fewer than 5 target words")
        if "the film's themes" in page:
            problems.append(f"{path.relative_to(ROOT)}: generic “the film's themes” phrase")
    return problems


def check_generic() -> list[str]:
    problems = []
    for directory, phrases in ((d, SPEAKING_GENERIC) for d in SPEAKING):
        for path in sorted(directory.glob("*.html")):
            lower = text(path.read_text(encoding="utf-8")).lower()
            for phrase in phrases:
                if phrase.lower() in lower:
                    problems.append(f"{path.relative_to(ROOT)}: generic phrase “{phrase}”")
    for directory, phrases in ((CINEMA, CINEMA_GENERIC), (KARAOKE, KARAOKE_GENERIC)):
        for path in sorted(directory.glob("*.html")):
            page = path.read_text(encoding="utf-8")
            lang = re.search(r'<html[^>]*lang="([^"]+)"', page)
            if lang and not lang.group(1).lower().startswith("en"):
                continue
            lower = text(page).lower()
            for phrase in phrases:
                if phrase.lower() in lower:
                    problems.append(f"{path.relative_to(ROOT)}: generic phrase “{phrase}”")
    for path in sorted(KARAOKE_CHALLENGES.glob("*/*.html")):
        if path.name == "index.html" or path.parent.name in {"fr", "ru", "es", "it", "el"}:
            continue
        lower = text(path.read_text(encoding="utf-8")).lower()
        for phrase in KARAOKE_GENERIC:
            if phrase.lower() in lower:
                problems.append(f"{path.relative_to(ROOT)}: generic phrase “{phrase}”")
    return problems


def main() -> int:
    problems = check_speaking() + check_cinema() + check_karaoke() + check_karaoke_challenges() + check_karaoke_challenges_localized() + check_karaoke_roots_localized() + check_cinema_themes() + check_generic()
    if problems:
        print("Round quality check failed:")
        for problem in problems:
            print(f"  - {problem}")
        return 1
    print("All speaking, cinema and karaoke rounds use their vocabulary and avoid generic prompts.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
