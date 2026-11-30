#!/usr/bin/env python3
"""Tie cinema discussion rounds to each film's stated thematic focus."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CINEMA = ROOT / "sessions" / "cinema-club"
MARKER = "<!-- cinema-themes:v1 -->"

THEME_LABELS = ("Thematic Focus", "Focus thématique", "Тематический фокус", "Enfoque temático")
GENERIC = {
    "en": "the film's themes",
    "fr": "les thèmes du film",
    "ru": "темы фильма",
    "es": "los temas de la película",
    "it": "i temi del film",
    "el": "τα θέματα της ταινίας",
}
FOCUS = {
    "en": "the film's thematic focus",
    "fr": "le focus thématique du film",
    "ru": "тематический фокус фильма",
    "es": "el enfoque temático de la película",
    "it": "il focus tematico del film",
    "el": "το θεματικό κέντρο της ταινίας",
}
PREP_FOCUS = {
    "en": "to the film's thematic focus",
    "fr": "au focus thématique du film",
    "ru": "с тематическим фокусом фильма",
    "es": "con el enfoque temático de la película",
    "it": "al focus tematico del film",
    "el": "με το θεματικό κέντρο της ταινίας",
}
APPEND_R1 = {
    "en": "How does your answer connect to the film's thematic focus ({theme})?",
    "fr": "Comment votre réponse se relie-t-elle au focus thématique du film ({theme}) ?",
    "ru": "Как ваш ответ связан с тематическим фокусом фильма ({theme})?",
    "es": "¿Cómo se relaciona tu respuesta con el enfoque temático de la película ({theme})?",
    "it": "Come si collega la tua risposta al focus tematico del film ({theme})?",
    "el": "Πώς συνδέεται η απάντησή σου με το θεματικό κέντρο της ταινίας ({theme});",
}
APPEND_R2 = {
    "en": "How does this connect to the film's thematic focus ({theme})?",
    "fr": "Comment cela se relie-t-il au focus thématique du film ({theme}) ?",
    "ru": "Как это связано с тематическим фокусом фильма ({theme})?",
    "es": "¿Cómo se relaciona esto con el enfoque temático de la película ({theme})?",
    "it": "Come si collega questo al focus tematico del film ({theme})?",
    "el": "Πώς συνδέεται αυτό με το θεματικό κέντρο της ταινίας ({theme});",
}

ITEM = re.compile(
    r'<div class="round-item">\s*<div class="round-item-main">(.*?)</div>\s*'
    r'<div class="round-item-personal">(.*?)</div>\s*</div>',
    re.S,
)


def text(value: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", " ", value)).strip()


def esc(value: str) -> str:
    return html.escape(value, quote=True)


def parse_theme(page: str) -> str:
    labels = "|".join(re.escape(label) for label in THEME_LABELS)
    match = re.search(rf"<h4[^>]*>(?:{labels})</h4>\s*<p[^>]*>(.*?)</p>", page, re.S)
    return text(match.group(1)).rstrip(" .;:") if match else ""


def section_bounds(page: str, start_id: str) -> tuple[int, int] | None:
    start = page.find(f'id="{start_id}"')
    if start < 0:
        return None
    following = re.search(r'id="s-[^"]+"', page[start + 1:])
    end = start + 1 + following.start() if following else len(page)
    return start, end


def replace_main(block: str, match: re.Match[str], new_main: str) -> str:
    return block[: match.start(1)] + new_main + block[match.end(1):]


def main() -> int:
    changed = 0
    skipped = 0
    for path in sorted(CINEMA.glob("*.html")):
        if path.name == "index.html":
            continue
        page = path.read_text(encoding="utf-8")
        theme = parse_theme(page)
        if not theme:
            continue
        if MARKER in page and "--force" not in sys.argv:
            continue
        r1_bounds = section_bounds(page, "s-r1")
        r2_bounds = section_bounds(page, "s-r2")
        if not r1_bounds or not r2_bounds or r1_bounds[1] > r2_bounds[0]:
            print(f"skip {path.name}: missing or misordered rounds", file=sys.stderr)
            skipped += 1
            continue
        r1 = page[r1_bounds[0]:r1_bounds[1]]
        r2 = page[r2_bounds[0]:r2_bounds[1]]
        if len(ITEM.findall(r1)) != 10 or len(ITEM.findall(r2)) != 10:
            print(f"skip {path.name}: items {len(ITEM.findall(r1))}/{len(ITEM.findall(r2))}", file=sys.stderr)
            skipped += 1
            continue

        lang_match = re.search(r'<html[^>]*\blang="([a-z]{2})"', page)
        lang = lang_match.group(1) if lang_match and lang_match.group(1) in APPEND_R1 else "en"
        theme_html = esc(theme)
        focus = FOCUS[lang]
        generic = re.compile(re.escape(GENERIC[lang]), re.I)
        r1 = generic.sub(f"{focus} ({theme_html})", r1)
        r2 = generic.sub(f"{focus} ({theme_html})", r2)

        if theme.lower() not in text(r1).lower():
            r1_items = list(ITEM.finditer(r1))
            r1_main = r1_items[-1].group(1) + " " + APPEND_R1[lang].format(theme=theme_html)
            r1 = replace_main(r1, r1_items[-1], r1_main)

        if theme.lower() not in text(r2).lower():
            r2_items = list(ITEM.finditer(r2))
            r2_main = r2_items[0].group(1) + " " + APPEND_R2[lang].format(theme=theme_html)
            r2 = replace_main(r2, r2_items[0], r2_main)

        page = page[:r1_bounds[0]] + r1 + page[r1_bounds[1]:r2_bounds[0]] + r2 + page[r2_bounds[1]:]
        if MARKER not in page:
            page = page.replace("</head>", f"{MARKER}\n</head>", 1)
        path.write_text(page, encoding="utf-8")
        changed += 1
    print(f"Rewrote {changed} cinema page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
