#!/usr/bin/env python3
"""Render the Russian wonder decks from translation data.

The decks in ru/sessions/i-couldnt-help-but-wonder/ were copied from the English
originals and only their chrome was translated, so the body stayed English. The
Russian text lives in data/i18n/wonder-ru/ instead of in the markup:

    common.json          labels that repeat across the whole club
    decks/<slug>.json    the strings that belong to one session

Each file may hold three kinds of entry:

    "text":  {"Session Vocabulary": "Словарь сессии"}
             matched against an element's text when the element has no children
    "html":  {"Why has a <strong>sedentary</strong> ...": "Почему ..."}
             matched against the element's inner markup, for sentences whose
             target word is wrapped in <strong>
    "rules": [["^Round 1 : (.*)$", "Раунд 1 : \\1"], ...]
             applied to the text of leaf elements, for labels that carry a
             number or a level that changes between sessions

Nothing is replaced unless the whole element matches, so a partial match can
never leave half a sentence in English.

    python3 scripts/apply_wonder_ru.py            # rewrite pages
    python3 scripts/apply_wonder_ru.py --check    # exit 1 if a page is stale
"""

import glob
import html as htmlmod
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = 'ru/sessions/i-couldnt-help-but-wonder/*.html'
DATA = ROOT / 'data' / 'i18n' / 'wonder-ru'

VOID = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'area', 'wbr'}
TAG_RE = re.compile(r'<(/?)([a-zA-Z0-9]+)([^>]*)>')
ENG_RE = re.compile(r"[A-Za-z][A-Za-z'’-]*")
CYR_RE = re.compile(r'[А-Яа-яЁё]')


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def key_of(s):
    """Match keys are authored with plain characters, so compare unescaped."""
    return htmlmod.unescape(norm(s))


def escape(s):
    return re.sub(r'&(?![a-zA-Z]+;|#\d+;)', '&amp;', s)


def load_data(slug):
    data = {'text': {}, 'html': {}, 'rules': [], 'attrs': {}, 'js': {}}
    for path in (DATA / 'common.json', DATA / 'decks' / f'{slug}.json'):
        if not path.exists():
            continue
        blob = json.loads(io.open(path, encoding='utf-8').read())
        for key in data:
            if key == 'rules':
                data['rules'].extend(blob.get('rules', []))
            elif key == 'js':
                data['js'].update(blob.get('js', {}))
            elif key == 'attrs':
                for attr, mapping in blob.get('attrs', {}).items():
                    data['attrs'].setdefault(attr, {}).update(mapping)
            else:
                data[key].update(blob.get(key, {}))
    return data


def leaf_elements(body):
    """(start, end, inner_html) for every element, in document order.

    Markup in this repository omits closing tags for some elements (list items,
    paragraphs), so a closing tag is matched against the nearest open element of
    that name and anything opened inside it is closed with it. Requiring the top
    of the stack to match silently skipped whole subtrees.
    """
    stack, out = [], []
    for m in TAG_RE.finditer(body):
        closing, name = m.group(1), m.group(2).lower()
        if name in VOID:
            continue
        if not closing:
            stack.append((name, m.end()))
            continue
        for i in range(len(stack) - 1, -1, -1):
            if stack[i][0] == name:
                start = stack[i][1]
                out.append((start, m.start(), body[start:m.start()]))
                del stack[i:]
                break
    return out


def is_leaf_text(inner):
    return '<' not in inner


def translate(inner, data):
    text = key_of(inner)
    if text in data['html']:
        return escape(data['html'][text])
    if text in data['text']:
        return escape(data['text'][text])
    # Rules chain, so a label that needs two steps ("Round 1 : Column
    # Analysis (10 Questions)" -> count, then header) settles in one pass.
    new = text
    for pattern, repl in data['rules']:
        new = re.sub(pattern, repl, new)
    if new != text:
        return escape(new)
    return None


def process(path):
    html = io.open(path, encoding='utf-8').read()
    slug = Path(path).stem
    data = load_data(slug)
    m_start = html.find('<main')
    m_end = html.rfind('</main>') + 7
    if m_start < 0 or m_end < 7:
        return html, 0, 0
    body = html[m_start:m_end]
    # Parents come first, so a sentence whose target word is wrapped in
    # <strong> is replaced as a whole and the elements inside it are skipped.
    # Splicing overlapping ranges would interleave the two replacements.
    pieces, cursor, replaced = [], 0, 0
    for start, end, inner in sorted(leaf_elements(body), key=lambda e: (e[0], -e[1])):
        if start < cursor:
            continue
        new = translate(inner, data)
        if new is None or norm(new) == norm(inner):
            continue
        pieces.append(body[cursor:start])
        pieces.append(new)
        cursor = end
        replaced += 1
    pieces.append(body[cursor:])
    out = html[:m_start] + ''.join(pieces) + html[m_end:]

    # The gap-fill drills store the expected chip text in data-answer, so the
    # attribute has to follow the chips when the drill is translated.
    for attr, mapping in data['attrs'].items():
        for old, new in mapping.items():
            out = out.replace(f'{attr}="{old}"', f'{attr}="{new}"')

    # A few blocks live inside <script> as string literals (the diary carousel,
    # the honesty commentary), so they cannot be reached element by element.
    for old, new in data['js'].items():
        out = out.replace(old, new)

    remaining = sum(
        1 for _, _, inner in leaf_elements(out[out.find('<main'):out.rfind('</main>')])
        if ENG_RE.search(norm(inner)) and not CYR_RE.search(norm(inner))
    )
    return out, replaced, remaining


def main():
    check = '--check' in sys.argv
    stale, report = [], []
    for path in sorted(glob.glob(str(ROOT / PAGES))):
        rel = str(Path(path).relative_to(ROOT))
        new, replaced, remaining = process(path)
        old = io.open(path, encoding='utf-8').read()
        if new != old:
            stale.append(rel)
            if not check:
                io.open(path, 'w', encoding='utf-8').write(new)
        report.append((remaining, rel))
    if check:
        if stale:
            print(f'{len(stale)} page(s) out of date, e.g. {stale[:5]}')
            return 1
        print('All Russian wonder decks are current.')
        return 0
    print(f'Rewrote {len(stale)} page(s).')
    for remaining, rel in sorted(report, reverse=True)[:6]:
        print(f'  {remaining:4d} English strings left  {rel}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
