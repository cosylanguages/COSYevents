#!/usr/bin/env python3
"""Give every page a skip link, and every <main> a target for it.

The skip link is the first focusable thing on the page, so a keyboard or screen
reader user can jump past the nav instead of tabbing through it on every page.
It points at the page's own <main>; a <main> that already carries an id keeps it
and the link points there instead.

The label follows the document language, not the folder, because the localized
cinema decks live in sessions/cinema-club/ and declare lang="fr" or lang="ru".

Redirect stubs are left alone: they hold no content to skip to.

    python3 scripts/add_skip_links.py            # rewrite pages
    python3 scripts/add_skip_links.py --check    # exit 1 if a page is missing it
"""

import glob
import io
import re
import sys

LABELS = {
    'fr': 'Aller au contenu',
    'it': 'Vai al contenuto',
    'es': 'Ir al contenido',
    'ru': 'Перейти к содержанию',
    'el': 'Μετάβαση στο περιεχόμενο',
}
DEFAULT_LABEL = 'Skip to content'

BODY_RE = re.compile(r'<body\b[^>]*>', re.I)
MAIN_RE = re.compile(r'<main\b[^>]*>', re.I)
HTML_LANG_RE = re.compile(r'<html\b[^>]*\blang="([a-zA-Z-]+)"', re.I)
ID_RE = re.compile(r'\bid="([^"]*)"')
REFRESH_RE = re.compile(r'http-equiv=["\']?refresh', re.I)
SKIP_RE = re.compile(r'<a\b[^>]*class="[^"]*\bskip-link\b[^"]*"[^>]*>[^<]*</a>')


def label_for(path, html):
    lang = HTML_LANG_RE.search(html)
    code = lang.group(1)[:2].lower() if lang else ''
    if code in LABELS:
        return LABELS[code]
    return LABELS.get(path.split('/')[0], DEFAULT_LABEL)


def patch(html, label):
    """Return (new_html, changed) for one page."""
    if REFRESH_RE.search(html):
        return html, False
    main = MAIN_RE.search(html)
    body = BODY_RE.search(html)
    if not main or not body:
        return html, False

    changed = False
    out = html

    tag = main.group(0)
    found_id = ID_RE.search(tag)
    target = found_id.group(1) if found_id else 'main'
    extra = ''
    if not found_id:
        extra += ' id="main"'
    if 'tabindex' not in tag:
        extra += ' tabindex="-1"'
    if extra:
        out = out[:main.start()] + tag[:-1] + extra + '>' + out[main.end():]
        changed = True

    wanted = f'<a class="skip-link" href="#{target}">{label}</a>'
    existing = SKIP_RE.search(out)
    if existing:
        if existing.group(0) != wanted:
            out = out[:existing.start()] + wanted + out[existing.end():]
            changed = True
    else:
        body = BODY_RE.search(out)
        out = out[:body.end()] + '\n' + wanted + out[body.end():]
        changed = True
    return out, changed


def main():
    check = '--check' in sys.argv
    files = sorted(
        f for f in glob.glob('**/*.html', recursive=True)
        if not f.startswith(('node_modules', 'reports', 'shared/vendor'))
    )
    changed = []
    for f in files:
        html = io.open(f, encoding='utf-8').read()
        new, did = patch(html, label_for(f, html))
        if did:
            changed.append(f)
            if not check:
                io.open(f, 'w', encoding='utf-8').write(new)
    if check:
        if changed:
            print(f'{len(changed)} page(s) need updating, e.g. {changed[:5]}')
            return 1
        print('Every page with a <main> carries a skip link in its own language.')
        return 0
    print(f'Added or fixed the skip link on {len(changed)} page(s).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
