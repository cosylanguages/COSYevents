#!/usr/bin/env python3
"""Localize cinema-club event records for non-English films."""
import json
import sys
from pathlib import Path

from cinema_localized_data import PROMPTS

ROOT = Path(__file__).resolve().parent.parent
LOCALIZED = ROOT / "data" / "cinema-localized.json"
EVENTS = ROOT / "data" / "events" / "cinema-club.json"

CATEGORIES = {
    "fr": ("Analyse de scène et de thème", "Interprétation artistique"),
    "ru": ("Анализ сцены и темы", "Художественная интерпретация"),
    "es": ("Análisis de escena y tema", "Interpretación artística"),
}


def prompts_for(film):
    ctx = dict(
        title=film["title"], grammar=film.get("grammar_inline", film["grammar_focus"]),
        protagonist=film["protagonist"], conflict=film["conflict"], secondary=film["secondary"],
    )
    result = []
    for part, category in zip(("part1", "part2"), CATEGORIES[film["lang"]]):
        for i, (main, personal) in enumerate(PROMPTS[film["lang"]][part]):
            if i < 5:
                ctx["theme"] = film["themes"][i]
            else:
                ctx["slang"] = film["slang"][i - 5]
            result.append({
                "level": film["level"],
                "category": category,
                "text": main.format(**ctx) + " " + personal.format(**ctx),
            })
    return result


def main():
    check = "--check" in sys.argv
    localized = json.loads(LOCALIZED.read_text(encoding="utf-8"))
    events = json.loads(EVENTS.read_text(encoding="utf-8"))
    before = json.dumps(events, ensure_ascii=False, sort_keys=True)
    for session in events["sessions"]:
        film = localized.get(session["id"])
        if not film:
            continue
        session["title"] = film["title"]
        session["level_range"] = film["level"]
        session["vocabulary_primer"] = [
            {
                "term": unit["term"],
                "part_of_speech": unit["pos"],
                "definition": unit["definition"],
                "example": unit["example"],
                "antonym": unit.get("antonym", ""),
                "antonym_definition": unit.get("antonym_definition", ""),
                "source": unit.get("source", "context"),
            }
            for unit in film["vocab"]
        ]
        session["prompts"] = prompts_for(film)
    after = json.dumps(events, ensure_ascii=False, sort_keys=True)
    if after != before:
        if check:
            print("Cinema event records are out of date.", file=sys.stderr)
            sys.exit(1)
        EVENTS.write_text(json.dumps(events, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("Localized cinema event records.")
    else:
        print("Cinema event records are up to date.")


if __name__ == "__main__":
    main()
