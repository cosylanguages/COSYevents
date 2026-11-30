#!/usr/bin/env python3
"""Apply data/session-vocabulary.json to legacy session Markdown and HTML."""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "session-vocabulary.json")


def yaml_scalar(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def render_markdown(vocabulary) -> str:
    lines = ["vocabulary:"]
    for item in vocabulary:
        lines.append(f"  - word: {yaml_scalar(item['word'])}")
        lines.append(f"    definition: {yaml_scalar(item['definition'])}")
        lines.append(f"    example: {yaml_scalar(item['example'])}")
    return "\n".join(lines)


def replace_markdown_vocabulary(text: str, block: str) -> str:
    lines = text.splitlines()
    start = next((i for i, line in enumerate(lines) if line.startswith("vocabulary:")), None)
    if start is None:
        raise ValueError("no vocabulary block")
    end = start + 1
    while end < len(lines) and (lines[end].startswith(" ") or not lines[end].strip()):
        end += 1
    return "\n".join(lines[:start] + block.splitlines() + lines[end:]) + ("\n" if text.endswith("\n") else "")


def render_cards(vocabulary) -> str:
    cards = []
    for item in vocabulary:
        cards.append(
            "\n<div class=\"vocab-card\">"
            f"\n<div class=\"vocab-word\">{html.escape(item['word'])}</div>"
            f"\n<div class=\"vocab-def\">{html.escape(item['definition'])}</div>"
            f"\n<div class=\"vocab-example\">{html.escape(item['example'])}</div>"
            "\n</div>"
        )
    return "".join(cards)


def replace_html_vocabulary(source: str, cards: str) -> str:
    match = re.search(r'(<div class="vocab-grid-10">)(.*?)(\n</div>\s*</section>)', source, re.S)
    if not match:
        raise ValueError("no vocab-grid-10")
    return source[:match.start(2)] + cards + source[match.end(2):]


def count_markdown_units(text: str) -> int:
    lines = text.splitlines()
    start = next((i for i, line in enumerate(lines) if line.startswith("vocabulary:")), None)
    if start is None:
        return 0
    count = 0
    for line in lines[start + 1:]:
        if line.startswith("  - word:"):
            count += 1
        elif not line.startswith(" "):
            break
    return count


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    with open(DATA, encoding="utf-8") as handle:
        data = json.load(handle)

    failures = []
    for page, entry in sorted(data.items()):
        html_path = os.path.join(ROOT, page)
        md_path = os.path.join(ROOT, entry["source"])
        vocabulary = entry["vocabulary"]
        if len(vocabulary) != 10:
            failures.append(f"{page}: JSON has {len(vocabulary)} units")
            continue

        source = open(html_path, encoding="utf-8").read()
        markdown = open(md_path, encoding="utf-8").read()

        if args.check:
            cards = len(re.findall(r'<div class="vocab-card">', source))
            units = count_markdown_units(markdown)
            if cards != 10:
                failures.append(f"{page}: HTML has {cards} cards")
            if units != 10:
                failures.append(f"{md_path}: Markdown has {units} units")
            continue

        source = replace_html_vocabulary(source, render_cards(vocabulary))
        markdown = replace_markdown_vocabulary(markdown, render_markdown(vocabulary))
        open(html_path, "w", encoding="utf-8").write(source)
        open(md_path, "w", encoding="utf-8").write(markdown)

    if failures:
        print("\n".join(failures))
        return 1
    print(f"All {len(data)} sessions have ten vocabulary units in Markdown and HTML.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
