#!/usr/bin/env python3
"""Build fully monolingual cinema-club session pages from data/cinema-localized.json."""
import html
import json
import re
import sys
from pathlib import Path

from cinema_localized_data import PROMPTS, UI
from rewrite_cinema_themes import APPEND_R1, APPEND_R2

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "cinema-localized.json"
OUT = ROOT / "sessions" / "cinema-club"


OG_LOCALES = {
    "en": "en_US", "fr": "fr_FR", "ru": "ru_RU",
    "es": "es_ES", "it": "it_IT", "de": "de_DE", "el": "el_GR",
}

VOCAB_HINT = {
    "fr": "Utilisez aussi le mot « {theme} » dans votre réponse.",
    "ru": "Используйте в ответе слово «{theme}».",
    "es": "Usa también la palabra «{theme}» en tu respuesta.",
}


def esc(value):
    return html.escape(str(value), quote=True)


def vocab_card(unit, ui):
    word = esc(unit["term"])
    if unit.get("antonym"):
        word += f" ≠ {esc(unit['antonym'])}"
    definition = f"({esc(unit['pos'])}) {esc(unit['definition'])}"
    if unit.get("antonym") and unit.get("antonym_definition"):
        definition += f" ≠ {esc(unit['antonym_definition'])}"
    is_script = unit.get("source") == "script"
    label = ui["script_label"] if is_script else ui["context_label"]
    quoted = f"“{esc(unit['example'])}”" if is_script else esc(unit["example"])
    example = f'<span class="vocab-source">{esc(label)}</span> {quoted}'
    return (
        '      <div class="vocab-card"><div class="vocab-word">' + word + '</div>\n'
        '<div class="vocab-def">' + definition + '</div>\n'
        '<div class="vocab-example">' + example + '</div>\n'
        '</div>'
    )


def prompt_item(main, personal):
    return (
        '          <div class="round-item"><div class="round-item-main">' + main + '</div>\n'
        '<div class="round-item-personal">' + personal + '</div>\n'
        '</div>'
    )


def render_part(part, film, ui, label, instruction, badge):
    ctx = dict(
        title=esc(film["title"]), grammar=esc(film.get("grammar_inline", film["grammar_focus"])),
        protagonist=esc(film["protagonist"]), conflict=esc(film["conflict"]),
        secondary=esc(film["secondary"]),
    )
    theme = esc(film["thematic_focus"].rstrip(" .;:"))
    prompts = PROMPTS[film["lang"]][part]
    rows = []
    for i, (main, personal) in enumerate(prompts):
        ctx["theme"] = esc(film["vocab"][i]["term"])
        ctx["slang"] = esc(film["vocab"][i]["term"])
        main_text = main.format(**ctx)
        if part == "part2" and "{theme}" not in main and "{slang}" not in main:
            main_text += " " + VOCAB_HINT[film["lang"]].format(theme=ctx["theme"])
        if part == "part1" and i == len(prompts) - 1:
            main_text += " " + APPEND_R1[film["lang"]].format(theme=theme)
        elif part == "part2" and i == 0:
            main_text += " " + APPEND_R2[film["lang"]].format(theme=theme)
        rows.append(prompt_item(main_text, personal.format(**ctx)))
    rid = "r1" if part == "part1" else "r2"
    block = "round-1" if part == "part1" else "round-2"
    bg = "#E1F5EE" if part == "part1" else "#EAF3DE"
    return f'''      <div class="round-block {block} open" id="s-{rid}">
        <h3 class="round-header" style="background:{bg};" onclick="COSY.toggleRound('s-{rid}')">
          <span>{label}</span><span class="round-toggle">▲</span>
        </h3>
        <div class="round-body" style="display:block;">
<div class="round-type-badge">{badge}</div>
          <div class="vim-instruction">{instruction}</div>
{chr(10).join(rows)}

        </div>
      </div>'''


SKIP_LABELS = {
    "fr": "Aller au contenu",
    "it": "Vai al contenuto",
    "es": "Ir al contenido",
    "ru": "Перейти к содержанию",
    "el": "Μετάβαση στο περιεχόμενο",
}


def render_page(film):
    ui = UI[film["lang"]]
    lang, title, level = film["lang"], esc(film["title"]), esc(film["level"])
    skip_label = SKIP_LABELS.get(lang, "Skip to content")
    variety = esc(film["variety"])
    slate, final = film["slate"], film["final"]
    vocab = '    <div class="vocab-grid-10">\n' + "\n".join(vocab_card(u, ui) for u in film["vocab"]) + '\n    </div>'
    part1 = render_part("part1", film, ui, ui["part1_title"], f"{ui['part1_instr']}.", ui["screenplay"])
    part2 = render_part("part2", film, ui, ui["part2_title"], f"{ui['part2_instr']}.", ui["artistic"])
    corrections = "\n".join(
        f'          <div class="mistake-item"><span class="mistake-wrong">{esc(c["wrong"])}</span><span class="mistake-arrow">→</span><span class="mistake-right">{esc(c["right"])}</span><span class="mistake-note-text">{esc(c["note"])}</span></div>'
        for c in film["corrections"]
    )
    warm_q1 = ui["warm_q1"].format(title=title, setting=esc(final["setting"]), protagonist=esc(film["protagonist"]))
    warm_q2 = ui["warm_q2"].format(title=title, setting=esc(final["setting"]), protagonist=esc(film["protagonist"]))
    final_setting = ui["final_setting_text"].format(setting=esc(final["setting"]))
    final_ending = ui["final_ending_text"].format(ending=esc(final["ending"]))
    final_protagonist = ui["final_protagonist_text"].format(protagonist=esc(final["protagonist"]))

    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<link rel="stylesheet" href="../../shared/css/tokens.css?v=20261212-18">
<link rel="stylesheet" href="../../shared/css/sessions.css?v=20261211-9">
<link rel="stylesheet" href="../../shared/css/clubs/cinema-club.css">
<link rel="stylesheet" href="../../shared/vendor/cosylanguages/css/ecosystem-strip.css?v=20261207-1">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} ({level}): COSYlanguages</title>
<link rel="canonical" href="https://cosylanguages.github.io/COSYevents/sessions/cinema-club/{film['id']}.html"/>
<meta name="description" content="{title} — {variety} • {level}. {ui['club']}. {ui['meta_description']}"/>
<meta property="og:type" content="article">
<meta property="og:site_name" content="COSYevents">
<meta property="og:title" content="{title} ({level}): COSYlanguages">
<meta property="og:description" content="{title} — {variety} • {level}. {ui['club']}. {ui['meta_description']}">
<meta property="og:url" content="https://cosylanguages.github.io/COSYevents/sessions/cinema-club/{film['id']}.html"/>
<meta property="og:image" content="https://cosylanguages.github.io/COSYevents/shared/assets/og-image.png">
<meta property="og:locale" content="{OG_LOCALES.get(lang, 'en_US')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../shared/assets/favicon-32.png">
<link rel="apple-touch-icon" href="../../shared/assets/apple-touch-icon.png">
<!-- cinema-themes:v1 -->
</head>
<body class="theme-cinema" data-product="social">
<div data-ecosystem-strip data-self="events"></div>
<a class="skip-link" href="#main">{skip_label}</a>
<div id="cosy-nav"></div>
<header class="session-hero" style="background: linear-gradient(135deg, #087A80, #0B4749);">
  <div class="club-tag">{ui['club']}</div>
  <h1>{title}</h1>
  <p class="session-date">{variety} • {level}</p>
</header>
<main class="content-container" id="main" tabindex="-1">
  <nav class="cosy-breadcrumbs" aria-label="Breadcrumb">
    <a href="../../index.html">{ui['home']}</a> <span class="sep">/</span>
    <a href="../../">{ui['events']}</a> <span class="sep">/</span>
    <a href="../../cinema-club.html">{ui['club']}</a> <span class="sep">/</span>
    <span class="current">{title}</span>
  </nav>
  <a href="../../cinema-club.html" class="back-link">{ui['back']}</a>
  <div class="session-meta-grid">
    <div class="meta-item"><p class="meta-label">{ui['duration']}</p><p>{esc(film['duration'])}</p></div>
    <div class="meta-item"><p class="meta-label">{ui['variety']}</p><p>{variety}</p></div>
    <div class="meta-item"><p class="meta-label">{ui['level']}</p><p>{level}</p></div>
    <div class="meta-item"><p class="meta-label">{ui['thematic']}</p><p>{esc(film['thematic_focus'])}</p></div>
    <div class="meta-item"><p class="meta-label">{ui['grammar']}</p><p>{esc(film['grammar_focus'])}</p></div>
  </div>
  <div style="margin-bottom: 2rem; line-height: 1.6; color: var(--ink-soft); font-size: 0.95rem;">
    <p>{film['intro']}</p>
  </div>

  <div class="cinema-slate-box">
    <div class="clapper-strip" style="margin: -1.5rem -1.5rem 1.5rem -1.5rem;"></div>
    <p class="box-title">{ui['slate_title']}: {title}</p>
    <p style="color: rgba(250, 247, 242, 0.8); margin-bottom: 1.5rem;">{ui['slate_intro']}</p>
    <div class="cinema-slate-grid">
      <div class="cinema-slate-item"><strong>{ui['protagonist']}</strong><span>{esc(slate['protagonist'])}</span></div>
      <div class="cinema-slate-item"><strong>{ui['setting']}</strong><span>{esc(slate['setting'])}</span></div>
      <div class="cinema-slate-item"><strong>{ui['conflict']}</strong><span>{esc(slate['conflict'])}</span></div>
      <div class="cinema-slate-item"><strong>{ui['grammar_focus']}</strong><span>{esc(slate['grammar'])}</span></div>
    </div>
    <div class="theme-video-link" style="margin-top: 1.5rem; border-top: 1px dashed rgba(250, 247, 242, 0.25); padding-top: 1rem;">
      <a href="{esc(slate['trailer'])}" target="_blank" class="btn-trailer" rel="noopener"><span>▷</span> {ui['trailer']}</a>
      <p class="video-disclaimer" style="margin-top: 0.5rem; font-size: 0.75rem; color: rgba(250, 247, 242, 0.5); font-style: italic;">{ui['disclaimer']}</p>
    </div>
  </div>

  <section id="vocabulary">
    <h2 class="section-title">{ui['vocab_title']}</h2>
    <h3 class="vocab-subtitle" style="margin-top: 2rem; margin-bottom: 1rem; font-family: 'Fraunces', 'Literata', Georgia, serif; color: #3D2B1F;">{ui['vocab_subtitle']}</h3>
{vocab}
  </section>

  <section id="structure">
    <h2 class="section-title">{ui['structure_title']}</h2>
    <div class="rounds-container">

      <div class="round-block warm-up open" id="s-warm">
        <h3 class="round-header" style="background:#EFFCFB;" onclick="COSY.toggleRound('s-warm')">
          <span>{ui['warm_title']}</span><span class="round-toggle">▲</span>
        </h3>
        <div class="round-body" style="display:block;">
          <div class="vim-instruction">{ui['warm_instr']}</div>
          <ul class="round-questions">
            <li>{warm_q1}</li>
            <li>{warm_q2}</li>
          </ul>
        </div>
      </div>

{part1}

      <div class="round-block lst open" id="s-lst">
        <h3 class="round-header" style="background:#EEEDFE;" onclick="COSY.toggleRound('s-lst')">
          <span>{ui['scene_title']}</span><span class="round-toggle">▲</span>
        </h3>
        <div class="round-body" style="display:block;">
          <p class="round-note">{ui['scene_note']} <em>{title}</em>.</p>
          <div class="lst-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:15px;">
            <div class="lst-item" style="text-align:center;"><span style="font-size:2.5rem;">▷</span><div style="font-weight:600;">{ui['scene_item1']}</div></div>
            <div class="lst-item" style="text-align:center;"><span style="font-size:2.5rem;">◑</span><div style="font-weight:600;">{ui['scene_item2']}</div></div>
          </div>
        </div>
      </div>

{part2}

      <div class="round-block director open" id="s-director">
        <h3 class="round-header" style="background:#FFF9E6;" onclick="COSY.toggleRound('s-director')">
          <span>{ui['final_title']}</span><span class="round-toggle">▲</span>
        </h3>
        <div class="round-body" style="display:block; background: #FFFDF5; border: 1px solid #FFE0B2; border-radius: 12px; padding: 1.5rem; margin-top: 1rem;">
          <p style="font-weight: 600; margin-top: 0; color: #E65100; font-size: 1.1rem; font-family: 'Fraunces', 'Literata', Georgia, serif;">{ui['final_intro']}</p>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; margin-top: 1rem;">
            <div style="background: white; border: 1px solid #FFE0B2; padding: 1rem; border-radius: 8px; box-shadow: var(--shadow-sm);"><strong style="color: #A5650F; display: block; margin-bottom: 0.5rem; font-size: 0.95rem;">{ui['final_setting']}</strong>{final_setting}</div>
            <div style="background: white; border: 1px solid #FFE0B2; padding: 1rem; border-radius: 8px; box-shadow: var(--shadow-sm);"><strong style="color: #A5650F; display: block; margin-bottom: 0.5rem; font-size: 0.95rem;">{ui['final_ending']}</strong>{final_ending}</div>
            <div style="background: white; border: 1px solid #FFE0B2; padding: 1rem; border-radius: 8px; box-shadow: var(--shadow-sm);"><strong style="color: #A5650F; display: block; margin-bottom: 0.5rem; font-size: 0.95rem;">{ui['final_soundtrack']}</strong>{ui['final_sound_text']}</div>
            <div style="background: white; border: 1px solid #FFE0B2; padding: 1rem; border-radius: 8px; box-shadow: var(--shadow-sm);"><strong style="color: #A5650F; display: block; margin-bottom: 0.5rem; font-size: 0.95rem;">{ui['final_protagonist']}</strong>{final_protagonist}</div>
          </div>
          <p style="margin-bottom: 0; font-style: italic; color: var(--ink-soft); font-size: 0.92rem; line-height: 1.5;"><strong>{ui['final_assignment']}</strong>.</p>
        </div>
      </div>

      <div class="mistake-block open" id="s-mistakes">
        <div class="mistake-header" onclick="COSY.toggleBlock('s-mistakes')">
          <span>{ui['teacher_title']}</span><span class="round-toggle">▲</span>
        </div>
        <div class="mistake-body" style="display:block;">
{corrections}
        </div>
      </div>

    </div>
  </section>
</main>
<footer>
<div class="footer-inner">
<div class="footer-brand">
<div class="fb-logo"><img width="96" height="96" alt="COSYlanguages logo" src="../../shared/images/logo-96.png"/><span class="fb-name">COSYlanguages</span></div>
<p>{ui['footer_blurb']}</p>
</div>
<div class="footer-links-col">
<h3>{ui['courses']}</h3>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/general.html">{ui['general']}</a>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/spoken.html">{ui['spoken']}</a>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/exam-preparation.html">{ui['exam']}</a>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/travelling.html">{ui['travel']}</a>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/professional.html">{ui['professional']}</a>
<a href="https://cosylanguages.github.io/COSYlanguages/courses/relocation.html">{ui['relocation']}</a>
</div>
<div class="footer-links-col">
<h3>{ui['explore']}</h3>
<a href="https://cosylanguages.github.io/COSYlanguages/">{ui['languages']}</a>
<a href="../../practice/index.html">{ui['practice']}</a>
<a href="../../index.html">{ui['events_link']}</a>
<a href="../../games/index.html">{ui['games']}</a>
</div>
<div class="footer-links-col">
<h3>{ui['project']}</h3>
<a href="../../privacy.html">{ui['privacy']}</a>
</div>
<div class="footer-links-col">
<h3>{ui['contact']}</h3>
<a href="https://wa.me/330766784195">WhatsApp 📱</a>
<a href="https://t.me/cosylanguagesproject">Telegram ✈︎</a>
<a href="mailto:cosylanguages@gmail.com">cosylanguages@gmail.com ✉︎</a>
</div>
</div>
<div class="footer-bottom">{ui['rights']}</div>
</footer>
<script src="../../shared/vendor/cosylanguages/js/ecosystem-strip.js?v=20261212-1" defer></script>
<script src="../../shared/js/cosyevents-session.js?v=20261212-4"></script>
</body>
</html>
'''


def normalize(text):
    text = re.sub(r'\s*data-cms-id="[^"]*"', '', text)
    text = re.sub(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\u2197\u21AF\u21BA\u21BB\u2295\u2302\u2315\u232C\u25A3\u25A4\u25A5\u25A6\u25B0\u25B3\u25B5\u25B7\u25C8\u25C9\u25CE\u25CF\u25D1\u25E1\u266A\uFE0E\uFE0F]+[ \t]?', '', text)
    text = re.sub(r'>[ \t]+', '>', text)
    text = re.sub(r'[ \t]+<', '<', text)
    return re.sub(r'\?v=[^"]+', '', text)


def strip_emoji(text):
    return re.sub(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\u2197\u21AF\u21BA\u21BB\u2295\u2302\u2315\u232C\u25A3\u25A4\u25A5\u25A6\u25B0\u25B3\u25B5\u25B7\u25C8\u25C9\u25CE\u25CF\u25D1\u25E1\u266A\uFE0E\uFE0F]+', '', text)


def main():
    check = "--check" in sys.argv
    films = json.loads(DATA.read_text(encoding="utf-8"))
    changed = 0
    for film_id, film in films.items():
        film["id"] = film_id
        page = strip_emoji(render_page(film))
        path = OUT / f"{film_id}.html"
        before = path.read_text(encoding="utf-8") if path.exists() else ""
        if normalize(before) != normalize(page):
            changed += 1
            if check:
                print(f"Out of date: {path.relative_to(ROOT)}", file=sys.stderr)
            else:
                path.write_text(page, encoding="utf-8")
    print(f"{'Checked' if check else 'Built'} {len(films)} localized cinema page(s): {changed} changed.")
    if check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
