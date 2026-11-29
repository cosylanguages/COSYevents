#!/usr/bin/env python3
"""Render lyric-expression cards from data/karaoke-lyric-expressions.json."""
import argparse, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data', 'karaoke-lyric-expressions.json')
HEADING = "🎵 Lyric expressions"

CARD = '''<div class="vocab-card"><div class="vocab-word" style="font-size: 1.1rem; font-weight: bold; color: var(--indigo); margin-bottom: 0.25rem;">{term}</div>
<div class="vocab-def">{definition}</div>
<div class="vocab-example">{example}</div>
<div class="vocab-opposite" style="margin-top: 6px; font-size: 0.8rem; color: var(--muted); border-top: 1px dashed var(--border); padding-top: 4px;"><strong>Opposite:</strong> <span class="vocab-opp-word" style="font-weight: 600;">{opposite}</span></div>
</div>
'''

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
    start = page.find("<div style=\"display: flex; flex-wrap: wrap; gap: 0.75rem; font-family: 'Nunito', sans-serif;\">", pos)
    if start == -1:
        return page
    end = find_div_end(page, start)
    inner = ''.join(f'<span class="club-tag" style="background: white; border-color: var(--border);">{esc(bank_tag(t))}</span>\n' for t in terms)
    return page[:start] + "<div style=\"display: flex; flex-wrap: wrap; gap: 0.75rem; font-family: 'Nunito', sans-serif;\">\n" + inner + page[end-len('</div>'):]

def lyric_cards(expressions):
    cards = ''.join(CARD.format(term=esc(e['term']), definition=esc(e['definition']), example=esc(e['example']), opposite=esc(e['opposite'])) for e in expressions)
    return f'<h3 style="grid-column: 1 / -1; margin-top: 1rem; margin-bottom: 0.5rem; font-family:\'Playfair Display\', serif; font-size:1.1rem; color:var(--indigo);">{HEADING}</h3>\n' + cards

def apply_to_grid(page, grid_start, expressions):
    grid_end = find_div_end(page, grid_start)
    grid = page[grid_start:grid_end]
    heading_pos = grid.find(HEADING)
    if heading_pos == -1:
        insert_at = grid_end - len('</div>')
        page = page[:insert_at] + lyric_cards(expressions) + page[insert_at:]
    else:
        section_start = page.rfind('<h3', grid_start, grid_start + heading_pos)
        card_start = page.find('<div class="vocab-card">', grid_start + heading_pos)
        section_end = find_div_end(page, card_start)
        for _ in range(len(expressions) - 1):
            card_start = page.find('<div class="vocab-card">', section_end)
            if card_start == -1 or card_start >= grid_end:
                break
            section_end = find_div_end(page, card_start)
        page = page[:section_start] + lyric_cards(expressions) + page[section_end:]
    grid_end = find_div_end(page, grid_start)
    page = update_word_bank(page, grid_end, terms_in(page[grid_start:grid_end]))
    return page, True

def challenge_index(page_path):
    if '/challenges/' not in page_path:
        return None, None
    parent = os.path.dirname(page_path)
    index = os.path.join(parent, 'index.html')
    slug = os.path.splitext(os.path.basename(page_path))[0]
    return (index, f'id="vocabulary-{slug}"') if os.path.exists(index) else (None, None)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = json.load(open(DATA, encoding='utf-8'))
    failures = []
    for rel, expressions in data.items():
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
            if HEADING not in grid or missing:
                failures.append(f'{rel}: missing {HEADING!r} or terms {missing}')
            elif len(terms) != 15 or len(set(terms)) != 15:
                failures.append(f'{rel}: expected 15 unique vocabulary cards, found {len(terms)} ({len(set(terms))} unique)')
            index_path, marker = challenge_index(page_path)
            if index_path:
                index = open(index_path, encoding='utf-8').read()
                pos = index.find(marker)
                start = index.find('<div class="vocab-grid-10">', pos) if pos != -1 else -1
                if start == -1:
                    failures.append(f'{rel}: no challenge grid')
                else:
                    end = find_div_end(index, start)
                    section = index[start:end]
                    missing = [e['term'] for e in expressions if esc(e['term']) not in section]
                    terms = terms_in(section)
                    if HEADING not in section or missing:
                        failures.append(f'{rel}: challenge index missing {missing}')
                    elif len(terms) != 15 or len(set(terms)) != 15:
                        failures.append(f'{rel}: challenge index expected 15 unique vocabulary cards, found {len(terms)} ({len(set(terms))} unique)')
            continue
        page, changed = apply_to_grid(page, grid_start, expressions)
        if changed:
            open(page_path, 'w', encoding='utf-8').write(page)
        index_path, marker = challenge_index(page_path)
        if index_path:
            index = open(index_path, encoding='utf-8').read()
            pos = index.find(marker)
            start = index.find('<div class="vocab-grid-10">', pos) if pos != -1 else -1
            if start != -1:
                index, changed = apply_to_grid(index, start, expressions)
                if changed:
                    open(index_path, 'w', encoding='utf-8').write(index)
    if args.check:
        if failures:
            print('\n'.join(failures))
            print(f'{len(failures)} karaoke lyric-expression checks failed')
            sys.exit(1)
        print(f'All {len(data)} karaoke lyric-expression pages are up to date')
    else:
        print(f'Applied lyric expressions to {len(data)} karaoke songs')

if __name__ == '__main__':
    main()
