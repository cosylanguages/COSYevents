#!/usr/bin/env python3
"""Move finished events out of the live calendar.

`shared/calendar-data/events.json` is what the .ics feeds, the homepage Event
list and the "next session" widgets read. An event left there after its date
keeps being published as scheduled, and its seat count keeps being offered, so
finished sessions move to `past-events.json` rather than being deleted.
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIVE = ROOT / "shared" / "calendar-data" / "events.json"
PAST = ROOT / "shared" / "calendar-data" / "past-events.json"


def load(path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else []


def dump(path, events):
    path.write_text(json.dumps(events, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    today = date.today().isoformat()
    events = load(LIVE)
    upcoming = [event for event in events if event["date"] >= today]
    finished = [event for event in events if event["date"] < today]
    if not finished:
        print(f"No past events to archive ({len(upcoming)} upcoming).")
        return

    archived = load(PAST)
    known = {(event["date"], event["title"]) for event in archived}
    archived += [event for event in finished if (event["date"], event["title"]) not in known]
    archived.sort(key=lambda event: (event["date"], event["time"]))
    dump(PAST, archived)
    dump(LIVE, upcoming)
    print(f"Archived {len(finished)} past event(s); {len(upcoming)} upcoming remain.")


if __name__ == "__main__":
    main()
