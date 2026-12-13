#!/usr/bin/env python3
"""Replace generic karaoke debate prompts with song- and lyric-specific rounds."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SONGS = ROOT / "sessions" / "karaoke-club"
MARKER = "<!-- karaoke-rounds:v2 -->"

R2 = [
    "The lyric “{lyric0}” uses <strong>{expr0}</strong>. What does that image suggest about the narrator's view of <strong>{term1}</strong>?",
    "The expression <strong>{expr1}</strong> in “{lyric1}” is informal. How would the line change if you replaced it with <strong>{term2}</strong>?",
    "The song sets <strong>{term4}</strong> against <strong>{expr2}</strong>. What does that tension reveal about the narrator's choice?",
    "Is <strong>{term5}</strong> a strength or a weakness in <em>{song}</em>? Argue with one lyric.",
    "What does <strong>{expr3}</strong> make you picture? Would that image translate into your language?",
    "Which lyric makes <strong>{term6}</strong> visible? Read it aloud and explain the tone.",
    "The title <em>{song}</em> and <strong>{term7}</strong> are connected. What does the title promise, and does the song deliver it?",
    "If you removed <strong>{expr4}</strong> from the chorus, what would the song lose?",
    "The song builds its emotional argument around <strong>{term8}</strong>. How does that word shape the narrator's choices?",
    "Choose two words from today's list and explain how they create the atmosphere of <em>{song}</em>. Use one lyric for each.",
]

P2 = [
    "Which of the two, <strong>{term1}</strong> or <strong>{expr0}</strong>, feels more personal to you?",
    "When have you used <strong>{expr1}</strong> in your own life?",
    "Which pairing would you choose for a song about your own life?",
    "Have you seen <strong>{term5}</strong> in someone you know?",
    "Which word in your language is closest to <strong>{expr3}</strong>?",
    "Which lyric made <strong>{term6}</strong> memorable for you?",
    "What title would you give the song after listening?",
    "What would you add to the chorus instead?",
    "Which repetition in your own life helps you?",
    "Which atmosphere would you like to create in your own creative work?",
]


def text(fragment: str) -> str:
    value = re.sub(r"<[^>]+>", " ", fragment)
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def esc(value: str) -> str:
    return html.escape(str(value), quote=True)


def parse_cards(page: str) -> tuple[list[dict], list[dict]]:
    start = page.index('id="vocabulary"')
    end = page.index('id="listening-exercise"', start)
    section = page[start:end]
    chunks = section.split('<div class="vocab-card">')[1:]
    cards = []
    for chunk in chunks:
        word = re.search(r'<div class="vocab-word"[^>]*>(.*?)</div>', chunk, re.S)
        definition = re.search(r'<div class="vocab-def">(.*?)</div>', chunk, re.S)
        example = re.search(r'<div class="vocab-example">(.*?)</div>', chunk, re.S)
        opposite = re.search(r'<span class="vocab-opp-word"[^>]*>(.*?)</span>', chunk, re.S)
        if not word:
            continue
        cards.append({
            "term": text(word.group(1)),
            "definition": text(definition.group(1)) if definition else "",
            "example": text(example.group(1)).strip("“”\"") if example else "",
            "opposite": text(opposite.group(1)) if opposite else "",
        })
    return cards[:10], cards[10:15]


def parse_grammar(page: str) -> str:
    start = page.find('id="lang-focus"')
    if start < 0:
        return "the song's grammar focus"
    end = page.find('id="final-challenge"', start)
    section = page[start:end if end > 0 else len(page)]
    match = re.search(r"<h3[^>]*>(.*?)</h3>", section, re.S)
    return text(match.group(1)) if match else "the song's grammar focus"


def item(main: str, personal: str) -> str:
    return (
        '<div class="round-item">\n'
        '<div class="round-item-main">' + main + "</div>\n"
        '<div class="round-item-personal">★ ' + personal + "</div>\n"
        "</div>"
    )


def build_round(core: list[dict], lyric: list[dict], song: str) -> str:
    values = {
        "song": esc(song),
        "term0": esc(core[0]["term"]),
        "term1": esc(core[1]["term"]),
        "term2": esc(core[2]["term"]),
        "term3": esc(core[3]["term"]),
        "term4": esc(core[4]["term"]),
        "term5": esc(core[5]["term"]),
        "term6": esc(core[6]["term"]),
        "term7": esc(core[7]["term"]),
        "term8": esc(core[8]["term"]),
        "term9": esc(core[9]["term"]),
        "expr0": esc(lyric[0]["term"]),
        "expr1": esc(lyric[1]["term"]),
        "expr2": esc(lyric[2]["term"]),
        "expr3": esc(lyric[3]["term"]),
        "expr4": esc(lyric[4]["term"]),
        "lyric0": esc(lyric[0]["example"]),
        "lyric1": esc(lyric[1]["example"]),
    }
    return "\n".join(
        item(R2[i].format(**values), P2[i].format(**values))
        for i in range(10)
    )



def parse_theme(page: str) -> str:
    match = re.search(r"❤[\uFE0E\uFE0F]? Theme:\s*(.*?)</(?:h3|p)>", page, re.S)
    return text(match.group(1)) if match else "the song's main idea"


def rewrite_warm(page: str, title: str, theme: str, core: list[dict]) -> str:
    start = page.index('id="s-warm"')
    end = page.index('<div class="round-block open" id="vocabulary">', start)
    section = page[start:end]
    match = re.search(r'<ul class="round-questions">.*?</ul>', section, re.S)
    if not match:
        return page
    values = {"song": esc(title), "theme": esc(theme), "term": esc(core[0]["term"])}
    templates = [
        "Look at the title “{song}”. What do you expect the song to say about {theme}?",
        "The song is often described as being about {theme}. Which word from today's list do you expect to hear: <strong>{term}</strong> or another?",
        "Before listening, what is your own experience with {theme}?",
    ]
    rows = "\n".join(f"<li>{template.format(**values)}</li>" for template in templates)
    new_ul = f'<ul class="round-questions">\n{rows}\n</ul>'
    new_section = section[:match.start()] + new_ul + section[match.end():]
    return page[:start] + new_section + page[end:]


def main() -> int:
    force = "--force" in sys.argv
    changed = 0
    skipped = 0
    for path in sorted(SONGS.glob("*.html")):
        page = path.read_text(encoding="utf-8")
        if 'id="discussion"' not in page:
            continue
        lang = re.search(r'<html[^>]*lang="([^"]+)"', page)
        if lang and not lang.group(1).lower().startswith("en"):
            skipped += 1
            continue
        if MARKER in page and not force:
            continue
        core, lyric = parse_cards(page)
        if len(core) < 10 or len(lyric) < 5:
            print(f"skip {path.name}: {len(core)} core / {len(lyric)} lyric cards", file=sys.stderr)
            skipped += 1
            continue
        title = text(re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S).group(1))
        theme = parse_theme(page)
        page = rewrite_warm(page, title, theme, core)
        block = build_round(core, lyric, title)
        start = page.index('<div class="round-2"')
        end = page.index('<div class="round-block open" id="lang-focus">', start)
        section = page[start:end]
        pattern = re.compile(
            r'<div class="round-item">\s*<div class="round-item-main">.*?</div>\s*'
            r'<div class="round-item-personal">.*?</div>\s*</div>',
            re.S,
        )
        matches = list(pattern.finditer(section))
        if len(matches) != 10:
            print(f"skip {path.name}: {len(matches)} round-2 items", file=sys.stderr)
            skipped += 1
            continue
        new_section = section[:matches[0].start()] + block + section[matches[-1].end():]
        page = page[:start] + new_section + page[end:]
        if MARKER not in page:
            page = page.replace("</head>", f"{MARKER}\n</head>", 1)
        path.write_text(page, encoding="utf-8")
        changed += 1
    print(f"Rewrote {changed} karaoke page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
