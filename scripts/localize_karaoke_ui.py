#!/usr/bin/env python3
"""Replace English interface labels in localized karaoke pages."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "sessions" / "karaoke-club"

COMMON = {
    "fr": {
        "Opposite:": "Contraire :",
        "Events 🎉": "Événements 🎉",
        ">Home<": ">Accueil<",
        "🔵 Round 1: Lyric Analysis &amp; Discussion": "🔵 Étape 1 : analyse des paroles et discussion",
        "🔵 Round 1 — Lyric Analysis &amp; Discussion": "🔵 Étape 1 : analyse des paroles et discussion",
        "📚 Vocabulary (15%)": "📚 Vocabulaire (15%)",
        "💬 Discussion (45%)": "💬 Discussion (45%)",
        "🎵 Warm-up (10%)": "🎵 Échauffement (10%)",
        "🎵 Lyric expressions": "🎵 Expressions de la chanson",
        "🎭 Final Challenge (5%)": "🎭 Défi final (5%)",
        "🎧 Listening (15%)": "🎧 Écoute (15%)",
        "✨ Language Focus (10%)": "✨ Point de langue (10%)",
        "Song Link (Backup) 🎵": "Lien vers la chanson (secours) 🎵",
        ">Resources<": ">Ressources<",
        ">Offline Access<": ">Accès hors ligne<",
        "Music Video 🎥": "Clip vidéo 🎥",
        " Download PDF": " Télécharger le PDF",
        "🗣️ Speaking Time Gauge": "🗣️ Jauge de temps de parole",
        "90-120 min Session": "Séance de 90-120 min",
        "Sources &amp; Citations": "Sources et citations",
        "Sources & Citations": "Sources et citations",
    },
    "ru": {
        "Opposite:": "Противоположное:",
        "Events 🎉": "События 🎉",
        ">Home<": ">Главная<",
        "🔵 Round 1: Lyric Analysis &amp; Discussion": "🔵 Этап 1: анализ текста и обсуждение",
        "🔵 Round 1 — Lyric Analysis &amp; Discussion": "🔵 Этап 1: анализ текста и обсуждение",
        "📚 Vocabulary (15%)": "📚 Лексика (15%)",
        "💬 Discussion (45%)": "💬 Обсуждение (45%)",
        "🎵 Warm-up (10%)": "🎵 Разминка (10%)",
        "🎵 Lyric expressions": "🎵 Выражения из песни",
        "🎭 Final Challenge (5%)": "🎭 Финальное задание (5%)",
        "🎧 Listening (15%)": "🎧 Аудирование (15%)",
        "✨ Language Focus (10%)": "✨ Языковой фокус (10%)",
        "Song Link (Backup) 🎵": "Ссылка на песню (резерв) 🎵",
        ">Resources<": ">Ресурсы<",
        ">Offline Access<": ">Доступ офлайн<",
        "Music Video 🎥": "Клип 🎥",
        " Download PDF": " Скачать PDF",
        "🗣️ Speaking Time Gauge": "🗣️ Шкала времени речи",
        "90-120 min Session": "Занятие 90–120 мин",
        "Sources &amp; Citations": "Источники и цитаты",
        "Sources & Citations": "Источники и цитаты",
    },
    "es": {
        "Opposite:": "Opuesto:",
        "Events 🎉": "Eventos 🎉",
        ">Home<": ">Inicio<",
        "🔵 Round 1: Lyric Analysis &amp; Discussion": "🔵 Ronda 1: análisis de la letra y debate",
        "🔵 Round 1 — Lyric Analysis &amp; Discussion": "🔵 Ronda 1: análisis de la letra y debate",
        "📚 Vocabulary (15%)": "📚 Vocabulario (15%)",
        "💬 Discussion (45%)": "💬 Debate (45%)",
        "🎵 Warm-up (10%)": "🎵 Calentamiento (10%)",
        "🎵 Lyric expressions": "🎵 Expresiones de la canción",
        "🎭 Final Challenge (5%)": "🎭 Desafío final (5%)",
        "🎧 Listening (15%)": "🎧 Escucha (15%)",
        "✨ Language Focus (10%)": "✨ Enfoque lingüístico (10%)",
        "Song Link (Backup) 🎵": "Enlace a la canción (respaldo) 🎵",
        ">Resources<": ">Recursos<",
        ">Offline Access<": ">Acceso sin conexión<",
        "Music Video 🎥": "Videoclip 🎥",
        " Download PDF": " Descargar PDF",
        "🗣️ Speaking Time Gauge": "🗣️ Medidor de tiempo de habla",
        "90-120 min Session": "Sesión de 90-120 min",
        "Sources &amp; Citations": "Fuentes y citas",
        "Sources & Citations": "Fuentes y citas",
    },
    "it": {
        "Opposite:": "Contrario:",
        "Events 🎉": "Eventi 🎉",
        ">Home<": ">Pagina iniziale<",
        "🔵 Round 1: Lyric Analysis &amp; Discussion": "🔵 Fase 1: analisi del testo e discussione",
        "🔵 Round 1 — Lyric Analysis &amp; Discussion": "🔵 Fase 1: analisi del testo e discussione",
        "📚 Vocabulary (15%)": "📚 Vocabolario (15%)",
        "💬 Discussion (45%)": "💬 Discussione (45%)",
        "🎵 Warm-up (10%)": "🎵 Riscaldamento (10%)",
        "🎵 Lyric expressions": "🎵 Espressioni della canzone",
        "🎭 Final Challenge (5%)": "🎭 Sfida finale (5%)",
        "🎧 Listening (15%)": "🎧 Ascolto (15%)",
        "✨ Language Focus (10%)": "✨ Focus linguistico (10%)",
        "Song Link (Backup) 🎵": "Link alla canzone (riserva) 🎵",
        ">Resources<": ">Risorse<",
        ">Offline Access<": ">Accesso offline<",
        "Music Video 🎥": "Video musicale 🎥",
        " Download PDF": " Scarica PDF",
        "🗣️ Speaking Time Gauge": "🗣️ Indicatore del tempo di parola",
        "90-120 min Session": "Sessione di 90-120 min",
        "Sources &amp; Citations": "Fonti e citazioni",
        "Sources & Citations": "Fonti e citazioni",
    },
    "el": {
        "Opposite:": "Αντίθετο:",
        "Events 🎉": "Εκδηλώσεις 🎉",
        ">Home<": ">Αρχική<",
        "🔵 Round 1: Lyric Analysis &amp; Discussion": "🔵 Γύρος 1: ανάλυση στίχων και συζήτηση",
        "🔵 Round 1 — Lyric Analysis &amp; Discussion": "🔵 Γύρος 1: ανάλυση στίχων και συζήτηση",
        "📚 Vocabulary (15%)": "📚 Λεξιλόγιο (15%)",
        "💬 Discussion (45%)": "💬 Συζήτηση (45%)",
        "🎵 Warm-up (10%)": "🎵 Προθέρμανση (10%)",
        "🎵 Lyric expressions": "🎵 Εκφράσεις του τραγουδιού",
        "🎭 Final Challenge (5%)": "🎭 Τελική πρόκληση (5%)",
        "🎧 Listening (15%)": "🎧 Ακρόαση (15%)",
        "✨ Language Focus (10%)": "✨ Γλωσσική εστίαση (10%)",
        "Song Link (Backup) 🎵": "Σύνδεσμος τραγουδιού (εφεδρικό) 🎵",
        ">Resources<": ">Πόροι<",
        ">Offline Access<": ">Πρόσβαση εκτός σύνδεσης<",
        "Music Video 🎥": "Μουσικό βίντεο 🎥",
        " Download PDF": " Λήψη PDF",
        "🗣️ Speaking Time Gauge": "🗣️ Μετρητής χρόνου ομιλίας",
        "90-120 min Session": "Συνεδρία 90-120 λεπτών",
        "Sources &amp; Citations": "Πηγές και παραπομπές",
        "Sources & Citations": "Πηγές και παραπομπές",
    },
}


TITLES = {
    "fr": {
        'title="Warm-up (10%)"': 'title="Échauffement (10%)"',
        'title="Vocabulary (15%)"': 'title="Vocabulaire (15%)"',
        'title="Listening (15%)"': 'title="Écoute (15%)"',
        'title="Discussion (45%)"': 'title="Discussion (45%)"',
        'title="Language Focus (10%)"': 'title="Point de langue (10%)"',
        'title="Final Challenge (5%)"': 'title="Défi final (5%)"',
    },
    "ru": {
        'title="Warm-up (10%)"': 'title="Разминка (10%)"',
        'title="Vocabulary (15%)"': 'title="Лексика (15%)"',
        'title="Listening (15%)"': 'title="Аудирование (15%)"',
        'title="Discussion (45%)"': 'title="Обсуждение (45%)"',
        'title="Language Focus (10%)"': 'title="Языковой фокус (10%)"',
        'title="Final Challenge (5%)"': 'title="Финальное задание (5%)"',
    },
    "es": {
        'title="Warm-up (10%)"': 'title="Calentamiento (10%)"',
        'title="Vocabulary (15%)"': 'title="Vocabulario (15%)"',
        'title="Listening (15%)"': 'title="Escucha (15%)"',
        'title="Discussion (45%)"': 'title="Debate (45%)"',
        'title="Language Focus (10%)"': 'title="Enfoque lingüístico (10%)"',
        'title="Final Challenge (5%)"': 'title="Desafío final (5%)"',
    },
    "it": {
        'title="Warm-up (10%)"': 'title="Riscaldamento (10%)"',
        'title="Vocabulary (15%)"': 'title="Vocabolario (15%)"',
        'title="Listening (15%)"': 'title="Ascolto (15%)"',
        'title="Discussion (45%)"': 'title="Discussione (45%)"',
        'title="Language Focus (10%)"': 'title="Focus linguistico (10%)"',
        'title="Final Challenge (5%)"': 'title="Sfida finale (5%)"',
    },
    "el": {
        'title="Warm-up (10%)"': 'title="Προθέρμανση (10%)"',
        'title="Vocabulary (15%)"': 'title="Λεξιλόγιο (15%)"',
        'title="Listening (15%)"': 'title="Ακρόαση (15%)"',
        'title="Discussion (45%)"': 'title="Συζήτηση (45%)"',
        'title="Language Focus (10%)"': 'title="Γλωσσική εστίαση (10%)"',
        'title="Final Challenge (5%)"': 'title="Τελική πρόκληση (5%)"',
    },
}


PROMPT_PATTERNS = {
    "fr": [
        (r'The song uses "([^"]+)" to build its emotional argument\. How does that word shape the narrator\'s choices\?',
         r'La chanson utilise « \1 » pour construire son argument émotionnel. Comment ce mot façonne-t-il les choix du narrateur ?'),
    ],
    "ru": [
        (r'The song uses "([^"]+)" to build its emotional argument\. How does that word shape the narrator\'s choices\?',
         r'В песне используется « \1 », чтобы построить эмоциональный аргумент. Как это слово формирует выбор рассказчика?'),
    ],
    "es": [
        (r'The song uses "([^"]+)" to build its emotional argument\. How does that word shape the narrator\'s choices\?',
         r'La canción usa « \1 » para construir su argumento emocional. ¿Cómo modela esa palabra las decisiones del narrador?'),
    ],
    "it": [
        (r'The song uses "([^"]+)" to build its emotional argument\. How does that word shape the narrator\'s choices\?',
         r'La canzone usa « \1 » per costruire il suo argomento emozionale. Come questa parola modella le scelte del narratore?'),
    ],
    "el": [
        (r'The song uses "([^"]+)" to build its emotional argument\. How does that word shape the narrator\'s choices\?',
         r'Το τραγούδι χρησιμοποιεί το « \1 » για να χτίσει το συναισθηματικό του επιχείρημα. Πώς αυτή η λέξη διαμορφόνει τις επιλογές του αφηγητή;'),
    ],
}

EXACT = {
    "fr": {
        "Lyrics extracted from <strong>Genius platform</strong> and used only for educational purposes.": "Paroles extraites de <strong>Genius</strong> et utilisées uniquement à des fins éducatives.",
        "Lyrics excerpted here for educational purposes only. All rights to the lyrics and recording belong to the original songwriter(s), performer(s), and rights holder(s).": "Paroles reproduites ici uniquement à des fins éducatives. Tous les droits sur les paroles et l'enregistrement appartiennent aux auteurs-compositeurs, interprètes et ayants droit d'origine.",
        " Challenge : COSYlanguages": " Défi : COSYlanguages",
        "He expressed deep regret for his past mistakes.": "Il a exprimé un profond regret pour ses erreurs passées.",
        "Indefinite Articles & Identity Assertions": "Articles indéfinis et affirmations d'identité",
        "Indefinite Articles &amp; Identity Assertions": "Articles indéfinis et affirmations d'identité",
        "Incertitude &amp; Respect": "Incertitude et respect",
        "The imperative mood is used to give orders, advice, or intense encouragement. In 'speed', Zazie uses it to urge her sleeping heart to wake up.": "L'impératif sert à donner des ordres, des conseils ou un encouragement intense. Dans « speed », Zazie l'utilise pour presser son cœur endormi de se réveiller.",
        "In French, we use the conditionnel présent of 'vouloir' ('voudrais') to express polite wishes or dreams. The negation 'ne ... pas' combined with passé composé expresses things that happened without our choice.": "En français, on utilise le conditionnel présent de « vouloir » (« voudrais ») pour exprimer des souhaits polis ou des rêves. La négation « ne ... pas » combinée au passé composé exprime des choses qui se sont produites sans notre choix.",
    },
    "ru": {
        "Lyrics extracted from <strong>Genius platform</strong> and used only for educational purposes.": "Текст песни взят из <strong>Genius</strong> и используется только в образовательных целях.",
        "Lyrics excerpted here for educational purposes only. All rights to the lyrics and recording belong to the original songwriter(s), performer(s), and rights holder(s).": "Текст песни приведён здесь только в образовательных целях. Все права на текст и запись принадлежат оригинальным авторам, исполнителям и правообладателям.",
        " Challenge : COSYlanguages": " Испытание : COSYlanguages",
        "Internal Complexity & Identity": "Внутренняя сложность и идентичность",
        "Internal Complexity &amp; Identity": "Внутренняя сложность и идентичность",
    },
    "es": {
        "Lyrics extracted from <strong>Genius platform</strong> and used only for educational purposes.": "Letra extraída de <strong>Genius</strong> y usada solo con fines educativos.",
        "Lyrics excerpted here for educational purposes only. All rights to the lyrics and recording belong to the original songwriter(s), performer(s), and rights holder(s).": "Letra reproducida aquí solo con fines educativos. Todos los derechos sobre la letra y la grabación pertenecen a los autores, intérpretes y titulares de derechos originales.",
        " Challenge : COSYlanguages": " Reto : COSYlanguages",
        "Infinitive after Verbs of Desire (*Querer*)": "Infinitivo después de verbos de deseo (*Querer*)",
        "A veces lo mejor es simplement fluir con los cambios de la vida.": "A veces lo mejor es simplemente fluir con los cambios de la vida.",
    },
    "it": {
        "Lyrics extracted from <strong>Genius platform</strong> and used only for educational purposes.": "Testo estratto da <strong>Genius</strong> e usato solo per finalità educative.",
        "Lyrics excerpted here for educational purposes only. All rights to the lyrics and recording belong to the original songwriter(s), performer(s), and rights holder(s).": "Testo riprodotto qui solo a fini educativi. Tutti i diritti sul testo e sulla registrazione appartengono agli autori, interpreti e titolari dei diritti originali.",
        " Challenge : COSYlanguages": " Sfida : COSYlanguages",
    },
    "el": {
        "Lyrics extracted from <strong>Genius platform</strong> and used only for educational purposes.": "Οι στίχοι προέρχονται από το <strong>Genius</strong> και χρησιμοποιούνται μόνο για εκπαιδευτικούς σκοπούς.",
        "Lyrics excerpted here for educational purposes only. All rights to the lyrics and recording belong to the original songwriter(s), performer(s), and rights holder(s).": "Οι στίχοι παρατίθενται εδώ μόνο για εκπαιδευτικούς σκοπούς. Όλα τα δικαιώματα στους στίχους και την ηχογράφηση ανήκουν στους αρχικούς δημιουργούς, ερμηνευτές και κατόχους δικαιωμάτων.",
        " Challenge : COSYlanguages": " Πρόκληση : COSYlanguages",
    },
}


def main():
    check = "--check" in sys.argv
    changed = 0
    for lang, replacements in COMMON.items():
        replacements = {**replacements, **TITLES.get(lang, {})}
        for directory in (BASE / lang, BASE / "challenges" / lang):
            if not directory.exists():
                continue
            for path in directory.rglob("*.html"):
                before = path.read_text(encoding="utf-8")
                after = before
                for old, new in replacements.items():
                    after = after.replace(old, new)
                for pattern, replacement in PROMPT_PATTERNS.get(lang, []):
                    after = re.sub(pattern, replacement, after)
                for old, new in EXACT.get(lang, {}).items():
                    after = after.replace(old, new)
                if after != before:
                    changed += 1
                    if check:
                        print(f"Out of date: {path.relative_to(ROOT)}", file=sys.stderr)
                    else:
                        path.write_text(after, encoding="utf-8")
    print(f"{'Checked' if check else 'Localized'} karaoke pages: {changed} changed.")
    if check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
