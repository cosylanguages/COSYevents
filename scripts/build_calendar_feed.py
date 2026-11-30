#!/usr/bin/env python3
"""Build events.ics and the calendar's JSON-LD block from events.json."""
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
EVENTS = ROOT / "shared" / "calendar-data" / "events.json"
ICS = ROOT / "events.ics"
INDEX = ROOT / "index.html"

SITE = "https://cosylanguages.github.io/COSYevents/"
SOURCE_TZ = ZoneInfo("Europe/Paris")
SESSION = timedelta(minutes=60)
START = "<!-- cosy-calendar-schema:start -->"
END = "<!-- cosy-calendar-schema:end -->"


def load():
    events = json.loads(EVENTS.read_text(encoding="utf-8"))
    for event in events:
        event["_start"] = datetime.strptime(
            f"{event['date']} {event['time']}", "%Y-%m-%d %H:%M"
        ).replace(tzinfo=SOURCE_TZ)
    return sorted(events, key=lambda e: (e["_start"], e["title"]))


def register_url(event):
    return event.get("materials") or event.get("registration_link") or SITE


def escape_text(value):
    return (
        str(value)
        .replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\n", "\\n")
    )


def fold(line):
    raw = line.encode("utf-8")
    if len(raw) <= 75:
        return line
    parts, current = [], b""
    for char in line:
        encoded = char.encode("utf-8")
        if len(current) + len(encoded) > 72:
            parts.append(current.decode("utf-8"))
            current = b""
        current += encoded
    parts.append(current.decode("utf-8"))
    return "\r\n ".join(parts)


def build_ics(events):
    # A wall-clock stamp would make every run rewrite the file; the latest event
    # start is stable and still a truthful "last modified" for the feed.
    stamp = max(e["_start"] for e in events).astimezone(ZoneInfo("UTC")).strftime(
        "%Y%m%dT%H%M%SZ"
    )
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//COSYevents//Calendar//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:COSYevents",
        "X-WR-CALDESC:Language events: speaking clubs, cinema, karaoke and specials.",
        "X-WR-TIMEZONE:Europe/Paris",
    ]
    for event in events:
        start = event["_start"].astimezone(ZoneInfo("UTC"))
        end = (event["_start"] + SESSION).astimezone(ZoneInfo("UTC"))
        description = " · ".join(
            part
            for part in (
                event.get("description", ""),
                f"{event.get('language', '')} · {event.get('level', '')}".strip(" ·"),
                f"Host: {event['host']}" if event.get("host") else "",
            )
            if part
        )
        lines += [
            "BEGIN:VEVENT",
            f"UID:{event['id']}@cosyevents",
            f"DTSTAMP:{stamp}",
            f"DTSTART:{start.strftime('%Y%m%dT%H%M%SZ')}",
            f"DTEND:{end.strftime('%Y%m%dT%H%M%SZ')}",
            fold(f"SUMMARY:{escape_text(event['title'])}"),
            fold(f"DESCRIPTION:{escape_text(description)}"),
            f"URL:{register_url(event)}",
            fold(f"CATEGORIES:{escape_text(event.get('type', 'event'))}"),
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    return "\r\n".join(lines) + "\r\n"


def build_schema(events):
    items = []
    for index, event in enumerate(events, start=1):
        entry = [
            {"@type": "ListItem", "position": index, "item": {
                "@type": "Event",
                "name": event["title"],
                "startDate": event["_start"].isoformat(),
                "endDate": (event["_start"] + SESSION).isoformat(),
                "eventStatus": "https://schema.org/EventScheduled",
                "eventAttendanceMode": "https://schema.org/OnlineEventAttendanceMode",
                "description": event.get("description", ""),
                "url": register_url(event),
                "image": event.get("poster") or f"{SITE}shared/assets/og-image.png",
                "inLanguage": event.get("language", "English"),
                "organizer": {
                    "@type": "Organization",
                    "name": "COSYevents",
                    "url": SITE,
                },
            }},
        ]
        items += entry
    schema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "COSYevents calendar",
        "itemListElement": items,
    }
    payload = json.dumps(schema, ensure_ascii=False, indent=2)
    return f'{START}\n<script type="application/ld+json">\n{payload}\n</script>\n{END}'


def main():
    check = "--check" in sys.argv
    events = load()
    ics = build_ics(events)
    index = INDEX.read_text(encoding="utf-8")
    block = build_schema(events)
    if START in index:
        updated = re.sub(
            re.escape(START) + r".*?" + re.escape(END), lambda _: block, index, flags=re.S
        )
    else:
        anchor = '<link rel="manifest" href="manifest.json">'
        if anchor not in index:
            sys.exit("index.html no longer links the manifest; cannot place the schema")
        updated = index.replace(anchor, anchor + "\n" + block, 1)
    stale = []
    if (ICS.read_bytes().decode("utf-8") if ICS.exists() else "") != ics:
        stale.append("events.ics")
    if updated != index:
        stale.append("index.html schema")
    if check:
        if stale:
            print(f"Calendar feed is out of date: {', '.join(stale)}", file=sys.stderr)
            sys.exit(1)
        print(f"Calendar feed is up to date ({len(events)} events).")
        return
    ICS.write_bytes(ics.encode("utf-8"))
    INDEX.write_text(updated, encoding="utf-8")
    print(f"Wrote events.ics and calendar schema from {len(events)} events.")


if __name__ == "__main__":
    main()
