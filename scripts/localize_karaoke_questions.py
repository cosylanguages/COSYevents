#!/usr/bin/env python3
"""Localize generated discussion prompts and footers on karaoke pages."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "sessions" / "karaoke-club"

PATTERNS = {
    "fr": [
        (r'Lyrics extracted from <strong>([^<]+)</strong> and used only for educational purposes\.', r'Paroles extraites de <strong>\1</strong> et utilisées uniquement à des fins éducatives.'),
        (r'How would the song change if the idea of "([^"]+)" were removed\?', r'Comment la chanson changerait-elle si l\'idée de « \1 » disparaissait ?'),
        (r'What personal experience with "([^"]+)" can you connect to the song\?', r'Quelle expérience personnelle liée à « \1 » pouvez-vous rattacher à la chanson ?'),
        (r'Which character or narrator in the song needs "([^"]+)" most\? Why\?', r'Quel personnage ou narrateur de la chanson a le plus besoin de « \1 » ? Pourquoi ?'),
        (r'Agree or disagree: "([^"]+)" is the emotional centre of this song\. Defend your view\.', r'D\'accord ou pas : « \1 » est le centre émotionnel de cette chanson. Défendez votre point de vue.'),
        (r'Does "([^"]+)" mean the same thing in your culture\? Discuss\.', r'« \1 » a-t-il le même sens dans votre culture ? Discutez.'),
    ],
    "ru": [
        (r'Lyrics extracted from <strong>([^<]+)</strong> and used only for educational purposes\.', r'Текст песни взят из <strong>\1</strong> и используется только в образовательных целях.'),
        (r'How would the song change if the idea of "([^"]+)" were removed\?', r'Как изменилась бы песня, если бы идея « \1 » исчезла?'),
        (r'What personal experience with "([^"]+)" can you connect to the song\?', r'Какой личный опыт, связанный с « \1 », вы можете связать с песней?'),
        (r'Which character or narrator in the song needs "([^"]+)" most\? Why\?', r'Какому персонажу или рассказчику песни больше всего нужен « \1 »? Почему?'),
        (r'Agree or disagree: "([^"]+)" is the emotional centre of this song\. Defend your view\.', r'Согласны или нет: « \1 » — эмоциональный центр этой песни. Защитите свою точку зрения.'),
        (r'Does "([^"]+)" mean the same thing in your culture\? Discuss\.', r'Означает ли « \1 » то же самое в вашей культуре? Обсудите.'),
    ],
    "es": [
        (r'Lyrics extracted from <strong>([^<]+)</strong> and used only for educational purposes\.', r'Letra extraída de <strong>\1</strong> y usada solo con fines educativos.'),
        (r'How would the song change if the idea of "([^"]+)" were removed\?', r'¿Cómo cambiaría la canción si se eliminara la idea de « \1 »?'),
        (r'What personal experience with "([^"]+)" can you connect to the song\?', r'¿Qué experiencia personal con « \1 » puedes conectar con la canción?'),
        (r'Which character or narrator in the song needs "([^"]+)" most\? Why\?', r'¿Qué personaje o narrador de la canción necesita más « \1 »? ¿Por qué?'),
        (r'Agree or disagree: "([^"]+)" is the emotional centre of this song\. Defend your view\.', r'¿De acuerdo o no? « \1 » es el centro emocional de esta canción. Defiende tu opinión.'),
        (r'Does "([^"]+)" mean the same thing in your culture\? Discuss\.', r'¿Significa « \1 » lo mismo en tu cultura? Debatid.'),
    ],
    "it": [
        (r'Lyrics extracted from <strong>([^<]+)</strong> and used only for educational purposes\.', r'Testo estratto da <strong>\1</strong> e usato solo per finalità educative.'),
        (r'How would the song change if the idea of "([^"]+)" were removed\?', r'Come cambierebbe la canzone se l\'idea di « \1 » fosse rimossa?'),
        (r'What personal experience with "([^"]+)" can you connect to the song\?', r'Quale esperienza personale con « \1 » puoi collegare alla canzone?'),
        (r'Which character or narrator in the song needs "([^"]+)" most\? Why\?', r'Quale personaggio o narratore della canzone ha più bisogno di « \1 »? Perché?'),
        (r'Agree or disagree: "([^"]+)" is the emotional centre of this song\. Defend your view\.', r'D\'accordo o no: « \1 » è il centro emotivo di questa canzone. Difendi la tua opinione.'),
        (r'Does "([^"]+)" mean the same thing in your culture\? Discuss\.', r'« \1 » significa la stessa cosa nella tua cultura? Discuti.'),
    ],
    "el": [
        (r'Lyrics extracted from <strong>([^<]+)</strong> and used only for educational purposes\.', r'Οι στίχοι προέρχονται από το <strong>\1</strong> και χρησιμοποιούνται μόνο για εκπαιδευτικούς σκοπούς.'),
        (r'How would the song change if the idea of "([^"]+)" were removed\?', r'Πώς θα άλλαζε το τραγούδι αν αφαιρούνταν η ιδέα του « \1 »;'),
        (r'What personal experience with "([^"]+)" can you connect to the song\?', r'Ποια προσωπική εμπειρία με το « \1 » μπορείς να συνδέσεις με το τραγούδι;'),
        (r'Which character or narrator in the song needs "([^"]+)" most\? Why\?', r'Ποιος χαρακτήρας ή αφηγητής του τραγουδιού χρειάζεται περισσότερο το « \1 »; Γιατί;'),
        (r'Agree or disagree: "([^"]+)" is the emotional centre of this song\. Defend your view\.', r'Συμφωνείς ή διαφωνείς: το « \1 » είναι το συναισθηματικό κέντρο αυτού του τραγουδιού. Υποστήριξε την άποψή σου.'),
        (r'Does "([^"]+)" mean the same thing in your culture\? Discuss\.', r'Το « \1 » σημαίνει το ίδιο στην κουλτούρα σου; Συζήτησε.'),
    ],
}

EXACT = {
    "fr": {
        "★ What is one small change you could make?": "★ Quel petit changement pourriez-vous faire ?",
        "★ How would you explain this to a close friend?": "★ Comment expliqueriez-vous cela à un ami proche ?",
        "★ What is the biggest obstacle for you here?": "★ Quel est le plus grand obstacle pour vous ici ?",
        "★ What have you learned about yourself from this?": "★ Qu'avez-vous appris sur vous-même grâce à cela ?",
        "★ What would you like to try after today?": "★ Qu'aimeriez-vous essayer après aujourd'hui ?",
        "★ How does this idea apply to your own life?": "★ Comment cette idée s'applique-t-elle à votre propre vie ?",
        "★ When have you seen this pattern in your own experience?": "★ Quand avez-vous observé ce schéma dans votre propre expérience ?",
        "★ What would you do differently in a similar situation?": "★ Que feriez-vous différemment dans une situation similaire ?",
        "★ Who in your life handles this better than you?": "★ Qui, dans votre entourage, gère cela mieux que vous ?",
        "★ Which part of this feels most personal to you?": "★ Quelle partie de cela vous semble la plus personnelle ?",
        "Your friendly corner to master new languages and connect with the world. 🌍": "Votre coin sympathique pour maîtriser de nouvelles langues et vous connecter au monde. 🌍",
        "To limit an action to a single thing (equivalent to 'only'), French uses the restrictive structure 'ne ... que'. Combined with conditional clauses, it critiques modern society.": "Pour limiter une action à une seule chose (l'équivalent de « seulement »), le français utilise la structure restrictive « ne ... que ». Combinée aux propositions conditionnelles, elle critique la société moderne.",
        "Hypothetical clauses with 'Si' and Present Indicative": "Propositions hypothétiques avec « si » et le présent de l'indicatif",
        "To express realistic hypotheses in French, we use 'si' + present indicative. The main clause can be in the present, future, or imperative.": "Pour exprimer des hypothèses réalistes en français, on utilise « si » + présent de l'indicatif. La proposition principale peut être au présent, au futur ou à l'impératif.",
    },
    "ru": {
        "★ What is one small change you could make?": "★ Какой небольшой шаг вы могли бы сделать?",
        "★ How would you explain this to a close friend?": "★ Как бы вы объяснили это близкому другу?",
        "★ What is the biggest obstacle for you here?": "★ Какое самое большое препятствие для вас здесь?",
        "★ What have you learned about yourself from this?": "★ Что вы узнали о себе благодаря этому?",
        "★ What would you like to try after today?": "★ Что бы вы хотели попробовать после сегодняшнего дня?",
        "★ How does this idea apply to your own life?": "★ Как эта идея применима к вашей собственной жизни?",
        "★ When have you seen this pattern in your own experience?": "★ Когда вы наблюдали этот сценарий в собственном опыте?",
        "★ What would you do differently in a similar situation?": "★ Что бы вы сделали иначе в похожей ситуации?",
        "★ Who in your life handles this better than you?": "★ Кто в вашей жизни справляется с этим лучше вас?",
        "★ Which part of this feels most personal to you?": "★ Какая часть этого кажется вам самой личной?",
        "Your friendly corner to master new languages and connect with the world. 🌍": "Ваш дружелюбный уголок для изучения языков и связи с миром. 🌍",
        "Hope & Optimism for the Future": "Надежда и оптимизм на будущее",
        "Hope &amp; Optimism for the Future": "Надежда и оптимизм на будущее",
    },
    "es": {
        "★ What is one small change you could make?": "★ ¿Qué pequeño cambio podrías hacer?",
        "★ How would you explain this to a close friend?": "★ ¿Cómo se lo explicarías a un amigo cercano?",
        "★ What is the biggest obstacle for you here?": "★ ¿Cuál es el mayor obstáculo para ti aquí?",
        "★ What have you learned about yourself from this?": "★ ¿Qué has aprendido sobre ti mismo gracias a esto?",
        "★ What would you like to try after today?": "★ ¿Qué te gustaría probar después de hoy?",
        "★ How does this idea apply to your own life?": "★ ¿Cómo se aplica esta idea a tu propia vida?",
        "★ When have you seen this pattern in your own experience?": "★ ¿Cuándo has visto este patrón en tu propia experiencia?",
        "★ What would you do differently in a similar situation?": "★ ¿Qué harías de otra manera en una situación similar?",
        "★ Who in your life handles this better than you?": "★ ¿Quién en tu vida maneja esto mejor que tú?",
        "★ Which part of this feels most personal to you?": "★ ¿Qué parte de esto te parece más personal?",
        "Your friendly corner to master new languages and connect with the world. 🌍": "Tu rincón amigable para dominar nuevos idiomas y conectar con el mundo. 🌍",
    },
    "it": {
        "★ What is one small change you could make?": "★ Quale piccolo cambiamento potresti fare?",
        "★ How would you explain this to a close friend?": "★ Come lo spiegheresti a un amico stretto?",
        "★ What is the biggest obstacle for you here?": "★ Qual è il più grande ostacolo per te qui?",
        "★ What have you learned about yourself from this?": "★ Cosa hai imparato su te stesso da questo?",
        "★ What would you like to try after today?": "★ Cosa vorresti provare dopo oggi?",
        "★ How does this idea apply to your own life?": "★ Come si applica questa idea alla tua vita?",
        "★ When have you seen this pattern in your own experience?": "★ Quando hai visto questo schema nella tua esperienza?",
        "★ What would you do differently in a similar situation?": "★ Cosa faresti diversamente in una situazione simile?",
        "★ Who in your life handles this better than you?": "★ Chi nella tua vita gestisce questo meglio di te?",
        "★ Which part of this feels most personal to you?": "★ Quale parte di questo ti sembra più personale?",
        "Your friendly corner to master new languages and connect with the world. 🌍": "Il tuo angolo amichevole per padroneggiare nuove lingue e connetterti con il mondo. 🌍",
        ". Questa struttura aiuta a: Pledging lifelong companionship and promises.": ". Questa struttura aiuta a: promettere compagnia per tutta la vita.",
        ". Questa struttura aiuta a: Describing fleeting moments of romantic destiny.": ". Questa struttura aiuta a: descrivere momenti fugaci di destino romantico.",
    },
    "el": {
        "★ What is one small change you could make?": "★ Ποια μικρή αλλαγή θα μπορούσες να κάνεις;",
        "★ How would you explain this to a close friend?": "★ Πώς θα το εξηγούσες σε έναν στενό φίλο;",
        "★ What is the biggest obstacle for you here?": "★ Ποιο είναι το μεγαλύτερο εμπόδιο για εσένα εδώ;",
        "★ What have you learned about yourself from this?": "★ Τι έμαθες για τον εαυτό σου από αυτό;",
        "★ What would you like to try after today?": "★ Τι θα ήθελες να δοκιμάσεις μετά το σημερινό;",
        "★ How does this idea apply to your own life?": "★ Πώς εφαρμόζεται αυτή η ιδέα στη δική σου ζωή;",
        "★ When have you seen this pattern in your own experience?": "★ Πότε έχεις δει αυτό το μοτίβο στη δική σου εμπειρία;",
        "★ What would you do differently in a similar situation?": "★ Τι θα έκανες διαφορετικά σε μια παρόμοια κατάσταση;",
        "★ Who in your life handles this better than you?": "★ Ποιος στη ζωή σου το χειρίζεται καλύτερα από εσένα;",
        "★ Which part of this feels most personal to you?": "★ Ποιο μέρος από αυτό σου φαίνεται πιο προσωπικό;",
        "Your friendly corner to master new languages and connect with the world. 🌍": "Η φιλική σου γωνιά για να κατακτήσεις νέες γλώσσες και να συνδεθείς με τον κόσμο. 🌍",
    },
}


def main():
    check = "--check" in sys.argv
    changed = 0
    for lang in PATTERNS:
        for directory in (BASE / lang, BASE / "challenges" / lang):
            if not directory.exists():
                continue
            for path in directory.rglob("*.html"):
                before = path.read_text(encoding="utf-8")
                after = before
                for pattern, replacement in PATTERNS[lang]:
                    after = re.sub(pattern, replacement, after)
                for old, new in EXACT[lang].items():
                    after = after.replace(old, new)
                if after != before:
                    changed += 1
                    if check:
                        print(f"Out of date: {path.relative_to(ROOT)}", file=sys.stderr)
                    else:
                        path.write_text(after, encoding="utf-8")
    print(f"{'Checked' if check else 'Localized'} karaoke questions: {changed} changed.")
    if check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
