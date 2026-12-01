#!/usr/bin/env python3
"""Turn karaoke challenge index pages into hubs of separate song sessions.

Each challenge keeps one main page. The main page lists every song as its own
session and links to the existing standalone deck. It no longer repeats the
combined vocabulary and rounds of all songs.
"""
import argparse
import glob
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHALLENGE_GLOB = os.path.join(ROOT, 'sessions', 'karaoke-club', 'challenges', '**', 'index.html')
MARKER = '<!-- karaoke-challenge-hub -->'

LABELS = {
    'en': {
        'home': 'Home', 'events': 'Events', 'club': 'Karaoke Club', 'back': 'Back to Club',
        'format': 'Format', 'level': 'Level', 'language': 'Language', 'theme': 'Theme',
        'sessions': 'Sessions in this challenge', 'open': 'Open session',
        'separate': 'Each song is a separate session. Open one deck at a time.',
        'count': 'separate sessions',
    },
    'fr': {
        'home': 'Accueil', 'events': 'Événements', 'club': 'Karaoke Club', 'back': 'Retour au club',
        'format': 'Format', 'level': 'Niveau', 'language': 'Langue', 'theme': 'Thème',
        'sessions': 'Sessions de ce défi', 'open': 'Ouvrir la session',
        'separate': 'Chaque chanson est une session séparée. Ouvrez une session à la fois.',
        'count': 'sessions séparées',
    },
    'ru': {
        'home': 'Главная', 'events': 'События', 'club': 'Karaoke Club', 'back': 'Вернуться в клуб',
        'format': 'Формат', 'level': 'Уровень', 'language': 'Язык', 'theme': 'Тема',
        'sessions': 'Сессии этого челленджа', 'open': 'Открыть сессию',
        'separate': 'Каждая песня — отдельная сессия. Открывайте по одной.',
        'count': 'отдельных сессий',
    },
    'el': {
        'home': 'Αρχική', 'events': 'Εκδηλώσεις', 'club': 'Karaoke Club', 'back': 'Πίσω στο Club',
        'format': 'Μορφή', 'level': 'Επίπεδο', 'language': 'Γλώσσα', 'theme': 'Θέμα',
        'sessions': 'Συνεδρίες αυτής της πρόκλησης', 'open': 'Άνοιγμα συνεδρίας',
        'separate': 'Κάθε τραγούδι είναι ξεχωριστή συνεδρία. Ανοίξτε μία κάθε φορά.',
        'count': 'ξεχωριστές συνεδρίες',
    },
    'es': {
        'home': 'Inicio', 'events': 'Eventos', 'club': 'Karaoke Club', 'back': 'Volver al club',
        'format': 'Formato', 'level': 'Nivel', 'language': 'Idioma', 'theme': 'Tema',
        'sessions': 'Sesiones de este reto', 'open': 'Abrir sesión',
        'separate': 'Cada canción es una sesión separada. Abre una a la vez.',
        'count': 'sesiones separadas',
    },
    'it': {
        'home': 'Home', 'events': 'Eventi', 'club': 'Karaoke Club', 'back': 'Torna al club',
        'format': 'Formato', 'level': 'Livello', 'language': 'Lingua', 'theme': 'Tema',
        'sessions': 'Sessioni di questa sfida', 'open': 'Apri sessione',
        'separate': 'Ogni canzone è una sessione separata. Apri una alla volta.',
        'count': 'sessioni separate',
    },
}


def clean(value):
    value = re.sub(r'<[^>]+>', ' ', value or '')
    return re.sub(r'\s+', ' ', html.unescape(value)).strip()


def esc(value):
    return html.escape(clean(value), quote=True)


def meta_items(page):
    items = []
    for block in re.findall(r'<div class="meta-item">(.*?)</div>', page, re.S):
        label = re.search(r'<h4[^>]*>(.*?)</h4>', block, re.S)
        value = re.search(r'<p[^>]*>(.*?)</p>', block, re.S)
        if label and value:
            items.append((clean(label.group(1)), clean(value.group(1))))
    return items


def first_meta(items, index, fallback=''):
    return items[index][1] if len(items) > index else fallback


def page_title(page):
    match = re.search(r'<h1[^>]*>(.*?)</h1>', page, re.S)
    return clean(match.group(1)) if match else ''


def session_date(page):
    match = re.search(r'<p[^>]*class="session-date"[^>]*>(.*?)</p>', page, re.S)
    return clean(match.group(1)) if match else ''


def song_data(path):
    page = open(path, encoding='utf-8').read()
    items = meta_items(page)
    date = session_date(page)
    artist = date.split('•', 1)[0].strip() if '•' in date else ''
    return {
        'title': page_title(page),
        'file': os.path.basename(path),
        'artist': artist,
        'duration': first_meta(items, 0),
        'language': first_meta(items, 1),
        'level': first_meta(items, 2),
        'theme': first_meta(items, 3),
    }


def description(page):
    match = re.search(
        r'<div style="margin-bottom: 2rem; line-height: 1\.6;[^"]*">\s*(<p[^>]*>.*?</p>)\s*</div>',
        page, re.S)
    if match:
        return match.group(1)
    match = re.search(r'<meta name="description" content="([^"]*)"', page)
    return f'<p>{html.escape(clean(match.group(1)))}</p>' if match else ''


def level_code(value):
    match = re.search(r'\b([ABC][12])\b', value or '')
    return match.group(1) if match else clean(value)


def card(song, labels):
    tag = level_code(song['level'])
    theme = song['theme'] or song['language']
    duration = f" · {esc(song['duration'])}" if song['duration'] else ''
    artist = f'<span class="karaoke-card-artist" style="display:block; font-size:0.85rem; color:var(--muted);">{esc(song["artist"])}</span>' if song['artist'] else ''
    return f'''<article class="history-session" style="height:100%; display:flex; flex-direction:column; justify-content:space-between; background:var(--cosy-color-surface-raised, #fff); border:1px solid var(--border); border-radius:16px; padding:1.25rem; box-shadow:var(--shadow-sm, 0 2px 8px rgba(0,0,0,.06));">
<div class="karaoke-card-meta"><span class="club-tag" style="font-weight:700; font-size:0.75rem; padding:2px 8px; border-radius:4px;">{esc(tag)}</span></div>
<div class="karaoke-card-body">
<h4 class="karaoke-card-title" style="margin:0.5rem 0 0.25rem;">{esc(song['title'])}</h4>
{artist}
<p class="karaoke-card-desc" style="margin-top:0.5rem; font-size:0.9rem; color:var(--ink-soft);">{esc(theme)}{duration}</p>
</div>
<div class="karaoke-card-action" style="margin-top:1rem;"><a class="btn-primary" href="{esc(song['file'])}" style="display:block; text-align:center;">{esc(labels['open'])} →</a></div>
</article>'''


def hub_main(page, page_path):
    lang = (re.search(r'<html[^>]*\blang="([^"]+)"', page) or [None, 'en'])[1].split('-')[0]
    labels = LABELS.get(lang, LABELS['en'])
    depth = len(os.path.relpath(page_path, ROOT).split(os.sep)) - 1
    prefix = '../' * depth
    if lang == 'en':
        home_href = prefix + 'index.html'
        events_href = prefix + 'index.html'
        club_href = prefix + 'karaoke-club.html'
    else:
        home_href = 'https://cosylanguages.github.io/COSYlanguages/'
        events_href = 'https://cosylanguages.github.io/COSYevents/'
        club_href = 'https://cosylanguages.github.io/COSYevents/karaoke-club.html'
    items = meta_items(page)
    title = page_title(page)
    date = session_date(page)
    desc = description(page)
    directory = os.path.dirname(page_path)

    songs = [song_data(p) for p in sorted(glob.glob(os.path.join(directory, '*.html')))
             if os.path.basename(p) != 'index.html']
    by_title = {s['title']: s for s in songs}
    ordered = []
    for heading in re.findall(r'<vim-choice-option-title>(.*?)</vim-choice-option-title>', page, re.S):
        heading = clean(heading)
        if heading in by_title:
            ordered.append(by_title.pop(heading))
    ordered.extend(by_title.values())

    level = first_meta(items, 2, date.split('•')[-1].strip() if '•' in date else '')
    language = first_meta(items, 1)
    theme = first_meta(items, 3)
    count = len(ordered)
    count_text = f"{count} {labels['count']}"

    cards = '\n'.join(card(song, labels) for song in ordered)
    desc_html = desc or f'<p>{esc(title)} — {count_text}.</p>'

    return f'''<main class="content-container">
{MARKER}
<nav class="cosy-breadcrumbs" aria-label="Breadcrumb">
<a href="{home_href}">{esc(labels['home'])}</a> <span class="sep">/</span>
<a href="{events_href}">{esc(labels['events'])}</a> <span class="sep">/</span>
<a href="{club_href}">{esc(labels['club'])}</a> <span class="sep">/</span>
<span class="current">{esc(title)}</span>
</nav>
<a class="back-link" href="{club_href}">← {esc(labels['back'])}</a>
<div class="session-meta-grid">
<div class="meta-item"><h4>{esc(labels['format'])}</h4><p>{esc(count_text)}</p></div>
<div class="meta-item"><h4>{esc(labels['level'])}</h4><p>{esc(level)}</p></div>
<div class="meta-item"><h4>{esc(labels['language'])}</h4><p>{esc(language)}</p></div>
<div class="meta-item"><h4>{esc(labels['theme'])}</h4><p>{esc(theme)}</p></div>
</div>
<div style="margin-bottom: 2rem; line-height: 1.6; color: var(--ink-soft); font-size: 0.95rem;">
{desc_html}
<p style="margin-top:0.75rem;"><strong>{esc(labels['separate'])}</strong></p>
</div>
<h2 style="margin: 2rem 0 1rem; font-size: 1.5rem;">🎵 {esc(labels['sessions'])}</h2>
<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:1.25rem;">
{cards}
</div>
</main>'''


def build(page_path):
    page = open(page_path, encoding='utf-8').read()
    main = re.search(r'<main class="content-container">.*?</main>', page, re.S)
    if not main:
        return page, False
    new = page[:main.start()] + hub_main(page, page_path) + page[main.end():]
    return new, new != page


def check(page_path):
    page = open(page_path, encoding='utf-8').read()
    directory = os.path.dirname(page_path)
    problems = []
    if MARKER not in page:
        problems.append('missing hub marker')
    if 'vocab-grid-10' in page or 'vim-choice' in page:
        problems.append('still contains combined session content')
    for song in sorted(glob.glob(os.path.join(directory, '*.html'))):
        name = os.path.basename(song)
        if name == 'index.html':
            continue
        if f'href="{name}"' not in page:
            problems.append(f'missing link to {name}')
    return problems


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    pages = sorted(glob.glob(CHALLENGE_GLOB, recursive=True))
    if args.check:
        failures = []
        for page_path in pages:
            problems = check(page_path)
            if problems:
                failures.append(f'{os.path.relpath(page_path, ROOT)}: ' + '; '.join(problems))
        if failures:
            print('\n'.join(failures))
            print(f'{len(failures)} karaoke challenge hubs are out of date')
            sys.exit(1)
        print(f'All {len(pages)} karaoke challenge hubs are up to date')
        return
    changed = 0
    for page_path in pages:
        new, different = build(page_path)
        if different:
            open(page_path, 'w', encoding='utf-8').write(new)
            changed += 1
    print(f'Rebuilt {changed} of {len(pages)} karaoke challenge hubs')


if __name__ == '__main__':
    main()
