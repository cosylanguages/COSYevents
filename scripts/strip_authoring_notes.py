#!/usr/bin/env python3
"""Remove authoring instructions that leaked into learner-facing pages.

Session pages carry `<div class="vim-instruction">` blocks. Most of them tell the
learner what to do in the round ("Analyze your initial reactions...") and belong
on the page. Some are notes to whoever writes or generates the content - "10
items required. Use .round-item-main and .round-item-personal." - and a learner
should never see them. This script removes the second kind and leaves the first
alone.

    python3 scripts/strip_authoring_notes.py           # rewrite pages
    python3 scripts/strip_authoring_notes.py --check   # fail if any are left
"""

import glob
import io
import re
import sys

BLOCK = re.compile(r'[ \t]*<div class="vim-instruction"[^>]*>(.*?)</div>\n?', re.S)

AUTHORING = re.compile(
    r'items? required'
    r'|Calibrate vocabulary'
    r'|classes to accentuate'
    r'|\.round-item-'
    r'|parenthetical'
    r'|No counts in headers'
    r'|Keep questions organic'
    r'|Organic speculative'
    r'|Each entry must have'
    r'|strike-through'
    r'|Vocabulary Guidelines'
    r'|Developer Vocabulary'
    r'|Direct Extraction',
    re.I,
)


def squash(text):
    return re.sub(r'\s+', ' ', text).strip()


def pages():
    return sorted(glob.glob('**/*.html', recursive=True))


def strip(html):
    removed = []

    def take(match):
        if AUTHORING.search(squash(match.group(1))):
            removed.append(squash(match.group(1))[:90])
            return ''
        return match.group(0)

    return BLOCK.sub(take, html), removed


def main():
    check = '--check' in sys.argv
    total = 0
    files = 0
    for path in pages():
        html = io.open(path, encoding='utf-8').read()
        if 'vim-instruction' not in html:
            continue
        new, removed = strip(html)
        if not removed:
            continue
        total += len(removed)
        files += 1
        if check:
            print(f'{path}: {len(removed)} authoring note(s) left, e.g. "{removed[0]}"')
        else:
            io.open(path, 'w', encoding='utf-8').write(new)
    if check:
        if total:
            print(f'{total} authoring note(s) in {files} page(s) are visible to learners.')
            return 1
        print('No authoring notes are visible to learners.')
        return 0
    print(f'Removed {total} authoring note(s) from {files} page(s).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
