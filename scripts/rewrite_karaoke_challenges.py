#!/usr/bin/env python3
"""Rebuild karaoke challenge discussions around each song's real subject."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

from karaoke_challenge_themes import THEMES

ROOT = Path(__file__).resolve().parent.parent
CHALLENGES = ROOT / "sessions" / "karaoke-club" / "challenges"
MARKER = "<!-- karaoke-challenge-themes:v1 -->"

R1 = [
    "“{title}” is built around the claim that {angle0}. Which lyric or visual moment makes that clearest?",
    "The song argues that {angle1}. What evidence in the lyrics supports that claim?",
    "How does the song connect the idea that {angle2} with the experience of its narrator?",
    "Which character or group is most affected by the idea that {angle3}?",
    "What is the song's tone, and how does that tone shape its message that {angle4}?",
    "The song uses the word <strong>{term0}</strong>. What does it add that a simpler word would lose?",
    "How does the word <strong>{term1}</strong> help the song explore the idea that {angle0}?",
    "Which word does the song make stronger: <strong>{term2}</strong> or <strong>{term3}</strong>? Why?",
    "The song uses the word <strong>{term4}</strong> to describe the idea that {angle1}. Is it too strong, too weak, or just right?",
    "Which lyric would you pair with the word <strong>{term5}</strong> to explain the idea that {angle2}?",
]

P1 = [
    "Which of these two ideas feels closer to your life: the idea that {angle0} or the idea that {angle1}?",
    "When have you seen evidence for the idea that {angle1} in your own life?",
    "Who in your life talks about the idea that {angle2}?",
    "Have you ever experienced a situation that supports the idea that {angle3}?",
    "What tone do you use when you discuss the idea that {angle4}?",
    "When did you last use the word <strong>{term0}</strong>?",
    "What does the word <strong>{term1}</strong> mean in your language?",
    "Which word is more personal to you: <strong>{term2}</strong> or <strong>{term3}</strong>?",
    "When would you use the word <strong>{term4}</strong> in a real conversation?",
    "Which lyric containing <strong>{term5}</strong> stayed with you?",
]

R2 = [
    "The song claims that {angle0}. Do you agree? Use the word <strong>{term0}</strong> in your answer.",
    "Some people say that {angle1}. Is that fair, or too simple?",
    "The song uses the word <strong>{term6}</strong> while discussing the idea that {angle2}. Does it help or soften the argument?",
    "Who benefits when the idea that {angle3} is treated as normal? Who is harmed?",
    "Is the song's tone the right way to discuss the idea that {angle4}? Use the word <strong>{term5}</strong> in your answer.",
    "What would change if everyone accepted that {angle0}?",
    "The song builds its argument around the word <strong>{term7}</strong>. How does that word reinforce the idea that {angle1}?",
    "Which real-world conversation about the idea that {angle2} is still missing from the song?",
    "Compare the song's view that {angle3} with your community's view.",
    "Which word from today would you use to start a conversation about the idea that {angle4}? Choose <strong>{term8}</strong> or <strong>{term9}</strong>.",
]

P2 = [
    "Which side of the debate feels closer to your own experience?",
    "What would you say to someone who believes that {angle1}?",
    "When have you seen evidence for the idea that {angle2} in your community?",
    "Who is most affected by the idea that {angle3}?",
    "Which tone would you choose for a song about the idea that {angle4}?",
    "What would you personally change about the idea that {angle0}?",
    "Why do people avoid the word <strong>{term7}</strong>?",
    "When does the word <strong>{term8}</strong> feel useful to you?",
    "What does the word <strong>{term9}</strong> hide in your own experience?",
    "What is one line you would add to the song?",
]

WARM = [
    "Look at the title “{title}”. What do you expect the song to say about {topic}?",
    "The song is usually described as being about the idea that {angle0}. What image or sound do you expect?",
    "Before listening, what is your own view on the idea that {angle1}?",
]


def text(fragment: str) -> str:
    value = re.sub(r"<[^>]+>", " ", fragment)
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def esc(value: str) -> str:
    return html.escape(str(value), quote=True)


def vocab_terms(page: str) -> list[str]:
    terms = []
    for raw in re.findall(r'<div class="vocab-word"[^>]*>(.*?)</div>', page, re.S):
        term = text(raw).split("≠")[0].strip()
        if term:
            terms.append(term)
    return terms[:10]


def item(main: str, personal: str) -> str:
    return (
        '<div class="round-item">\n'
        '<div class="round-item-main">' + main + "</div>\n"
        '<div class="round-item-personal">★ ' + personal + "</div>\n"
        "</div>"
    )


def build_values(meta: dict, terms: list[str], title: str) -> dict[str, str]:
    values = {f"angle{i}": esc(angle) for i, angle in enumerate(meta["angles"])}
    values.update({f"term{i}": esc(term) for i, term in enumerate(terms)})
    values["topic"] = esc(meta["topic"])
    values["title"] = esc(title)
    return values


def build_items(templates: list[str], personals: list[str], values: dict[str, str]) -> str:
    return "\n".join(
        item(template.format(**values), personals[index].format(**values))
        for index, template in enumerate(templates)
    )


def replace_items(section: str, block: str) -> tuple[str, int]:
    pattern = re.compile(
        r'<div class="round-item">\s*<div class="round-item-main">.*?</div>\s*'
        r'<div class="round-item-personal">.*?</div>\s*</div>',
        re.S,
    )
    matches = list(pattern.finditer(section))
    if len(matches) != 10:
        return section, len(matches)
    new_section = section[: matches[0].start()] + block + section[matches[-1].end() :]
    return new_section, 10


def replace_list(section: str, items: list[str]) -> str:
    match = re.search(r'<ul[^>]*>.*?</ul>', section, re.S)
    if not match:
        return section
    rows = "\n".join(f"<li>{value}</li>" for value in items)
    return section[: match.start()] + f"<ul>\n{rows}\n</ul>" + section[match.end() :]


def main() -> int:
    changed = 0
    skipped = 0
    for path in sorted(CHALLENGES.glob("*/*.html")):
        if path.name == "index.html" or path.parent.name in {"fr", "ru", "es", "it", "el"}:
            continue
        key = f"{path.parent.name}/{path.stem}"
        meta = THEMES.get(key)
        if not meta:
            print(f"skip {key}: no theme entry", file=sys.stderr)
            skipped += 1
            continue
        page = path.read_text(encoding="utf-8")
        if MARKER in page and "--force" not in sys.argv:
            continue
        terms = vocab_terms(page)
        if len(terms) < 10:
            print(f"skip {key}: only {len(terms)} vocabulary terms", file=sys.stderr)
            skipped += 1
            continue
        title_match = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
        title = text(title_match.group(1)) if title_match else path.stem.replace("-", " ")
        values = build_values(meta, terms, title)

        warm_start = page.index('id="s-warm"')
        vocab_start = page.index('id="vocabulary"', warm_start)
        warm_section = page[warm_start:vocab_start]
        warm_items = [template.format(**values) for template in WARM]
        warm_section = replace_list(warm_section, warm_items)
        page = page[:warm_start] + warm_section + page[vocab_start:]

        theme_start = page.index('<div class="theme-box"')
        theme_end = page.index("</div>", theme_start)
        theme_section = page[theme_start:theme_end]
        theme_section = replace_list(theme_section, [values[f"angle{i}"] for i in range(4)])
        page = page[:theme_start] + theme_section + page[theme_end:]

        disc_start = page.index('id="discussion"')
        r2_start = page.index('<div class="round-2"', disc_start)
        lang_start = page.index('<div class="round-block open" id="lang-focus">', r2_start)
        r1_section, r1_count = replace_items(
            page[disc_start:r2_start], build_items(R1, P1, values)
        )
        r2_section, r2_count = replace_items(
            page[r2_start:lang_start], build_items(R2, P2, values)
        )
        if r1_count != 10 or r2_count != 10:
            print(f"skip {key}: round counts {r1_count}/{r2_count}", file=sys.stderr)
            skipped += 1
            continue
        page = page[:disc_start] + r1_section + r2_section + page[lang_start:]
        if MARKER not in page:
            page = page.replace("</head>", f"{MARKER}\n</head>", 1)
        path.write_text(page, encoding="utf-8")
        changed += 1
    print(f"Rewrote {changed} karaoke challenge page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
