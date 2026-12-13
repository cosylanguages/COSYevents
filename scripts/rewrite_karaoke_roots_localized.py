#!/usr/bin/env python3
"""Rebuild localized karaoke root pages around each song's theme and lyrics."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

from rewrite_karaoke_challenges_localized import (
    P1,
    PERSONAL_LABEL,
    R1,
    ROUND2_HEADING,
    WARM,
    build_round1,
    existing_items,
)

ROOT = Path(__file__).resolve().parent.parent
KARAOKE = ROOT / "sessions" / "karaoke-club"
MARKER = "<!-- karaoke-root-themes-localized:v1 -->"

R2 = {
    "fr": [
        "Le vers « {lyric0} » utilise « {expr0} ». Que suggère cette image sur le regard du narrateur sur « {term1} » ?",
        "L'expression « {expr1} » apparaît dans « {lyric1} ». Comment la phrase changerait-elle si vous la remplaciez par « {term2} » ?",
        "La chanson oppose « {term4} » à « {expr2} ». Que révèle cette tension sur le choix du narrateur ?",
        "« {term5} » est-il une force ou une faiblesse dans « {song} » ? Défendez votre avis avec un vers.",
        "Quelle image vous vient avec « {expr3} » ? Cette image se traduirait-elle dans votre langue ?",
        "Quel vers rend « {term6} » visible ? Lisez-le à voix haute et expliquez le ton.",
        "Le titre « {song} » et « {term7} » sont liés. Que promet le titre, et la chanson tient-elle cette promesse ?",
        "Si vous retiriez « {expr4} » du refrain, que perdrait la chanson ?",
        "La chanson construit son argument émotionnel autour de « {term8} ». Comment ce mot façonne-t-il les choix du narrateur ?",
        "Choisissez deux mots d'aujourd'hui et expliquez comment ils créent l'atmosphère de « {song} ». Utilisez un vers pour chacun.",
    ],
    "ru": [
        "В строке «{lyric0}» используется «{expr0}». Что этот образ говорит об отношении рассказчика к «{term1}»?",
        "Выражение «{expr1}» встречается в строке «{lyric1}». Как изменилась бы строка, если заменить его на «{term2}»?",
        "Песня противопоставляет «{term4}» и «{expr2}». Что это напряжение говорит о выборе рассказчика?",
        "«{term5}» — сила или слабость в песне «{song}»? Докажите одним стихом.",
        "Какую картину вызывает у вас «{expr3}»? Передаётся ли этот образ в вашем языке?",
        "Какая строка делает «{term6}» видимым? Прочитайте её вслух и объясните тон.",
        "Название «{song}» и «{term7}» связаны. Что обещает название и выполняет ли песня это обещание?",
        "Если убрать «{expr4}» из припева, что потеряет песня?",
        "Песня строит эмоциональный аргумент вокруг «{term8}». Как это слово формирует выбор рассказчика?",
        "Выберите два слова из сегодняшнего списка и объясните, как они создают атмосферу песни «{song}». Используйте по одной строке для каждого.",
    ],
    "es": [
        "El verso «{lyric0}» usa «{expr0}». ¿Qué sugiere esa imagen sobre la visión del narrador de «{term1}»?",
        "La expresión «{expr1}» aparece en «{lyric1}». ¿Cómo cambiaría la frase si la sustituyeras por «{term2}»?",
        "La canción opone «{term4}» a «{expr2}». ¿Qué revela esa tensión sobre la elección del narrador?",
        "¿«{term5}» es una fuerza o una debilidad en «{song}»? Defiende tu opinión con un verso.",
        "¿Qué imagen te sugiere «{expr3}»? ¿Se traduciría esa imagen a tu idioma?",
        "¿Qué verso hace visible «{term6}»? Léelo en voz alta y explica el tono.",
        "El título «{song}» y «{term7}» están conectados. ¿Qué promete el título y cumple la canción esa promesa?",
        "Si quitaras «{expr4}» del estribillo, ¿qué perdería la canción?",
        "La canción construye su argumento emocional alrededor de «{term8}». ¿Cómo moldea esa palabra las decisiones del narrador?",
        "Elige dos palabras de hoy y explica cómo crean la atmósfera de «{song}». Usa un verso para cada una.",
    ],
    "it": [
        "Il verso «{lyric0}» usa «{expr0}». Cosa suggerisce quell'immagine sulla visione del narratore di «{term1}»?",
        "L'espressione «{expr1}» appare in «{lyric1}». Come cambierebbe la frase se la sostituissi con «{term2}»?",
        "La canzone oppone «{term4}» a «{expr2}». Cosa rivela quella tensione sulla scelta del narratore?",
        "«{term5}» è una forza o una debolezza in «{song}»? Difendi la tua opinione con un verso.",
        "Che immagine ti suggerisce «{expr3}»? Quell'immagine si tradurrebbe nella tua lingua?",
        "Quale verso rende visibile «{term6}»? Leggilo ad alta voce e spiega il tono.",
        "Il titolo «{song}» e «{term7}» sono collegati. Cosa promette il titolo e la canzone mantiene quella promessa?",
        "Se togliessi «{expr4}» dal ritornello, cosa perderebbe la canzone?",
        "La canzone costruisce il suo argomento emotivo intorno a «{term8}». Come quella parola plasma le scelte del narratore?",
        "Scegli due parole di oggi e spiega come creano l'atmosfera di «{song}». Usa un verso per ciascuna.",
    ],
    "el": [
        "Ο στίχος «{lyric0}» χρησιμοποιεί το «{expr0}». Τι υποδηλώνει αυτή η εικόνα για την οπτική του αφηγητή για το «{term1}»;",
        "Η έκφραση «{expr1}» εμφανίζεται στον στίχο «{lyric1}». Πώς θα άλλαζε η φράση αν την αντικαθιστούσες με το «{term2}»;",
        "Το τραγούδι αντιπαραβάλλει το «{term4}» με το «{expr2}». Τι αποκαλύπτει αυτή η ένταση για την επιλογή του αφηγητή;",
        "Το «{term5}» είναι δύναμη ή αδυναμία στο «{song}»; Υποστήριξε την άποψή σου με έναν στίχο.",
        "Ποια εικόνα σου φέρνει το «{expr3}»; Θα μεταφραζόταν αυτή η εικόνα στη γλώσσα σου;",
        "Ποιος στίχος κάνει ορατό το «{term6}»; Διάβασέ τον δυνατά και εξήγησε τον τόνο.",
        "Ο τίτλος «{song}» και το «{term7}» συνδέονται. Τι υπόσχεται ο τίτλος και το τραγούδι κρατά αυτή την υπόσχεση;",
        "Αν αφαιρούσες το «{expr4}» από το ρεφρέν, τι θα έχανε το τραγούδι;",
        "Το τραγούδι χτίζει το συναισθηματικό του επιχείρημα γύρω από το «{term8}». Πώς αυτή η λέξη διαμορφώνει τις επιλογές του αφηγητή;",
        "Διάλεξε δύο λέξεις από τις σημερινές και εξήγησε πώς δημιουργούν την ατμόσφαιρα του «{song}». Χρησιμοποίησε έναν στίχο για καθεμία.",
    ],
}

P2 = {
    "fr": [
        "Lequel des deux, « {term1} » ou « {expr0} », vous semble le plus personnel ?",
        "Quand avez-vous utilisé « {expr1} » dans votre propre vie ?",
        "Quel duo choisiriez-vous pour une chanson sur votre propre vie ?",
        "Avez-vous déjà vu « {term5} » chez quelqu'un que vous connaissez ?",
        "Quel mot de votre langue est le plus proche de « {expr3} » ?",
        "Quel vers a rendu « {term6} » mémorable pour vous ?",
        "Quel titre donneriez-vous à la chanson après l'avoir écoutée ?",
        "Qu'ajouteriez-vous au refrain à la place ?",
        "Quelle répétition dans votre propre vie vous aide ?",
        "Quelle atmosphère aimeriez-vous créer dans votre propre travail créatif ?",
    ],
    "ru": [
        "Что из двух, «{term1}» или «{expr0}», кажется вам более личным?",
        "Когда вы использовали «{expr1}» в своей жизни?",
        "Какой дуэт вы бы выбрали для песни о своей жизни?",
        "Вы когда-нибудь видели «{term5}» у знакомого человека?",
        "Какое слово в вашем языке ближе всего к «{expr3}»?",
        "Какая строка сделала «{term6}» запоминающимся для вас?",
        "Какое название вы бы дали песне после прослушивания?",
        "Что бы вы добавили в припев вместо этого?",
        "Какое повторение в вашей жизни помогает вам?",
        "Какую атмосферу вы хотели бы создать в своём творчестве?",
    ],
    "es": [
        "¿Cuál de los dos, «{term1}» o «{expr0}», te parece más personal?",
        "¿Cuándo has usado «{expr1}» en tu propia vida?",
        "¿Qué pareja elegirías para una canción sobre tu propia vida?",
        "¿Has visto «{term5}» en alguien que conoces?",
        "¿Qué palabra de tu idioma se acerca más a «{expr3}»?",
        "¿Qué verso hizo memorable «{term6}» para ti?",
        "¿Qué título le darías a la canción después de escucharla?",
        "¿Qué añadirías al estribillo en su lugar?",
        "¿Qué repetición en tu propia vida te ayuda?",
        "¿Qué atmósfera te gustaría crear en tu propio trabajo creativo?",
    ],
    "it": [
        "Quale dei due, «{term1}» o «{expr0}», ti sembra più personale?",
        "Quando hai usato «{expr1}» nella tua vita?",
        "Quale coppia sceglieresti per una canzone sulla tua vita?",
        "Hai mai visto «{term5}» in qualcuno che conosci?",
        "Quale parola della tua lingua è più vicina a «{expr3}»?",
        "Quale verso ha reso memorabile «{term6}» per te?",
        "Che titolo daresti alla canzone dopo averla ascoltata?",
        "Cosa aggiungeresti al ritornello al suo posto?",
        "Quale ripetizione nella tua vita ti aiuta?",
        "Quale atmosfera vorresti creare nel tuo lavoro creativo?",
    ],
    "el": [
        "Ποιο από τα δύο, «{term1}» ή «{expr0}», σου φαίνεται πιο προσωπικό;",
        "Πότε έχεις χρησιμοποιήσει το «{expr1}» στη ζωή σου;",
        "Ποιο δίδυμο θα διάλεγες για ένα τραγούδι για τη ζωή σου;",
        "Έχεις δει το «{term5}» σε κάποιον που γνωρίζεις;",
        "Ποια λέξη στη γλώσσα σου είναι πιο κοντά στο «{expr3}»;",
        "Ποιος στίχος έκανε το «{term6}» αξέχαστο για σένα;",
        "Τι τίτλο θα έδινες στο τραγούδι αφού το ακούσεις;",
        "Τι θα πρόσθετες στο ρεφρέν στη θέση του;",
        "Ποια επανάληψη στη ζωή σου σε βοηθά;",
        "Τι ατμόσφαιρα θα ήθελες να δημιουργήσεις στη δική σου δημιουργική δουλειά;",
    ],
}


def text(fragment: str) -> str:
    value = re.sub(r"<[^>]+>", " ", fragment)
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def esc(value: str) -> str:
    return html.escape(str(value), quote=True)


def clean_term(value: str) -> str:
    value = re.sub(r"\s*\([^)]*\)", "", value).strip()
    value = re.sub(r"^l['’]\s*", "", value, flags=re.I)
    value = re.sub(
        r"^(?:le|la|les|un|une|des|du|de|el|los|las|il|lo|gli|ο|η|το|οι|τα)\s+",
        "",
        value,
        flags=re.I,
    )
    return value.strip()


def parse_cards(page: str) -> tuple[list[dict], list[dict]]:
    start = page.index('id="vocabulary"')
    end = page.index('id="listening-exercise"', start)
    chunks = page[start:end].split('<div class="vocab-card">')[1:]
    cards = []
    for chunk in chunks:
        word = re.search(r'<div class="vocab-word"[^>]*>(.*?)</div>', chunk, re.S)
        example = re.search(r'<div class="vocab-example">(.*?)</div>', chunk, re.S)
        if not word:
            continue
        cards.append({
            "term": clean_term(text(word.group(1)).split("≠")[0].strip()),
            "example": text(example.group(1)).strip("“”\"") if example else "",
        })
    return cards[:10], cards[10:15]


def parse_theme(page: str) -> str:
    match = re.search(r"❤[\uFE0E\uFE0F]?\s*(?:Theme|Thème|Тема|Tema|Θέμα)\s*:\s*(.*?)</(?:h3|p)>", page, re.S)
    return text(match.group(1)) if match else ""


def item(main: str, personal: str) -> str:
    return (
        '<div class="round-item">\n'
        '<div class="round-item-main">' + main + "</div>\n"
        '<div class="round-item-personal">★ ' + personal + "</div>\n"
        "</div>"
    )


def replace_items(section: str, block: str) -> tuple[str, int]:
    pattern = re.compile(
        r'<div class="round-item">\s*<div class="round-item-main">.*?</div>\s*'
        r'<div class="round-item-personal">.*?</div>\s*</div>',
        re.S,
    )
    matches = list(pattern.finditer(section))
    if len(matches) != 10:
        return section, len(matches)
    return section[: matches[0].start()] + block + section[matches[-1].end() :], 10


def replace_list(section: str, items: list[str]) -> str:
    match = re.search(r'<ul[^>]*>.*?</ul>', section, re.S)
    if not match:
        return section
    rows = "\n".join(f"<li>{value}</li>" for value in items)
    return section[: match.start()] + f"<ul>\n{rows}\n</ul>" + section[match.end() :]


def build_items(templates: list[str], personals: list[str], values: dict[str, str]) -> str:
    return "\n".join(
        item(template.format(**values), personals[index].format(**values))
        for index, template in enumerate(templates)
    )


def main() -> int:
    changed = 0
    skipped = 0
    for lang in ("fr", "ru", "es", "it", "el"):
        for path in sorted((KARAOKE / lang).glob("*.html")):
            page = path.read_text(encoding="utf-8")
            if 'id="discussion"' not in page:
                continue
            if MARKER in page and "--force" not in sys.argv:
                continue
            theme = parse_theme(page)
            core, lyric = parse_cards(page)
            if not theme or len(core) < 10 or len(lyric) < 5:
                print(f"skip {path.relative_to(ROOT)}: theme={bool(theme)} core={len(core)} lyric={len(lyric)}", file=sys.stderr)
                skipped += 1
                continue
            title_match = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
            title = text(title_match.group(1)) if title_match else path.stem.replace("-", " ")
            values = {f"term{i}": esc(card["term"]) for i, card in enumerate(core)}
            values.update({f"expr{i}": esc(card["term"]) for i, card in enumerate(lyric)})
            values.update({
                "lyric0": esc(lyric[0]["example"]),
                "lyric1": esc(lyric[1]["example"]),
                "theme": esc(theme),
                "title": esc(title),
                "song": esc(title),
            })

            warm_start = page.index('id="s-warm"')
            vocab_start = page.index('id="vocabulary"', warm_start)
            warm_section = replace_list(
                page[warm_start:vocab_start],
                [template.format(**values) for template in WARM[lang]],
            )
            page = page[:warm_start] + warm_section + page[vocab_start:]

            disc_start = page.index('id="discussion"')
            r2_start = page.index('<div class="round-2"', disc_start)
            lang_start = page.index('<div class="round-block open" id="lang-focus">', r2_start)
            old_r1 = page[disc_start:r2_start]
            r1_section, r1_count = replace_items(
                old_r1, build_round1(existing_items(old_r1), R1[lang], P1[lang], values, lang)
            )
            r2_section, r2_count = replace_items(
                page[r2_start:lang_start], build_items(R2[lang], P2[lang], values)
            )
            if r1_count != 10 or r2_count != 10:
                print(f"skip {path.relative_to(ROOT)}: counts {r1_count}/{r2_count}", file=sys.stderr)
                skipped += 1
                continue
            page = page[:disc_start] + r1_section + r2_section + page[lang_start:]
            page = page.replace("Personal reflection", PERSONAL_LABEL[lang])
            page = page.replace("🟢 Round 2: Broad Themes &amp; Philosophy Debate", ROUND2_HEADING[lang])
            if MARKER not in page:
                page = page.replace("</head>", f"{MARKER}\n</head>", 1)
            path.write_text(page, encoding="utf-8")
            changed += 1
    print(f"Rewrote {changed} localized karaoke root page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
