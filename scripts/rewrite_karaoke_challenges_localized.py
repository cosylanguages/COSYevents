#!/usr/bin/env python3
"""Rebuild localized karaoke challenge discussions around each song's theme."""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHALLENGES = ROOT / "sessions" / "karaoke-club" / "challenges"
MARKER = "<!-- karaoke-challenge-themes-localized:v1 -->"

R1 = {
    "fr": [
        "La chanson explore le thème « {theme} ». Quel passage le montre le plus clairement ?",
        "Comment la chanson relie-t-elle « {theme} » à l'expérience du narrateur ?",
        "Quel personnage est le plus touché par « {theme} » ?",
        "Quel ton la chanson adopte-t-elle pour parler de « {theme} » ? Pourquoi ce ton fonctionne-t-il ?",
        "Quelle image ou quel vers rend « {theme} » concret ?",
        "La chanson emploie le mot « {term0} ». Qu'apporte-t-il qu'un mot plus simple ne dirait pas ?",
        "Comment le mot « {term1} » aide-t-il à parler de « {theme} » ?",
        "Quel mot la chanson rend-il plus fort : « {term2} » ou « {term3} » ? Pourquoi ?",
        "La chanson utilise « {term4} » pour décrire « {theme} ». Ce mot est-il trop fort, trop faible, ou juste ?",
        "Quel vers associeriez-vous à « {term5} » pour expliquer « {theme} » ?",
    ],
    "ru": [
        "Песня исследует тему «{theme}». Какой фрагмент показывает её наиболее ясно?",
        "Как песня связывает «{theme}» с опытом рассказчика?",
        "Кто из персонажей больше всего затронут темой «{theme}»?",
        "Какой тон выбирает песня для разговора о «{theme}»? Почему этот тон работает?",
        "Какой образ или строка делает «{theme}» конкретной?",
        "В песне используется слово «{term0}». Что оно добавляет по сравнению с более простым словом?",
        "Как слово «{term1}» помогает говорить о «{theme}»?",
        "Какое слово песня делает сильнее: «{term2}» или «{term3}»? Почему?",
        "Песня использует «{term4}», чтобы описать «{theme}». Это слово слишком сильное, слишком слабое или точное?",
        "Какую строку вы бы связали со словом «{term5}», чтобы объяснить «{theme}»?",
    ],
    "es": [
        "La canción explora el tema «{theme}». ¿Qué fragmento lo muestra con más claridad?",
        "¿Cómo conecta la canción «{theme}» con la experiencia del narrador?",
        "¿Qué personaje se ve más afectado por «{theme}»?",
        "¿Qué tono usa la canción para hablar de «{theme}»? ¿Por qué funciona ese tono?",
        "¿Qué imagen o verso hace concreto «{theme}»?",
        "La canción usa la palabra «{term0}». ¿Qué aporta que una palabra más simple no diría?",
        "¿Cómo ayuda la palabra «{term1}» a hablar de «{theme}»?",
        "¿Qué palabra hace más fuerte la canción: «{term2}» o «{term3}»? ¿Por qué?",
        "La canción usa «{term4}» para describir «{theme}». ¿Es demasiado fuerte, demasiado débil o justa?",
        "¿Qué verso asociarías con «{term5}» para explicar «{theme}»?",
    ],
    "it": [
        "La canzone esplora il tema «{theme}». Quale passaggio lo mostra più chiaramente?",
        "Come collega la canzone «{theme}» all'esperienza del narratore?",
        "Quale personaggio è più colpito da «{theme}»?",
        "Quale tono usa la canzone per parlare di «{theme}»? Perché funziona?",
        "Quale immagine o verso rende concreto «{theme}»?",
        "La canzone usa la parola «{term0}». Cosa aggiunge che una parola più semplice non direbbe?",
        "Come aiuta la parola «{term1}» a parlare di «{theme}»?",
        "Quale parola rende più forte la canzone: «{term2}» o «{term3}»? Perché?",
        "La canzone usa «{term4}» per descrivere «{theme}». È troppo forte, troppo debole o giusta?",
        "Quale verso assoceresti a «{term5}» per spiegare «{theme}»?",
    ],
    "el": [
        "Το τραγούδι εξερευνά το θέμα «{theme}». Ποιο απόσπασμα το δείχνει πιο καθαρά;",
        "Πώς συνδέει το τραγούδι το «{theme}» με την εμπειρία του αφηγητή;",
        "Ποιος χαρακτήρας επηρεάζεται περισσότερο από το «{theme}»;",
        "Ποιον τόνο χρησιμοποιεί το τραγούδι για το «{theme}»; Γιατί λειτουργεί αυτός ο τόνος;",
        "Ποια εικόνα ή στίχος κάνει το «{theme}» συγκεκριμένο;",
        "Το τραγούδι χρησιμοποιεί τη λέξη «{term0}». Τι προσθέτει που μια απλούστερη λέξη δεν θα έλεγε;",
        "Πώς βοηθά η λέξη «{term1}» να μιλήσουμε για το «{theme}»;",
        "Ποια λέξη κάνει πιο δυνατό το τραγούδι: «{term2}» ή «{term3}»; Γιατί;",
        "Το τραγούδι χρησιμοποιεί το «{term4}» για να περιγράψει το «{theme}». Είναι πολύ δυνατό, πολύ αδύναμο ή ακριβές;",
        "Ποιον στίχο θα συνέδεες με το «{term5}» για να εξηγήσεις το «{theme}»;",
    ],
}

P1 = {
    "fr": [
        "Quel aspect de « {theme} » vous touche le plus ?",
        "Quand avez-vous observé « {theme} » dans votre vie ?",
        "Qui, dans votre entourage, parle de « {theme} » ?",
        "Avez-vous déjà vécu une situation liée à « {theme} » ?",
        "Quel ton utilisez-vous quand vous parlez de « {theme} » ?",
        "Quand avez-vous utilisé le mot « {term0} » pour la dernière fois ?",
        "Que signifie le mot « {term1} » dans votre langue ?",
        "Quel mot est plus personnel pour vous : « {term2} » ou « {term3} » ?",
        "Quand utiliseriez-vous le mot « {term4} » dans une vraie conversation ?",
        "Quel vers contenant « {term5} » vous a marqué ?",
    ],
    "ru": [
        "Какой аспект «{theme}» вам ближе всего?",
        "Когда вы наблюдали «{theme}» в своей жизни?",
        "Кто в вашем окружении говорит о «{theme}»?",
        "Была ли у вас ситуация, связанная с «{theme}»?",
        "Какой тон вы используете, когда говорите о «{theme}»?",
        "Когда вы в последний раз использовали слово «{term0}»?",
        "Что означает слово «{term1}» в вашем языке?",
        "Какое слово для вас более личное: «{term2}» или «{term3}»?",
        "Когда вы использовали бы слово «{term4}» в реальном разговоре?",
        "Какая строка со словом «{term5}» вам запомнилась?",
    ],
    "es": [
        "¿Qué aspecto de «{theme}» te toca más?",
        "¿Cuándo has observado «{theme}» en tu vida?",
        "¿Quién habla de «{theme}» en tu entorno?",
        "¿Has vivido una situación relacionada con «{theme}»?",
        "¿Qué tono usas cuando hablas de «{theme}»?",
        "¿Cuándo usaste por última vez la palabra «{term0}»?",
        "¿Qué significa la palabra «{term1}» en tu idioma?",
        "¿Qué palabra es más personal para ti: «{term2}» o «{term3}»?",
        "¿Cuándo usarías la palabra «{term4}» en una conversación real?",
        "¿Qué verso con «{term5}» se te quedó?",
    ],
    "it": [
        "Quale aspetto di «{theme}» ti tocca di più?",
        "Quando hai osservato «{theme}» nella tua vita?",
        "Chi parla di «{theme}» nel tuo ambiente?",
        "Hai mai vissuto una situazione legata a «{theme}»?",
        "Quale tono usi quando parli di «{theme}»?",
        "Quando hai usato l'ultima volta la parola «{term0}»?",
        "Cosa significa la parola «{term1}» nella tua lingua?",
        "Quale parola è più personale per te: «{term2}» o «{term3}»?",
        "Quando useresti la parola «{term4}» in una conversazione reale?",
        "Quale verso con «{term5}» ti è rimasto?",
    ],
    "el": [
        "Ποια πλευρά του «{theme}» σε αγγίζει περισσότερο;",
        "Πότε έχεις δει το «{theme}» στη ζωή σου;",
        "Ποιος στο περιβάλλον σου μιλά για το «{theme}»;",
        "Έχεις ζήσει μια κατάσταση σχετική με το «{theme}»;",
        "Τι τόνο χρησιμοποιείς όταν μιλάς για το «{theme}»;",
        "Πότε χρησιμοποίησες τελευταία φορά τη λέξη «{term0}»;",
        "Τι σημαίνει η λέξη «{term1}» στη γλώσσα σου;",
        "Ποια λέξη είναι πιο προσωπική για σένα: «{term2}» ή «{term3}»;",
        "Πότε θα χρησιμοποιούσες τη λέξη «{term4}» σε μια πραγματική συζήτηση;",
        "Ποιος στίχος με το «{term5}» σου έμεινε;",
    ],
}

R2 = {
    "fr": [
        "La chanson défend une vision de « {theme} ». Êtes-vous d'accord ? Utilisez le mot « {term0} » dans votre réponse.",
        "Certains disent que « {theme} » est une question individuelle. Est-ce juste, ou trop simple ?",
        "La chanson utilise le mot « {term6} » en parlant de « {theme} ». Ce mot aide-t-il ou adoucit-il l'argument ?",
        "Qui profite quand « {theme} » est traité comme normal ? Qui en souffre ?",
        "Le ton de la chanson est-il le bon pour parler de « {theme} » ? Utilisez le mot « {term5} ».",
        "Que changerait-il si tout le monde acceptait que « {theme} » est un vrai problème ?",
        "La chanson construit son argument autour du mot « {term7} ». Comment ce mot renforce-t-il « {theme} » ?",
        "Quelle conversation réelle sur « {theme} » manque encore dans la chanson ?",
        "Comparez la vision de « {theme} » dans la chanson avec celle de votre communauté.",
        "Quel mot d'aujourd'hui utiliseriez-vous pour lancer une conversation sur « {theme} » ? Choisissez « {term8} » ou « {term9} ».",
    ],
    "ru": [
        "Песня утверждает определённый взгляд на «{theme}». Вы согласны? Используйте слово «{term0}» в ответе.",
        "Некоторые говорят, что «{theme}» — личный вопрос. Это справедливо или слишком просто?",
        "Песня использует слово «{term6}», говоря о «{theme}». Оно помогает или смягчает аргумент?",
        "Кто выигрывает, когда «{theme}» считается нормой? Кто страдает?",
        "Подходит ли тон песни для разговора о «{theme}»? Используйте слово «{term5}».",
        "Что изменилось бы, если бы все признали, что «{theme}» — реальная проблема?",
        "Песня строит аргумент вокруг слова «{term7}». Как оно усиливает «{theme}»?",
        "Какого реального разговора о «{theme}» ещё не хватает в песне?",
        "Сравните взгляд песни на «{theme}» с взглядом вашего сообщества.",
        "Какое слово вы бы использовали, чтобы начать разговор о «{theme}»? Выберите «{term8}» или «{term9}».",
    ],
    "es": [
        "La canción defiende una visión de «{theme}». ¿Estás de acuerdo? Usa la palabra «{term0}» en tu respuesta.",
        "Algunos dicen que «{theme}» es un asunto individual. ¿Es justo o demasiado simple?",
        "La canción usa la palabra «{term6}» al hablar de «{theme}». ¿Ayuda o suaviza el argumento?",
        "¿Quién se beneficia cuando «{theme}» se trata como normal? ¿Quién sale perjudicado?",
        "¿Es el tono de la canción el adecuado para hablar de «{theme}»? Usa la palabra «{term5}».",
        "¿Qué cambiaría si todos aceptaran que «{theme}» es un problema real?",
        "La canción construye su argumento alrededor de la palabra «{term7}». ¿Cómo refuerza «{theme}»?",
        "¿Qué conversación real sobre «{theme}» falta todavía en la canción?",
        "Compara la visión de «{theme}» en la canción con la de tu comunidad.",
        "¿Qué palabra de hoy usarías para empezar una conversación sobre «{theme}»? Elige «{term8}» o «{term9}».",
    ],
    "it": [
        "La canzone difende una visione di «{theme}». Sei d'accordo? Usa la parola «{term0}» nella risposta.",
        "Alcuni dicono che «{theme}» sia una questione individuale. È giusto o troppo semplice?",
        "La canzone usa la parola «{term6}» parlando di «{theme}». Aiuta o addolcisce l'argomento?",
        "Chi trae vantaggio quando «{theme}» viene trattato come normale? Chi viene danneggiato?",
        "Il tono della canzone è adatto a parlare di «{theme}»? Usa la parola «{term5}».",
        "Cosa cambierebbe se tutti accettassero che «{theme}» è un problema reale?",
        "La canzone costruisce il suo argomento intorno alla parola «{term7}». Come rafforza «{theme}»?",
        "Quale conversazione reale su «{theme}» manca ancora nella canzone?",
        "Confronta la visione di «{theme}» nella canzone con quella della tua comunità.",
        "Quale parola di oggi useresti per iniziare una conversazione su «{theme}»? Scegli «{term8}» o «{term9}».",
    ],
    "el": [
        "Το τραγούδι υπερασπίζεται μια άποψη για το «{theme}». Συμφωνείς; Χρησιμοποίησε τη λέξη «{term0}» στην απάντησή σου.",
        "Κάποιοι λένε ότι το «{theme}» είναι ατομικό ζήτημα. Είναι δίκαιο ή πολύ απλό;",
        "Το τραγούδι χρησιμοποιεί τη λέξη «{term6}» μιλώντας για το «{theme}». Βοηθά ή μαλακώνει το επιχείρημα;",
        "Ποιος ωφελείται όταν το «{theme}» αντιμετωπίζεται ως φυσιολογικό; Ποιος βλάπτεται;",
        "Είναι ο τόνος του τραγουδιού κατάλληλος για το «{theme}»; Χρησιμοποίησε τη λέξη «{term5}».",
        "Τι θα άλλαζε αν όλοι δέχονταν ότι το «{theme}» είναι πραγματικό πρόβλημα;",
        "Το τραγούδι χτίζει το επιχείρημά του γύρω από τη λέξη «{term7}». Πώς ενισχύει το «{theme}»;",
        "Ποια πραγματική συζήτηση για το «{theme}» λείπει ακόμα από το τραγούδι;",
        "Σύγκρινε την άποψη του τραγουδιού για το «{theme}» με την άποψη της κοινότητάς σου.",
        "Ποια λέξη από τις σημερινές θα χρησιμοποιούσες για να ξεκινήσεις μια συζήτηση για το «{theme}»; Διάλεξε «{term8}» ή «{term9}».",
    ],
}

P2 = {
    "fr": [
        "Quel côté du débat vous semble le plus proche de votre expérience ?",
        "Que diriez-vous à quelqu'un qui pense que « {theme} » n'est pas important ?",
        "Quand avez-vous observé « {theme} » dans votre communauté ?",
        "Qui est le plus touché par « {theme} » ?",
        "Quel ton choisiriez-vous pour une chanson sur « {theme} » ?",
        "Que changeriez-vous personnellement à la façon dont on parle de « {theme} » ?",
        "Pourquoi les gens évitent-ils le mot « {term7} » ?",
        "Quand le mot « {term8} » vous semble-t-il utile ?",
        "Que cache le mot « {term9} » dans votre expérience ?",
        "Quelle phrase ajouteriez-vous à la chanson ?",
    ],
    "ru": [
        "Какая сторона спора ближе к вашему опыту?",
        "Что бы вы сказали человеку, который считает, что «{theme}» не важна?",
        "Когда вы наблюдали «{theme}» в своём сообществе?",
        "Кто больше всего страдает от «{theme}»?",
        "Какой тон вы бы выбрали для песни о «{theme}»?",
        "Что бы вы лично изменили в разговоре о «{theme}»?",
        "Почему люди избегают слова «{term7}»?",
        "Когда слово «{term8}» кажется вам полезным?",
        "Что скрывает слово «{term9}» в вашем опыте?",
        "Какую строку вы бы добавили в песню?",
    ],
    "es": [
        "¿Qué lado del debate se parece más a tu experiencia?",
        "¿Qué le dirías a alguien que cree que «{theme}» no es importante?",
        "¿Cuándo has observado «{theme}» en tu comunidad?",
        "¿Quién se ve más afectado por «{theme}»?",
        "¿Qué tono elegirías para una canción sobre «{theme}»?",
        "¿Qué cambiarías personalmente en la forma de hablar de «{theme}»?",
        "¿Por qué la gente evita la palabra «{term7}»?",
        "¿Cuándo te parece útil la palabra «{term8}»?",
        "¿Qué esconde la palabra «{term9}» en tu experiencia?",
        "¿Qué verso añadirías a la canción?",
    ],
    "it": [
        "Quale lato del dibattito è più vicino alla tua esperienza?",
        "Cosa diresti a chi pensa che «{theme}» non sia importante?",
        "Quando hai osservato «{theme}» nella tua comunità?",
        "Chi è più colpito da «{theme}»?",
        "Quale tono sceglieresti per una canzone su «{theme}»?",
        "Cosa cambieresti personalmente nel modo di parlare di «{theme}»?",
        "Perché le persone evitano la parola «{term7}»?",
        "Quando ti sembra utile la parola «{term8}»?",
        "Cosa nasconde la parola «{term9}» nella tua esperienza?",
        "Quale verso aggiungeresti alla canzone?",
    ],
    "el": [
        "Ποια πλευρά της συζήτησης είναι πιο κοντά στην εμπειρία σου;",
        "Τι θα έλεγες σε κάποιον που πιστεύει ότι το «{theme}» δεν είναι σημαντικό;",
        "Πότε έχεις δει το «{theme}» στην κοινότητά σου;",
        "Ποιος επηρεάζεται περισσότερο από το «{theme}»;",
        "Τι τόνο θα διάλεγες για ένα τραγούδι για το «{theme}»;",
        "Τι θα άλλαζες προσωπικά στον τρόπο που μιλάμε για το «{theme}»;",
        "Γιατί οι άνθρωποι αποφεύγουν τη λέξη «{term7}»;",
        "Πότε σου φαίνεται χρήσιμη η λέξη «{term8}»;",
        "Τι κρύβει η λέξη «{term9}» στην εμπειρία σου;",
        "Ποιον στίχο θα πρόσθετες στο τραγούδι;",
    ],
}

WARM = {
    "fr": [
        "Regardez le titre « {title} ». Qu'attendez-vous de la chanson sur « {theme} » ?",
        "La chanson est souvent décrite comme une chanson sur « {theme} ». Quelle image ou quel son attendez-vous ?",
        "Avant d'écouter, quel est votre point de vue sur « {theme} » ?",
    ],
    "ru": [
        "Посмотрите на название «{title}». Что вы ожидаете услышать о «{theme}»?",
        "Песню часто описывают как разговор о «{theme}». Какой образ или звук вы ожидаете?",
        "До прослушивания: какова ваша точка зрения на «{theme}»?",
    ],
    "es": [
        "Mira el título «{title}». ¿Qué esperas que diga la canción sobre «{theme}»?",
        "La canción suele describirse como una canción sobre «{theme}». ¿Qué imagen o sonido esperas?",
        "Antes de escuchar, ¿cuál es tu opinión sobre «{theme}»?",
    ],
    "it": [
        "Guarda il titolo «{title}». Cosa ti aspetti che dica la canzone su «{theme}»?",
        "La canzone è spesso descritta come una canzone su «{theme}». Quale immagine o suono ti aspetti?",
        "Prima di ascoltare, qual è la tua opinione su «{theme}»?",
    ],
    "el": [
        "Κοίτα τον τίτλο «{title}». Τι περιμένεις να πει το τραγούδι για το «{theme}»;",
        "Το τραγούδι συχνά περιγράφεται ως τραγούδι για το «{theme}». Ποια εικόνα ή ήχο περιμένεις;",
        "Πριν ακούσεις, ποια είναι η άποψή σου για το «{theme}»;",
    ],
}

ROUND2_HEADING = {
    "fr": "🟢 Round 2 : débat sur les thèmes et la philosophie",
    "ru": "🟢 Round 2: обсуждение тем и философии",
    "es": "🟢 Round 2: debate sobre temas y filosofía",
    "it": "🟢 Round 2: dibattito su temi e filosofia",
    "el": "🟢 Round 2: συζήτηση θεμάτων και φιλοσοφίας",
}

THEME_TRANSLATIONS = {
    "School Life & Childhood Struggles": "Школьная жизнь и детские трудности",
    "Humor, Learning & Trial and Error": "Юмор, учёба и метод проб и ошибок",
    "Preserving Emotion & Melancholy": "Сохранение эмоций и меланхолия",
    "Nostalgia & Family Warmth": "Ностальгия и семейное тепло",
    "New Beginnings & Spring Hope": "Новое начало и весенняя надежда",
    "Resilience & Inner Strength": "Стойкость и внутренняя сила",
    "Farewell, Freedom & Leaving the Past": "Прощание, свобода и уход от прошлого",
    "Passion, Devotion & Vulnerability": "Страсть, преданность и уязвимость",
    "Search for Connection & Heartbreak": "Поиск близости и разбитое сердце",
    "Transient Love & Fate": "Мимоходная любовь и судьба",
    "Urban Romance & Shared Moments": "Городской романс и общие моменты",
}

GENERIC_MARKERS = {
    "fr": [
        "comment la chanson changerait-elle si l'idée de",
        "quelle expérience personnelle liée à",
        "quel personnage ou narrateur de la chanson a le plus besoin de",
        "d'accord ou pas",
        "a-t-il le même sens dans votre culture",
        "pour construire son argument émotionnel",
    ],
    "ru": [
        "как изменилась бы песня, если бы идея",
        "какой личный опыт, связанный с",
        "какому персонажу или рассказчику песни больше всего нужен",
        "согласны или нет",
        "означает ли",
        "для построения эмоционального аргумента",
        "чтобы построить эмоциональный аргумент",
    ],
    "es": [
        "¿cómo cambiaría la canción si se eliminara la idea de",
        "¿qué experiencia personal con",
        "¿qué personaje o narrador de la canción necesita más",
        "¿de acuerdo o no?",
        "¿significa",
        "para construir su argumento emocional",
    ],
    "it": [
        "come cambierebbe la canzone se l'idea di",
        "quale esperienza personale con",
        "quale personaggio o narratore della canzone ha più bisogno di",
        "d'accordo o no",
        "significa la stessa cosa nella tua cultura",
        "per costruire il suo argomento emotivo",
    ],
    "el": [
        "πώς θα άλλαζε το τραγούδι αν αφαιρούνταν η ιδέα",
        "ποια προσωπική εμπειρία με",
        "ποιος χαρακτήρας ή αφηγητής του τραγουδιού χρειάζεται περισσότερο",
        "συμφωνείς ή διαφωνείς",
        "σημαίνει το ίδιο στην κουλτούρα",
        "για να χτίσει το συναισθηματικό του επιχείρημα",
    ],
}
GENERATED_MARKERS = {
    "fr": ["la chanson explore le thème", "comment la chanson relie-t-elle", "quel personnage est le plus touché", "quel ton la chanson adopte-t-elle", "quelle image ou quel vers rend", "la chanson emploie le mot", "comment le mot", "quel mot la chanson rend-il plus fort", "la chanson utilise «", "quel vers associeriez-vous"],
    "ru": ["песня исследует тему", "как песня связывает", "кто из персонажей больше всего затронут", "какой тон выбирает песня", "какой образ или строка делает", "в песне используется слово", "как слово", "какое слово песня делает сильнее", "песня использует «", "какую строку вы бы связали"],
    "es": ["la canción explora el tema", "¿cómo conecta la canción", "¿qué personaje se ve más afectado", "¿qué tono usa la canción", "¿qué imagen o verso hace", "la canción usa la palabra", "¿cómo ayuda la palabra", "¿qué palabra hace más fuerte", "la canción usa «", "¿qué verso asociarías"],
    "it": ["la canzone esplora il tema", "come collega la canzone", "quale personaggio è più colpito", "quale tono usa la canzone", "quale immagine o verso rende", "la canzone usa la parola", "come aiuta la parola", "quale parola rende più forte", "la canzone usa «", "quale verso assoceresti"],
    "el": ["το τραγούδι εξερευνά το θέμα", "πώς συνδέει το τραγούδι", "ποιος χαρακτήρας επηρεάζεται περισσότερο", "ποιον τόνο χρησιμοποιεί το τραγούδι", "ποια εικόνα ή στίχος κάνει", "το τραγούδι χρησιμοποιεί τη λέξη", "πώς βοηθά η λέξη", "ποια λέξη κάνει πιο δυνατό", "το τραγούδι χρησιμοποιεί «", "ποιον στίχο θα συνέδεες"],
}
ENGLISH_GENERIC = [
    "how would the song change",
    "what personal experience",
    "which character or narrator",
    "agree or disagree",
    "mean the same thing in your culture",
]

PERSONAL_LABEL = {
    "fr": "Réflexion personnelle",
    "ru": "Личный опыт",
    "es": "Reflexión personal",
    "it": "Riflessione personale",
    "el": "Προσωπική σκέψη",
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


def vocab_terms(page: str) -> list[str]:
    terms = []
    for raw in re.findall(r'<div class="vocab-word"[^>]*>(.*?)</div>', page, re.S):
        term = clean_term(text(raw).split("≠")[0].strip())
        if term:
            terms.append(term)
    return terms[:10]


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



def existing_items(section: str) -> list[tuple[str, str]]:
    pattern = re.compile(
        r'<div class="round-item">\s*<div class="round-item-main">(.*?)</div>\s*'
        r'<div class="round-item-personal">(.*?)</div>\s*</div>',
        re.S,
    )
    return [(match.group(1), re.sub(r"^\s*★\s*", "", match.group(2))) for match in pattern.finditer(section)]


def is_generic(main: str, lang: str) -> bool:
    lower = text(main).lower().replace("\\'", "'").replace("\\", "")
    return any(marker.lower() in lower for marker in GENERIC_MARKERS[lang] + GENERATED_MARKERS[lang] + ENGLISH_GENERIC)


def build_round1(existing: list[tuple[str, str]], templates: list[str], personals: list[str], values: dict[str, str], lang: str) -> str:
    kept = [pair for pair in existing if not is_generic(pair[0], lang)][:10]
    rows = [item(main, personal) for main, personal in kept]
    order = list(range(5, 10)) + list(range(0, 5))
    index = 0
    while len(rows) < 10:
        slot = order[index]
        rows.append(item(templates[slot].format(**values), personals[slot].format(**values)))
        index += 1
    return "\n".join(rows)


def build_items(templates: list[str], personals: list[str], values: dict[str, str]) -> str:
    return "\n".join(
        item(template.format(**values), personals[index].format(**values))
        for index, template in enumerate(templates)
    )


def main() -> int:
    changed = 0
    skipped = 0
    for lang in ("fr", "ru", "es", "it", "el"):
        for path in sorted((CHALLENGES / lang).glob("*/*.html")):
            if path.name == "index.html":
                continue
            page = path.read_text(encoding="utf-8")
            if 'id="discussion"' not in page:
                continue
            if MARKER in page and "--force" not in sys.argv:
                continue
            theme = parse_theme(page)
            translated = THEME_TRANSLATIONS.get(theme)
            if translated:
                page = page.replace(esc(theme), esc(translated))
                theme = translated
            terms = vocab_terms(page)
            if not theme or len(terms) < 10:
                print(f"skip {path.relative_to(ROOT)}: theme={bool(theme)} terms={len(terms)}", file=sys.stderr)
                skipped += 1
                continue
            title_match = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
            title = text(title_match.group(1)) if title_match else path.stem.replace("-", " ")
            values = {f"term{i}": esc(term) for i, term in enumerate(terms)}
            values.update({"theme": esc(theme), "title": esc(title)})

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
            page = page.replace("🟢 Round 2 — Broad Themes &amp; Philosophy Debate", ROUND2_HEADING[lang])
            if MARKER not in page:
                page = page.replace("</head>", f"{MARKER}\n</head>", 1)
            path.write_text(page, encoding="utf-8")
            changed += 1
    print(f"Rewrote {changed} localized karaoke challenge page(s); skipped {skipped}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
