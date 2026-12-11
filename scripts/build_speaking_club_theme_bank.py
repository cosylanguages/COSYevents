#!/usr/bin/env python3
"""Build the modern speaking-club theme bank on speaking-clubs.html."""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "speaking-clubs.html"
START = "<!-- modern-theme-bank:start -->"
END = "<!-- modern-theme-bank:end -->"

LEVELS = [
    ("A1", "data/basic-speaking-club-sessions.json", "sessions/basic-speaking-club"),
    ("A2", "data/a2-speaking-club-sessions.json", "sessions/a2-speaking-club"),
    ("B1–B2", "data/b1-b2-speaking-club-sessions.json", "sessions/b1-b2-speaking-club"),
    ("C1–C2", "data/c1-c2-speaking-club-sessions.json", "sessions/c1-c2-speaking-club"),
]


def esc(value):
    return html.escape(str(value), quote=True)


def validate(level_data):
    errors = []
    for label, sessions, _ in level_data:
        if len(sessions) != 30:
            errors.append(f"{label}: expected 30 sessions, found {len(sessions)}")
        for session in sessions:
            slug = session.get("slug", "?")
            if len(session.get("words", [])) != 10:
                errors.append(f"{label} {slug}: expected 10 vocabulary units")
            if not session.get("vocabulary_theme"):
                errors.append(f"{label} {slug}: missing vocabulary theme")
            if not session.get("question"):
                errors.append(f"{label} {slug}: missing opinion round")
            if not session.get("future", {}).get("prompts"):
                errors.append(f"{label} {slug}: missing future/response round")
    return errors


def build_section():
    rows = []
    level_data = [
        (label, json.loads((ROOT / path).read_text(encoding="utf-8")), directory)
        for label, path, directory in LEVELS
    ]
    errors = validate(level_data)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        sys.exit(1)
    for index in range(30):
        cells = []
        for _, sessions, directory in level_data:
            session = sessions[index]
            cells.append(
                f'<td><a href="{directory}/{esc(session["slug"])}.html">{esc(session["title"])}</a>'
                f'<span class="theme-bank-meta">10 words · 6 rounds</span></td>'
            )
        rows.append(f'<tr><td class="theme-bank-number">{index + 1:02d}</td>{"".join(cells)}</tr>')

    head = "".join(f"<th>{label}</th>" for label, _, _ in level_data)
    return f'''{START}
<section id="modern-theme-bank" style="max-width: 1200px; margin: 3rem auto; padding: 0 1.5rem;">
<style>
  .theme-bank-wrap {{ overflow-x: auto; border: 1px solid var(--border); border-radius: 16px; background: var(--warm-white); }}
  .theme-bank-table {{ width: 100%; border-collapse: collapse; min-width: 860px; font-size: 0.86rem; }}
  .theme-bank-table th {{ background: #087A80; color: #fff; text-align: left; padding: 0.85rem 0.75rem; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; }}
  .theme-bank-table td {{ border-top: 1px solid var(--border); padding: 0.7rem 0.75rem; vertical-align: top; line-height: 1.45; }}
  .theme-bank-table tr:nth-child(even) td {{ background: rgba(8, 122, 128, 0.035); }}
  .theme-bank-table a {{ color: var(--teal); font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }}
  .theme-bank-number {{ color: var(--muted); font-variant-numeric: tabular-nums; font-weight: 700; }}
  .theme-bank-meta {{ display: block; margin-top: 0.15rem; font-size: 0.7rem; color: var(--muted); }}
  .theme-bank-swipe {{ display: none; }}
  @media (max-width: 700px) {{
    .theme-bank-table {{ font-size: 0.8rem; }}
    .theme-bank-wrap {{ overscroll-behavior-x: contain; }}
    .theme-bank-swipe {{ display: block; margin: 0 0 0.65rem; color: var(--muted); font-size: 0.8rem; font-weight: 600; }}
    .theme-bank-table th:first-child,
    .theme-bank-table td:first-child {{ position: sticky; left: 0; z-index: 1; background: var(--warm-white); box-shadow: 1px 0 0 var(--border); }}
    .theme-bank-table th:first-child {{ z-index: 2; background: #087A80; }}
  }}
</style>
<h2 style="font-family: var(--font-serif); font-size: 1.7rem; margin-bottom: 0.5rem; color: var(--ink);">Modern theme bank: 120 adult sessions</h2>
<p style="max-width: 780px; color: var(--muted); line-height: 1.65; margin-bottom: 1.25rem;">Every level has 30 sessions. Each session focuses on one vocabulary theme, includes 10 vocabulary units, and runs in six rounds: vocabulary, discussion, this-or-that, roleplay, future plans, and reflection. The A1 decks are built to run without a teacher; A2 and above are led by a COSYlanguages teacher.</p>
<p class="theme-bank-swipe" aria-hidden="true">Swipe the table sideways to compare A1, A2, B1–B2 and C1–C2 →</p>
<div class="theme-bank-wrap">
<table class="theme-bank-table">
<thead><tr><th>#</th>{head}</tr></thead>
<tbody>
{chr(10).join(rows)}
</tbody>
</table>
</div>
</section>
{END}'''


def main():
    check = "--check" in sys.argv
    page = PAGE.read_text(encoding="utf-8")
    section = build_section()
    if START in page and END in page:
        new_page = re.sub(re.escape(START) + r".*?" + re.escape(END), section, page, flags=re.S)
    else:
        marker = "<!-- Section: Member reviews -->"
        new_page = page.replace(marker, section + "\n\n" + marker, 1)
    normalize = lambda text: re.sub(r'\s*data-cms-id="[^"]*"', "", text)
    if normalize(new_page) != normalize(page):
        if check:
            print("Speaking-club theme bank is out of date.", file=sys.stderr)
            sys.exit(1)
        PAGE.write_text(new_page, encoding="utf-8")
        print("Built speaking-club theme bank.")
    else:
        print("Speaking-club theme bank is up to date.")


if __name__ == "__main__":
    main()
