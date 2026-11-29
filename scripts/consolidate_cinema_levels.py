#!/usr/bin/env python3
"""Collapse Cinema Club levels to A0-A1, A2, B1-B2 and C1-C2."""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SESSION_DIR = os.path.join(ROOT, 'sessions', 'cinema-club')
EVENTS_PATH = os.path.join(ROOT, 'data', 'events', 'cinema-club.json')
SESSIONS_PATH = os.path.join(ROOT, 'data', 'sessions.json')
VOCAB_PATH = os.path.join(ROOT, 'data', 'cinema-vocabulary.json')
HUB_PATH = os.path.join(ROOT, 'cinema-club.html')

PAIRS = {
    'beautiful-thing': ('beautiful-thing-intermediate', 'beautiful-thing-upper-intermediate'),
    'coda': ('coda-intermediate', 'coda-upper-intermediate'),
    'free-guy': ('free-guy-intermediate', 'free-guy-upper-intermediate'),
    'hello-dolly': ('hello-dolly-intermediate', 'hello-dolly-upper-intermediate'),
    'julie-and-julia': ('julie-and-julia-intermediate', 'julie-and-julia-upper-intermediate'),
    'roman-holiday': ('roman-holiday-intermediate', 'roman-holiday-upper-intermediate'),
    'stepmom': ('stepmom-intermediate', 'stepmom-upper-intermediate'),
    'the-devil-wears-prada': ('the-devil-wears-prada-intermediate', 'the-devil-wears-prada-upper-intermediate'),
    'the-first-wives-club': ('the-first-wives-club-intermediate', 'the-first-wives-club-upper-intermediate'),
    'the-mummy': ('the-mummy-intermediate', 'the-mummy-upper-intermediate'),
    'the-notebook': ('the-notebook-intermediate', 'the-notebook-upper-intermediate'),
    'the-pianist': ('the-pianist-intermediate', 'the-pianist-upper-intermediate'),
    'what-women-want': ('what-women-want-intermediate', 'what-women-want-upper-intermediate'),
}

A0_A1 = {
    '101-and-102-dalmatians',
    'destino',
    'homeward-bound',
    'luck',
    'the-swan-princess',
}

A2 = {
    '16-wishes',
    'ratatouille-english',
    'ratatouille-french',
}

BAND_SLUG = {'A0–A1': 'a0-a1', 'A2': 'a2', 'B1–B2': 'b1-b2', 'C1–C2': 'c1-c2'}
BAND_CLASS = {'A0–A1': 'tag-a1', 'A2': 'tag-a2', 'B1–B2': 'tag-b1', 'C1–C2': 'tag-c1'}


def read(path):
    with open(path, encoding='utf-8') as handle:
        return handle.read()


def write(path, text):
    with open(path, 'w', encoding='utf-8') as handle:
        handle.write(text)


def is_stub(html):
    return 'http-equiv="refresh"' in html or 'window.location.replace' in html


def set_level(html, band):
    pattern = re.compile(r'(<h4[^>]*>\s*Level\s*</h4>\s*<p[^>]*>)(.*?)(</p>)', re.I | re.S)
    if not pattern.search(html):
        return html
    return pattern.sub(lambda match: match.group(1) + band + match.group(3), html, count=1)


def set_title_band(html, band):
    def replace(match):
        title = match.group(1)
        title = re.sub(r'\s*\((?:Upper[- ]Intermediate|Intermediate)\)', '', title, flags=re.I)
        title = re.sub(r'\s*\((?:A0|A1|A2|B1|B2|C1|C2)(?:[-–](?:A1|A2|B1|B2|C1|C2))?\)', '', title)
        title = re.sub(r'\s*:\s*COSYlanguages\s*$', '', title, flags=re.I)
        return f'<title>{title} ({band}) : COSYlanguages</title>'
    return re.sub(r'<title>(.*?)</title>', replace, html, count=1, flags=re.S | re.I)


def set_meta_band(html, band):
    html = re.sub(
        r'•\s*(?:A0|A1|A2|B1|B2|C1|C2)(?:\s*[/\-–]\s*(?:A0|A1|A2|B1|B2|C1|C2))?\.',
        f'• {band}.',
        html,
        count=1,
    )
    html = re.sub(
        r'\((?:Upper[- ]Intermediate|Intermediate)(?: level)?\)',
        f'({band} level)',
        html,
        flags=re.I,
    )
    html = re.sub(
        r'\((?:A0|A1|A2|B1|B2|C1|C2)(?:[-–](?:A1|A2|B1|B2|C1|C2))? level\)',
        f'({band} level)',
        html,
        count=1,
    )
    return html


def set_session_date(html, band):
    return re.sub(
        r'(<p[^>]*class="session-date"[^>]*>.*?•\s*)[^<]*(</p>)',
        rf'\1{band}\2',
        html,
        count=1,
        flags=re.S,
    )


def set_canonical(html, sid):
    return re.sub(
        r'(<link rel="canonical" href="[^"]*/sessions/cinema-club/)[^"]+(")',
        rf'\1{sid}.html\2',
        html,
        count=1,
    )


def stub(target, title):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url={target}">
  <meta name="robots" content="noindex">
  <link rel="canonical" href="{target}">
  <title>Session merged - {title}</title>
  <script>window.location.replace('{target}');</script>
</head>
<body>
  <h1>Session merged</h1>
  <p>This level has been merged into <a href="{target}">{title}</a>.</p>
</body>
</html>
'''


def band_for(level, sid):
    if sid in A0_A1:
        return 'A0–A1'
    if sid in A2:
        return 'A2'
    value = (level or '').upper().replace('–', '-')
    if 'C1' in value or 'C2' in value:
        return 'C1–C2'
    if 'B1' in value or 'B2' in value:
        return 'B1–B2'
    if 'A2' in value:
        return 'A2'
    if 'A0' in value or 'A1' in value:
        return 'A0–A1'
    return 'B1–B2'


def merge_units(intermediate, upper):
    units = []
    seen = set()
    for unit in intermediate[:5] + upper[:5]:
        key = unit['term'].lower()
        if key not in seen:
            units.append(unit)
            seen.add(key)
    for unit in intermediate[5:] + upper[5:]:
        if len(units) >= 10:
            break
        key = unit['term'].lower()
        if key not in seen:
            units.append(unit)
            seen.add(key)
    return units[:10]


def find_block_end(html, start):
    depth = 0
    index = start
    while index < len(html):
        match = re.search(r'<div\b|</div>', html[index:], re.I)
        if not match:
            return len(html)
        position = index + match.start()
        if match.group(0).lower().startswith('<div'):
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                return position + len('</div>')
        index = position + len(match.group(0))
    return len(html)


def card_blocks(html):
    blocks = []
    for match in re.finditer(r'<div class="cinema-clapperboard-card history-session"[^>]*>', html):
        start = match.start()
        end = find_block_end(html, start)
        blocks.append((start, end, html[start:end]))
    return blocks


def set_badge(card, band):
    level_pattern = r'<span class="club-tag tag-(?:a1|a2|b1|b2|c1|c2)">[^<]*</span>'
    matches = list(re.finditer(level_pattern, card))
    if matches:
        first = matches[0]
        card = (
            card[:first.start()]
            + f'<span class="club-tag {BAND_CLASS[band]}">{band}</span>'
            + card[first.end():]
        )
        card = re.sub(level_pattern, '', card)
    card = re.sub(
        r'(<span class="club-tag"[^>]*>)\s*(?:A0|A1|A2|B1|B2|C1|C2)\s*(</span>)',
        lambda match: match.group(1) + band + match.group(2),
        card,
    )
    return card


def main():
    events = json.loads(read(EVENTS_PATH))
    sessions = json.loads(read(SESSIONS_PATH))
    films = json.loads(read(VOCAB_PATH))

    sid_band = {session['id']: band_for(session.get('level_range', ''), session['id'])
                for session in events['sessions']}
    pair_ids = {value for pair in PAIRS.values() for value in pair}
    base_for = {value: base for base, pair in PAIRS.items() for value in pair}

    by_id = {session['id']: session for session in events['sessions']}
    new_sessions = []
    inserted = set()
    for session in events['sessions']:
        sid = session['id']
        if sid in pair_ids:
            base = base_for[sid]
            if base in inserted:
                continue
            entry = json.loads(json.dumps(by_id[PAIRS[base][1]]))
            entry['id'] = base
            entry['level_range'] = 'B1–B2'
            new_sessions.append(entry)
            inserted.add(base)
        else:
            session['level_range'] = sid_band[sid]
            new_sessions.append(session)
    events['sessions'] = new_sessions
    write(EVENTS_PATH, json.dumps(events, indent=2, ensure_ascii=False) + '\n')

    by_href = {session.get('href', ''): session for session in sessions}
    new_list = []
    inserted = set()
    for session in sessions:
        href = session.get('href', '')
        if not href.startswith('sessions/cinema-club/'):
            new_list.append(session)
            continue
        sid = href.rsplit('/', 1)[-1][:-5]
        if sid in pair_ids:
            base = base_for[sid]
            if base in inserted:
                continue
            upper = by_href.get(f'sessions/cinema-club/{PAIRS[base][1]}.html')
            if upper is None:
                continue
            entry = json.loads(json.dumps(upper))
            entry['href'] = f'sessions/cinema-club/{base}.html'
            entry['level'] = 'B1–B2'
            new_list.append(entry)
            inserted.add(base)
        else:
            session['level'] = sid_band.get(sid, band_for(session.get('level', ''), sid))
            new_list.append(session)
    write(SESSIONS_PATH, json.dumps(new_list, indent=2, ensure_ascii=False) + '\n')

    new_films = {}
    for sid, film in films.items():
        if sid in pair_ids:
            base = base_for[sid]
            if base in new_films:
                continue
            intermediate = films.get(PAIRS[base][0])
            upper = films.get(PAIRS[base][1])
            if intermediate and upper:
                merged = json.loads(json.dumps(upper))
                merged['units'] = merge_units(intermediate['units'], upper['units'])
            elif upper:
                merged = json.loads(json.dumps(upper))
            elif intermediate:
                merged = json.loads(json.dumps(intermediate))
            else:
                continue
            merged['level'] = 'B1–B2'
            new_films[base] = merged
        else:
            film['level'] = sid_band.get(sid, band_for(film.get('level', ''), sid))
            new_films[sid] = film
    write(VOCAB_PATH, json.dumps(new_films, indent=2, ensure_ascii=False) + '\n')

    for base, (intermediate_id, upper_id) in PAIRS.items():
        upper_path = os.path.join(SESSION_DIR, f'{upper_id}.html')
        base_path = os.path.join(SESSION_DIR, f'{base}.html')
        upper_html = read(upper_path)
        if is_stub(upper_html):
            continue
        base_html = set_title_band(upper_html, 'B1–B2')
        base_html = set_meta_band(base_html, 'B1–B2')
        base_html = set_session_date(base_html, 'B1–B2')
        base_html = set_level(base_html, 'B1–B2')
        base_html = set_canonical(base_html, base)
        write(base_path, base_html)
        title = new_films.get(base, {}).get('title') or base.replace('-', ' ').title()
        write(os.path.join(SESSION_DIR, f'{intermediate_id}.html'), stub(f'{base}.html', title))
        write(upper_path, stub(f'{base}.html', title))

    for name in os.listdir(SESSION_DIR):
        if not name.endswith('.html'):
            continue
        sid = name[:-5]
        if sid in pair_ids or sid in PAIRS:
            continue
        path = os.path.join(SESSION_DIR, name)
        html = read(path)
        if is_stub(html):
            continue
        band = sid_band.get(sid)
        if not band:
            continue
        updated = set_title_band(html, band)
        updated = set_meta_band(updated, band)
        updated = set_session_date(updated, band)
        updated = set_level(updated, band)
        if updated != html:
            write(path, updated)

    hub = read(HUB_PATH)
    buttons = '''<button class="filter-btn active" data-level-filter="all">All</button>
          <button class="filter-btn" data-level-filter="a0-a1">A0–A1</button>
          <button class="filter-btn" data-level-filter="a2">A2</button>
          <button class="filter-btn" data-level-filter="b1-b2">B1–B2</button>
          <button class="filter-btn" data-level-filter="c1-c2">C1–C2</button>'''
    hub = re.sub(
        r'(<div class="level-filter-buttons"[^>]*>).*?(</div>)',
        lambda match: match.group(1) + '\n          ' + buttons + '\n        ' + match.group(2),
        hub,
        count=1,
        flags=re.S,
    )

    replacements = []
    for start, end, card in card_blocks(hub):
        href_match = re.search(r'href="sessions/cinema-club/([^"]+)\.html"', card)
        if not href_match:
            continue
        sid = href_match.group(1)
        if sid in pair_ids:
            base = base_for[sid]
            if sid != PAIRS[base][1]:
                replacements.append((start, end, ''))
                continue
            merged = card.replace(
                f'sessions/cinema-club/{sid}.html',
                f'sessions/cinema-club/{base}.html',
            )
            merged = re.sub(r'data-level="[^"]*"', 'data-level="b1-b2"', merged, count=1)
            merged = set_badge(merged, 'B1–B2')
            merged = re.sub(r'\sdata-cms-id="[^"]*"', '', merged)
            replacements.append((start, end, merged))
        else:
            band = sid_band.get(sid)
            if not band:
                continue
            updated = re.sub(r'data-level="[^"]*"', f'data-level="{BAND_SLUG[band]}"', card, count=1)
            updated = set_badge(updated, band)
            if updated != card:
                replacements.append((start, end, updated))

    for start, end, replacement in sorted(replacements, reverse=True):
        hub = hub[:start] + replacement + hub[end:]

    script = '''<script>
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.history-session'));
  var levelButtons = Array.prototype.slice.call(document.querySelectorAll('[data-level-filter]'));
  var langButtons = Array.prototype.slice.call(document.querySelectorAll('[data-lang-filter]'));
  var level = 'all';
  var lang = 'all';
  function apply() {
    var visible = 0;
    cards.forEach(function (card) {
      var levels = (card.getAttribute('data-level') || '').split(/\\s+/);
      var cardLang = card.getAttribute('data-lang') || '';
      var show = (level === 'all' || levels.indexOf(level) !== -1) && (lang === 'all' || cardLang === lang);
      card.style.display = show ? '' : 'none';
      if (show) visible += 1;
    });
    var count = document.getElementById('cinema-result-count');
    if (count) count.textContent = 'Showing ' + visible + ' film' + (visible === 1 ? '' : 's');
  }
  levelButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      levelButtons.forEach(function (item) { item.classList.remove('active'); });
      button.classList.add('active');
      level = button.getAttribute('data-level-filter');
      apply();
    });
  });
  langButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      langButtons.forEach(function (item) { item.classList.remove('active'); });
      button.classList.add('active');
      lang = button.getAttribute('data-lang-filter');
      apply();
    });
  });
  apply();
})();
</script>
'''
    if "querySelectorAll('[data-level-filter]')" not in hub:
        hub = hub.replace('</body>', script + '</body>')
    write(HUB_PATH, hub)

    print(f'Consolidated {len(PAIRS)} pairs; films: {len(new_films)}; events: {len(new_sessions)}; sessions: {len(new_list)}')


if __name__ == '__main__':
    main()
