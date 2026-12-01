#!/usr/bin/env python3
"""Render lyric-expression cards from data/karaoke-lyric-expressions.json."""
import argparse, glob, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data', 'karaoke-lyric-expressions.json')
HEADINGS = {
    'en': "🎵 Lyric expressions",
    'fr': "🎵 Expressions de la chanson",
    'ru': "🎵 Выражения из песни",
    'es': "🎵 Expresiones de la canción",
    'it': "🎵 Espressioni della canzone",
    'el': "🎵 Εκφράσεις του τραγουδιού",
}
OPPOSITE_LABELS = {
    'en': 'Opposite:',
    'fr': 'Contraire :',
    'ru': 'Противоположное:',
    'es': 'Opuesto:',
    'it': 'Contrario:',
    'el': 'Αντίθετο:',
}

CARD = '''<div class="vocab-card"><div class="vocab-word" style="font-size: 1.1rem; font-weight: bold; color: var(--indigo); margin-bottom: 0.25rem;">{term}</div>
<div class="vocab-def">{definition}</div>
<div class="vocab-example">{example}</div>
<div class="vocab-opposite" style="margin-top: 6px; font-size: 0.8rem; color: var(--muted); border-top: 1px dashed var(--border); padding-top: 4px;"><strong>{opposite_label}</strong> <span class="vocab-opp-word" style="font-weight: 600;">{opposite}</span></div>
</div>
'''

CARD_NO_DEF = '''<div class="vocab-card"><div class="vocab-word" style="font-size: 1.1rem; font-weight: bold; color: var(--indigo); margin-bottom: 0.25rem;">{term}</div>
<div class="vocab-example">{example}</div>
<div class="vocab-opposite" style="margin-top: 6px; font-size: 0.8rem; color: var(--muted); border-top: 1px dashed var(--border); padding-top: 4px;"><strong>{opposite_label}</strong> <span class="vocab-opp-word" style="font-weight: 600;">{opposite}</span></div>
</div>
'''


def page_lang(rel):
    for lang in ('fr', 'ru', 'es', 'it', 'el'):
        if f'/{lang}/' in rel:
            return lang
    return 'en'

def esc(value):
    return html.escape(value, quote=False)

def find_div_end(text, start):
    depth = 0
    for match in re.finditer(r'<div\b|</div>', text[start:]):
        depth += 1 if match.group(0).startswith('<div') else -1
        if depth == 0:
            return start + match.end()
    raise ValueError('unclosed div')

def terms_in(grid):
    return [html.unescape(re.sub('<[^>]+>', '', match)) for match in
            re.findall(r'<div class="vocab-word"[^>]*>(.*?)</div>', grid, re.S)]

def bank_tag(term):
    tag = re.sub(r'\s*\((?:f|m)\.\)\s*$', '', term.strip())
    tag = re.sub(r"^(Le|La|Les|L'|L’|Un|Une|Des|The|A|An)\s+", '', tag, flags=re.I)
    return re.sub(r"^(L'|L’)", '', tag)

def update_word_bank(page, grid_end, terms):
    match = re.search(r'(?i)(word bank|banque de mots|banco de palabras|banca delle parole|банк слов|τράπεζα λέξεων|λεξιλόγιο|λέξεις-κλειδιά)', page[grid_end:])
    if not match:
        return page
    pos = grid_end + match.start()
    start = page.find("<div style=\"display: flex; flex-wrap: wrap; gap: 0.75rem; font-family: 'Commissioner', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;\">", pos)
    if start == -1:
        return page
    end = find_div_end(page, start)
    inner = ''.join(f'<span class="club-tag" style="background: white; border-color: var(--border);">{esc(bank_tag(t))}</span>\n' for t in terms)
    return page[:start] + "<div style=\"display: flex; flex-wrap: wrap; gap: 0.75rem; font-family: 'Commissioner', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;\">\n" + inner + page[end-len('</div>'):]

def lyric_cards(expressions, lang):
    heading = HEADINGS[lang]
    label = OPPOSITE_LABELS[lang]
    template = CARD if lang == 'en' else CARD_NO_DEF
    cards = ''.join(template.format(term=esc(e['term']), definition=esc(e['definition']), example=esc(e['example']), opposite=esc(e['opposite']), opposite_label=label) for e in expressions)
    return f'<h3 style="grid-column: 1 / -1; margin-top: 1rem; margin-bottom: 0.5rem; font-family:\'Fraunces\', \'Literata\', Georgia, serif; font-size:1.1rem; color:var(--indigo);">{heading}</h3>\n' + cards

def apply_to_grid(page, grid_start, expressions, lang):
    grid_end = find_div_end(page, grid_start)
    grid = page[grid_start:grid_end]
    heading = HEADINGS[lang]
    heading_pos = grid.find(heading)
    if heading_pos == -1:
        insert_at = grid_end - len('</div>')
        page = page[:insert_at] + lyric_cards(expressions, lang) + page[insert_at:]
    else:
        section_start = page.rfind('<h3', grid_start, grid_start + heading_pos)
        card_start = page.find('<div class="vocab-card">', grid_start + heading_pos)
        section_end = find_div_end(page, card_start)
        for _ in range(len(expressions) - 1):
            card_start = page.find('<div class="vocab-card">', section_end)
            if card_start == -1 or card_start >= grid_end:
                break
            section_end = find_div_end(page, card_start)
        page = page[:section_start] + lyric_cards(expressions, lang) + page[section_end:]
    grid_end = find_div_end(page, grid_start)
    page = update_word_bank(page, grid_end, terms_in(page[grid_start:grid_end]))
    return page, True

def check_challenge_hubs():
    failures = []
    pattern = os.path.join(ROOT, 'sessions', 'karaoke-club', 'challenges', '**', 'index.html')
    for index_path in sorted(glob.glob(pattern, recursive=True)):
        rel = os.path.relpath(index_path, ROOT)
        page = open(index_path, encoding='utf-8').read()
        if '<!-- karaoke-challenge-hub -->' not in page:
            failures.append(f'{rel}: challenge index is not a session hub')
        if 'vocab-grid-10' in page or 'vim-choice' in page:
            failures.append(f'{rel}: challenge index still combines multiple songs')
        directory = os.path.dirname(index_path)
        for song in sorted(glob.glob(os.path.join(directory, '*.html'))):
            name = os.path.basename(song)
            if name != 'index.html' and f'href="{name}"' not in page:
                failures.append(f'{rel}: missing link to {name}')
    return failures

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = json.load(open(DATA, encoding='utf-8'))
    failures = []
    for rel, expressions in data.items():
        lang = page_lang(rel)
        heading = HEADINGS[lang]
        if not args.check and lang != 'en':
            continue
        page_path = os.path.join(ROOT, rel)
        page = open(page_path, encoding='utf-8').read()
        grid_start = page.find('<div class="vocab-grid-10">')
        if grid_start == -1:
            failures.append(f'{rel}: no vocabulary grid')
            continue
        if args.check:
            grid_end = find_div_end(page, grid_start)
            grid = page[grid_start:grid_end]
            missing = [e['term'] for e in expressions if esc(e['term']) not in grid]
            terms = terms_in(grid)
            if heading not in grid or missing:
                failures.append(f'{rel}: missing {heading!r} or terms {missing}')
            elif len(terms) != 15 or len(set(terms)) != 15:
                failures.append(f'{rel}: expected 15 unique vocabulary cards, found {len(terms)} ({len(set(terms))} unique)')
            continue
        page, changed = apply_to_grid(page, grid_start, expressions, lang)
        if changed:
            open(page_path, 'w', encoding='utf-8').write(page)
    if args.check:
        failures.extend(check_challenge_hubs())
        if failures:
            print('\n'.join(failures))
            print(f'{len(failures)} karaoke lyric-expression checks failed')
            sys.exit(1)
        print(f'All {len(data)} karaoke lyric-expression pages are up to date')
    else:
        print(f'Applied lyric expressions to {len(data)} karaoke songs')

if __name__ == '__main__':
    main()
