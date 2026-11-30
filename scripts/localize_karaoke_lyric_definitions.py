#!/usr/bin/env python3
"""Remove English-only glosses from lyric-expression cards on localized pages.

The lyric-expression source data only carries English glosses. Rendering those
glosses on a French, Russian, Spanish, Italian or Greek page breaks the
monolingual session contract, so the localized pages show the expression and
its in-song example instead.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "karaoke-lyric-expressions.json"


def page_lang(rel):
    for lang in ("fr", "ru", "es", "it", "el"):
        if f"/{lang}/" in rel:
            return lang
    return "en"


def main():
    check = "--check" in sys.argv
    data = json.loads(DATA.read_text(encoding="utf-8"))
    changed = 0
    for rel, expressions in data.items():
        if page_lang(rel) == "en":
            continue
        path = ROOT / rel
        before = path.read_text(encoding="utf-8")
        after = before
        for expression in expressions:
            term = html.escape(expression["term"], quote=False)
            pattern = re.compile(
                r'(<div class="vocab-card"><div class="vocab-word"[^>]*>' + re.escape(term) +
                r'</div>\s*)<div class="vocab-def">.*?</div>\s*',
                re.S,
            )
            after = pattern.sub(r"\1", after)
        if after != before:
            changed += 1
            if check:
                print(f"Out of date: {rel}", file=sys.stderr)
            else:
                path.write_text(after, encoding="utf-8")
    print(f"{'Checked' if check else 'Localized'} lyric definitions: {changed} changed.")
    if check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
