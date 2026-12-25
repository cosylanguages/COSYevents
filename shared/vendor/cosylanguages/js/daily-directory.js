/**
 * COSYlanguages Daily Directory Component
 * File: js/daily-directory.js
 *
 * One shared directory of every daily surface in the COSYlanguages ecosystem. Each repository keeps its
 * daily content where it belongs; this component only links out to the page that owns it, so no
 * repository copies another's content.
 *
 * Hosts mount it with:
 *   <link rel="stylesheet" href="https://cosylanguages.github.io/COSYlanguages/css/daily-directory.css">
 *   <div data-daily-directory data-self="COSYdictionary"></div>
 *   <script src="https://cosylanguages.github.io/COSYlanguages/js/daily-directory.js" defer></script>
 *
 * `data-self` (data|practice|languages|events|tools) marks the host's own card as "You are here";
 * `data-lang` (en|fr|it|ru|el) localises the heading and the badge.
 */

(function () {
    'use strict';

    var BASE = 'https://cosylanguages.github.io/';

    // The registry that lists every daily element, its owner and its data source. The built-in
    // DESTINATIONS below stay as the offline fallback; when the registry loads it replaces them.
    var MANIFEST_URL = BASE + 'COSYtools/shared/js/daily-manifest.json';

    // Canonical homes of the ecosystem daily surfaces, grouped by the repository that owns each one.
    // This list also carries the COSYtools drills; COSYtools' own daily page lists only its four sibling
    // owners (COSYtools/shared/js/daily-feed.js DAILY_DESTINATIONS), since there it is the host itself.
    var DESTINATIONS = [
        {
            key: 'data', repo: 'COSYdictionary', icon: '▤',
            title: 'Vocabulary of the Day',
            url: BASE + 'COSYdictionary/',
            description: 'Noun, verb, adjective and idiom of the day, generated from the dictionary.',
            slots: [
                { label: 'Noun of the Day', icon: '▤' },
                { label: 'Verb of the Day', icon: '▤' },
                { label: 'Adjective of the Day', icon: '◈' },
                { label: 'Idiom of the Day', icon: '❝' }
            ]
        },
        {
            key: 'practice', repo: 'COSYpractice', icon: '❝',
            title: 'Speaking & Writing',
            url: BASE + 'COSYpractice/#daily-challenge',
            description: 'Daily speaking and writing prompts plus the rotating Daily Challenge with streaks.',
            slots: [
                { label: 'Speaking Prompt', icon: '❝' },
                { label: 'Writing Prompt', icon: '✎' },
                { label: 'Daily Challenge', icon: '★' }
            ]
        },
        {
            key: 'languages', repo: 'COSYlanguages', icon: '⊕',
            title: 'Daily Strip',
            url: BASE + 'COSYlanguages/',
            description: 'The hub daily strip: word, verb, speaking and writing prompts and a fun fact, with level filtering.',
            slots: [
                { label: 'Word & Verb', icon: '▤' },
                { label: 'Speaking & Writing', icon: '✎' },
                { label: 'Fun Fact', icon: '✧' }
            ]
        },
        {
            key: 'events', repo: 'COSYevents', icon: '✧',
            title: 'Culture & Events',
            url: BASE + 'COSYevents/',
            description: 'Daily spotlights: holiday of the day, today in science, music, and film & TV.',
            slots: [
                { label: 'Holiday of the Day', icon: '✧' },
                { label: 'Today in Science', icon: '⌕' },
                { label: 'Today in Music', icon: '♪' },
                { label: 'Today in Film & TV', icon: '▷' }
            ]
        },
        {
            key: 'tools', repo: 'COSYtools', icon: '⚒',
            title: 'Daily Drills',
            url: BASE + 'COSYtools/#daily',
            description: 'Drill today\'s verb conjugation and guess the preposition, tuned to the vocabulary of the day.',
            slots: [
                { label: 'Conjugation Drill', icon: '▤' },
                { label: 'Preposition Drill', icon: '◎' }
            ]
        }
    ];

    // The gateway does not advertise the COSYplatform tongue-twister surface.
    // The registry can still list it, so every render path drops it.
    var HIDDEN_DESTINATIONS = ['platform'];
    function isVisibleDestination(dest) {
        return HIDDEN_DESTINATIONS.indexOf(dest.key) === -1;
    }

    var I18N = {
        en: { more: 'More dailies across COSYlanguages', heading: 'Daily across the COSYlanguages ecosystem', sub: 'Every daily element stays in the repository that owns it — follow a card to read it there.', self: 'You are here', open: 'Open' },
        fr: { more: 'Plus de quotidiens dans COSYlanguages', heading: 'Le quotidien dans l\'écosystème COSYlanguages', sub: 'Chaque élément quotidien reste dans le dépôt qui le possède — suivez une carte pour le lire là-bas.', self: 'Vous êtes ici', open: 'Ouvrir' },
        de: { more: 'Mehr Tägliches in COSYlanguages', heading: 'Täglich im COSYlanguages-Ökosystem', sub: 'Jedes tägliche Element bleibt in dem Repository, dem es gehört — folgen Sie einer Karte, um es dort zu lesen.', self: 'Sie sind hier', open: 'Öffnen' },
        it: { more: 'Altri quotidiani in COSYlanguages', heading: 'Il quotidiano nell\'ecosistema COSYlanguages', sub: 'Ogni elemento quotidiano resta nel repository che lo possiede — segui una scheda per leggerlo lì.', self: 'Sei qui', open: 'Apri' },
        ru: { more: 'Ещё ежедневное в COSYlanguages', heading: 'Ежедневное в экосистеме COSYlanguages', sub: 'Каждый ежедневный элемент остаётся в своём репозитории — откройте карточку, чтобы прочитать его там.', self: 'Вы здесь', open: 'Открыть' },
        el: { more: 'Περισσότερα καθημερινά στο COSYlanguages', heading: 'Καθημερινά στο οικοσύστημα COSYlanguages', sub: 'Κάθε καθημερινό στοιχείο μένει στο αποθετήριο που το κατέχει — ακολουθήστε μια κάρτα για να το διαβάσετε εκεί.', self: 'Είστε εδώ', open: 'Άνοιγμα' },
        es: { more: "Más diarios en COSYlanguages", heading: "Lo diario en el ecosistema COSYlanguages", sub: "Cada elemento diario permanece en el repositorio que lo posee: sigue una tarjeta para leerlo allí.", self: "Estás aquí", open: "Abrir" },
        pt: { more: "Mais diários no COSYlanguages", heading: "O diário no ecossistema COSYlanguages", sub: "Cada elemento diário fica no repositório que o possui — segue um cartão para o ler lá.", self: "Estás aqui", open: "Abrir" },
        hy: { more: "Ավելի օրական բաներ COSYlanguages-ում", heading: "Օրականը COSYlanguages էկոհամակարգում", sub: "Յուրաքանչյուր օրական տարր մնում է իր տիրապետող պահոցում. հետևեք քարտին՝ այնտեղ կարդալու համար։", self: "Դուք այստեղ եք", open: "Բացել" },
        ka: { more: "მეტი ყოველდღიური COSYlanguages-ში", heading: "ყოველდღიური COSYlanguages ეკოსისტემაში", sub: "თითოეული ყოველდღიური ელემენტი რჩება მის მფლობელ რეპოზიტორში — მიჰყევით ბარათს, რომ იქ წაიკითხოთ.", self: "თქვენ აქ ხართ", open: "გახსნა" },
        tt: { more: "COSYlanguages'та күбрәк көнлек", heading: "COSYlanguages экосистемасында көнлек", sub: "Һәр көнлек элемент үзенең репозиториендә кала — уку өчен карточкага күчегез.", self: "Сез монда", open: "Ачу" },
        ba: { more: "COSYlanguages'та күберәк көндәлек", heading: "COSYlanguages экосистемаһында көндәлек", sub: "Һәр көндәлек элемент үҙенең репозиторийында ҡала — уҡыу өсөн карточкаға күсегеҙ.", self: "Һеҙ бында", open: "Асыу" },
        cv: { more: "COSYlanguages'ра ытларах кун", heading: "COSYlanguages экосистеминче кун", sub: "Кашни кун элемент хăйĕн репозиториинче юлать — вулама карточкăна кĕрĕр.", self: "Эсир кунта", open: "Уç" },
        br: { more: "Muioc'h a zeiziek e COSYlanguages", heading: "An deiziek e koskoriad COSYlanguages", sub: "Pep elfenn zeiziek a chom en e repozitor m'emañ — heuilhit ur gartenn evit he lenn eno.", self: "Emaoc'h amañ", open: "Digeriñ" },
    };

    // Card copy per owner. The registry (COSYtools daily-manifest.json) declares
    // English titles, so a translation here wins over whatever it sends.
    var CARD_I18N = {
        en: {},
        fr: {
            data: { title: 'Vocabulaire du jour', description: 'Nom, verbe, adjectif et expression du jour, générés à partir du dictionnaire.' },
            practice: { title: 'Expression orale et écrite', description: "Invites quotidiennes d'expression orale et écrite, plus le Défi du jour avec séries." },
            languages: { title: 'Bandeau quotidien', description: "Le bandeau quotidien du hub : mot, verbe, invites d'oral et d'écrit et une anecdote, avec filtre par niveau." },
            events: { title: 'Culture et événements', description: 'Projecteurs du jour : fête du jour, science, musique, cinéma et télévision.' },
            tools: { title: 'Exercices quotidiens', description: "Entraînez la conjugaison du verbe du jour et devinez la préposition, en lien avec le vocabulaire du jour." },
        },
        de: {
            data: { title: 'Wort des Tages', description: 'Substantiv, Verb, Adjektiv und Redewendung des Tages, aus dem Wörterbuch erzeugt.' },
            practice: { title: 'Sprechen und Schreiben', description: 'Tägliche Sprech- und Schreibimpulse plus die Tagesherausforderung mit Serien.' },
            languages: { title: 'Tägliche Übung', description: 'Die tägliche Übung des Hubs: Wort, Verb, Sprech- und Schreibimpulse und eine Fun Fact, mit Niveaufilter.' },
            events: { title: 'Kultur und Veranstaltungen', description: 'Tägliche Spotlights: Feiertag des Tages, Wissenschaft, Musik, Film und TV.' },
            tools: { title: 'Tägliche Übungen', description: 'Üben Sie die Konjugation des Verbs des Tages und erraten Sie die Präposition, passend zum Wort des Tages.' },
        },
        it: {
            data: { title: 'Vocabolario del giorno', description: 'Nome, verbo, aggettivo e modo di dire del giorno, generati dal dizionario.' },
            practice: { title: 'Parlato e scritto', description: 'Spunti quotidiani di speaking e writing più la Sfida del giorno con le serie.' },
            languages: { title: 'Striscia quotidiana', description: "La striscia quotidiana dell'hub: parola, verbo, spunti di speaking e writing e una curiosità, con filtro per livello." },
            events: { title: 'Cultura ed eventi', description: 'Riflettori del giorno: festa del giorno, scienza, musica, cinema e TV.' },
            tools: { title: 'Esercizi quotidiani', description: 'Esercita la coniugazione del verbo del giorno e indovina la preposizione, in linea con il vocabolario del giorno.' },
        },
        ru: {
            data: { title: 'Слово дня', description: 'Существительное, глагол, прилагательное и идиома дня — генерируются из словаря.' },
            practice: { title: 'Говорение и письмо', description: 'Ежедневные задания на говорение и письмо плюс «Вызов дня» с сериями.' },
            languages: { title: 'Дневная лента', description: 'Дневная лента хаба: слово, глагол, задания на говорение и письмо и интересный факт, с фильтром по уровню.' },
            events: { title: 'Культура и события', description: 'Ежедневные подборки: праздник дня, наука, музыка, кино и ТВ.' },
            tools: { title: 'Ежедневные упражнения', description: 'Тренируйте спряжение глагола дня и угадывайте предлог — в связке со словарём дня.' },
        },
        el: {
            data: { title: 'Λέξη της ημέρας', description: 'Ουσιαστικό, ρήμα, επίθετο και ιδιωτισμός της ημέρας, από το λεξικό.' },
            practice: { title: 'Ομιλία και γραφή', description: 'Καθημερινά θέματα ομιλίας και γραφής και η Πρόκληση της ημέρας με σερί.' },
            languages: { title: 'Καθημερινή λωρίδα', description: 'Η καθημερινή λωρίδα του κόμβου: λέξη, ρήμα, θέματα ομιλίας και γραφής και μια διασκεδαστική πληροφορία, με φίλτρο επιπέδου.' },
            events: { title: 'Πολιτισμός και εκδηλώσεις', description: 'Καθημερινά στιγμιότυπα: γιορτή της ημέρας, επιστήμη, μουσική, κινηματογράφος και τηλεόραση.' },
            tools: { title: 'Καθημερινές ασκήσεις', description: 'Εξασκηθείτε στην κλίση του ρήματος της ημέρας και μαντέψτε την πρόθεση, με βάση το λεξικό της ημέρας.' },
        },
        es: {
            data: { title: "Vocabulario del día", description: "Sustantivo, verbo, adjetivo y expresión del día, generados del diccionario." },
            practice: { title: "Expresión oral y escrita", description: "Tareas diarias de expresión oral y escrita y el Reto del día con rachas." },
            languages: { title: "Franja diaria", description: "La franja diaria del hub: palabra, verbo, tareas de oral y escrita y un dato curioso, con filtro por nivel." },
            events: { title: "Cultura y eventos", description: "Destacados del día: fiesta del día, ciencia, música, cine y televisión." },
            tools: { title: "Ejercicios diarios", description: "Practica la conjugación del verbo del día y adivina la preposición, con el vocabulario del día." },
        },
        pt: {
            data: { title: "Vocabulário do dia", description: "Nome, verbo, adjetivo e expressão do dia, gerados a partir do dicionário." },
            practice: { title: "Expressão oral e escrita", description: "Tarefas diárias de expressão oral e escrita e o Desafio do dia com sequências." },
            languages: { title: "Faixa diária", description: "A faixa diária do hub: palavra, verbo, tarefas de oral e escrita e uma curiosidade, com filtro por nível." },
            events: { title: "Cultura e eventos", description: "Destaques do dia: feriado do dia, ciência, música, cinema e televisão." },
            tools: { title: "Exercícios diários", description: "Pratica a conjugação do verbo do dia e adivinha a preposição, com o vocabulário do dia." },
        },
        hy: {
            data: { title: "Օրվա բառապաշարը", description: "Օրվա գոյականը, բայը, ածականը և դարձվածքը՝ բառարանից։" },
            practice: { title: "Խոսք և գրություն", description: "Օրական խոսքի և գրության առաջադրանքներ և Օրվա մարտահրավերը՝ շարքերով։" },
            languages: { title: "Օրական շերտ", description: "Հաբի օրական շերտը՝ բառ, բայ, խոսքի և գրության առաջադրանքներ և հետաքրքիր փաստ՝ մակարդակի զտիչով։" },
            events: { title: "Մշակույթ և իրադարձություններ", description: "Օրական լուսարձակներ՝ օրվա տոն, գիտություն, երաժշտություն, կինո և հեռուստատեսություն։" },
            tools: { title: "Օրական վարժություններ", description: "Մարզեք օրվա բայի խոնարհումը և գուշակեք նախդիրը՝ օրվա բառապաշարով։" },
        },
        ka: {
            data: { title: "დღის ლექსიკა", description: "დღის არსებითი სახელი, ზმნა, ზედსართავი და იდიომა, ლექსიკონიდან." },
            practice: { title: "საუბარი და წერა", description: "დღიური საუბრისა და წერის დავალებები და დღის გამოწვევა სერიებით." },
            languages: { title: "დღიური ზოლი", description: "ჰაბის დღიური ზოლი: სიტყვა, ზმნა, საუბრისა და წერის დავალებები და საინტერესო ფაქტი, დონის ფილტრით." },
            events: { title: "კულტურა და ღონისძიებები", description: "დღის გამორჩეულები: დღის დღესასწაული, მეცნიერება, მუსიკა, კინო და ტელევიზია." },
            tools: { title: "დღიური ვარჯიშები", description: "ივარჯიშეთ დღის ზმნის უღლებაზე და გამოიცანით წინდებული, დღის ლექსიკით." },
        },
        tt: {
            data: { title: "Көнлек сүзлек", description: "Көн исеме, фигыле, сыйфаты һәм фразеологизмы — сүзлектән." },
            practice: { title: "Сөйләү һәм язу", description: "Көнлек сөйләү һәм язу биремнәре һәм серияләр белән Көн чакыруы." },
            languages: { title: "Көнлек юл", description: "Хабның көнлек юлы: сүз, фигыль, сөйләү һәм язу биремнәре һәм кызыклы факт, дәрәҗә фильтры белән." },
            events: { title: "Мәдәният һәм вакыйгалар", description: "Көнлек яктыртулар: көн бәйрәме, фән, музыка, кино һәм телевидение." },
            tools: { title: "Көнлек күнегүләр", description: "Көн фигыленең төрләнешен күнектегез һәм бәйлекне табыгыз, көнлек сүзлек белән." },
        },
        ba: {
            data: { title: "Көндәлек һүҙлек", description: "Көн исеме, ҡылымы, сифаты һәм фразеологизмы — һүҙлектән." },
            practice: { title: "Һөйләү һәм яҙыу", description: "Көндәлек һөйләү һәм яҙыу биремдәре һәм сериялар менән Көн саҡырыуы." },
            languages: { title: "Көндәлек һыҙат", description: "Хабтың көндәлек һыҙаты: һүҙ, ҡылым, һөйләү һәм яҙыу биремдәре һәм ҡыҙыҡлы факт, кимәл фильтры менән." },
            events: { title: "Мәҙәниәт һәм ваҡиғалар", description: "Көндәлек яҡтыртыуҙар: көн байрамы, фән, музыка, кино һәм телевидение." },
            tools: { title: "Көндәлек күнегеүҙәр", description: "Көн ҡылымының төрләнешен күнектегеҙ һәм бәйләүесте табығыҙ, көндәлек һүҙлек менән." },
        },
        cv: {
            data: { title: "Кун сăмахĕ", description: "Кун япала ячĕ, глаголĕ, паллă ячĕ тата идиоми — сăмахран." },
            practice: { title: "Калаçу тата çыру", description: "Кун калаçу тата çыру ĕçĕсем тата сериллĕ Кун чĕнĕвĕ." },
            languages: { title: "Кун йĕрки", description: "Хабăн кун йĕрки: сăмах, глагол, калаçу тата çыру ĕçĕсем тата кăсăк факт, шай фильтрĕпе." },
            events: { title: "Культура тата пулăмсем", description: "Кун çутисем: кун уявĕ, ăслăлăх, мусăк, кино тата телевидени." },
            tools: { title: "Кун хăнăхăвĕсем", description: "Кун глаголĕн хисепне хăнăх тата предлога туп, кун сăмахĕпе." },
        },
        br: {
            data: { title: "Geriaoueg an deiz", description: "Anv-kadarn, verb, anv-gwan ha lavarenn an deiz, eus ar geriadur." },
            practice: { title: "Komz ha skrivañ", description: "Tremenennoù komz ha skrivañ bemdeziek ha Sfid an deiz gant steudoù." },
            languages: { title: "Bandenn an deiz", description: "Bandenn bemdeziek an hub: ger, verb, tremenennoù komz ha skrivañ hag ur fakt kurius, gant sil live." },
            events: { title: "Sevenadur ha darvoudoù", description: "Skedoù an deiz: gouel an deiz, skiant, sonerezh, sinema ha skinwel." },
            tools: { title: "Poelladennoù bemdeziek", description: "Pleustrit displegadur verb an deiz ha divinit an araogenn, gant geriadur an deiz." },
        },
    };

    // Slot chips are part of the card copy; translate them with the card.
    var SLOT_I18N = {
        de: {
            data: ["Substantiv des Tages", "Verb des Tages", "Adjektiv des Tages", "Redewendung des Tages"],
            practice: ["Sprechaufgabe", "Schreibaufgabe", "Tagesherausforderung"],
            languages: ["Wort & Verb", "Sprechen & Schreiben", "Fun Fact"],
            events: ["Feiertag des Tages", "Wissenschaft heute", "Musik heute", "Film & TV heute"],
            tools: ["Konjugationsübung", "Präpositionsübung"],
        },
        es: {
            data: ["Sustantivo del día", "Verbo del día", "Adjetivo del día", "Expresión del día"],
            practice: ["Tarea de expresión oral", "Tarea de expresión escrita", "Reto del día"],
            languages: ["Palabra y verbo", "Expresión oral y escrita", "Dato curioso"],
            events: ["Fiesta del día", "Ciencia hoy", "Música hoy", "Cine y TV hoy"],
            tools: ["Práctica de conjugación", "Práctica de preposiciones"],
        },
        pt: {
            data: ["Substantivo do dia", "Verbo do dia", "Adjetivo do dia", "Expressão do dia"],
            practice: ["Tarefa de expressão oral", "Tarefa de expressão escrita", "Desafio do dia"],
            languages: ["Palavra e verbo", "Expressão oral e escrita", "Curiosidade"],
            events: ["Feriado do dia", "Ciência hoje", "Música hoje", "Cinema e TV hoje"],
            tools: ["Prática de conjugação", "Prática de preposições"],
        },
        hy: {
            data: ["Օրվա գոյականը", "Օրվա բայը", "Օրվա ածականը", "Օրվա դարձվածքը"],
            practice: ["Խոսքի առաջադրանք", "Գրավոր առաջադրանք", "Օրվա մարտահրավեր"],
            languages: ["Բառ և բայ", "Խոսք և գրություն", "Հետաքրքիր փաստ"],
            events: ["Օրվա տոն", "Գիտությունը այսօր", "Երաժշտությունը այսօր", "Կինո և հեռուստատեսություն այսօր"],
            tools: ["Խոնարհման վարժություն", "Նախդիրների վարժություն"],
        },
        ka: {
            data: ["დღის არსებითი სახელი", "დღის ზმნა", "დღის ზედსართავი სახელი", "დღის იდიომა"],
            practice: ["საუბრის დავალება", "წერის დავალება", "დღის გამოწვევა"],
            languages: ["სიტყვა და ზმნა", "საუბარი და წერა", "საინტერესო ფაქტი"],
            events: ["დღის დღესასწაული", "მეცნიერება დღეს", "მუსიკა დღეს", "კინო და ტელევიზია დღეს"],
            tools: ["უღლების ვარჯიში", "წინდებულების ვარჯიში"],
        },
        tt: {
            data: ["Көн исеме", "Көн фигыле", "Көн сыйфаты", "Көн фразеологизмы"],
            practice: ["Сөйләү биреме", "Язу биреме", "Көн чакыруы"],
            languages: ["Сүз һәм фигыль", "Сөйләү һәм язу", "Кызыклы факт"],
            events: ["Көн бәйрәме", "Бүген фәндә", "Бүген музыкада", "Бүген кино һәм ТВ"],
            tools: ["Төрләнеш күнегүе", "Бәйлек күнегүе"],
        },
        ba: {
            data: ["Көн исеме", "Көн ҡылымы", "Көн сифаты", "Көн фразеологизмы"],
            practice: ["Һөйләү биреме", "Яҙыу биреме", "Көн саҡырыуы"],
            languages: ["Һүҙ һәм ҡылым", "Һөйләү һәм яҙыу", "Ҡыҙыҡлы факт"],
            events: ["Көн байрамы", "Бөгөн фәндә", "Бөгөн музыкала", "Бөгөн кино һәм ТВ"],
            tools: ["Төрләнеш күнегеүе", "Бәйләүес күнегеүе"],
        },
        cv: {
            data: ["Кун япала ячĕ", "Кун глаголĕ", "Кун паллă ячĕ", "Кун идиоми"],
            practice: ["Калаçу ĕçĕ", "Çыру ĕçĕ", "Кун чĕнĕвĕ"],
            languages: ["Сăмах тата глагол", "Калаçу тата çыру", "Кăсăк факт"],
            events: ["Кун уявĕ", "Паян ăслăлăхра", "Паян мусăкра", "Паян кино тата ТВ"],
            tools: ["Хисеплев хăнăхăвĕ", "Предлог хăнăхăвĕ"],
        },
        br: {
            data: ["Anv-kadarn an deiz", "Verb an deiz", "Anv-gwan an deiz", "Lavarenn an deiz"],
            practice: ["Tremenenn gomz", "Tremenenn skrivet", "Sfid an deiz"],
            languages: ["Ger ha verb", "Komz ha skrivañ", "Fakt kurius"],
            events: ["Gouel an deiz", "Skiant hiziv", "Sonerezh hiziv", "Sinema ha skinwel hiziv"],
            tools: ["Pleustradenn displegañ", "Pleustradenn araogennoù"],
        },
    };

    function slotLabels(lang, dest) {
        var table = SLOT_I18N[lang] || {};
        return table[dest.key] || dest.slots.map(function (s) { return s.label; });
    }

    function cardCopy(lang, dest) {
        var table = CARD_I18N[lang] || {};
        return table[dest.key] || {};
    }

    var instanceSeq = 0;

    function escapeHTML(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stringsFor(lang) {
        return I18N[lang] || I18N.en;
    }

    function cardHTML(dest, selfKey, t, lang) {
        var isSelf = dest.key === selfKey;
        var copy = cardCopy(lang, dest);
        var labels = slotLabels(lang, dest);
        var slotsHTML = dest.slots.map(function (s, i) {
            return '<li class="daily-directory-slot">' + escapeHTML(labels[i] || s.label) + '</li>';
        }).join('');

        var actionHTML = isSelf
            ? '<span class="daily-directory-badge" aria-current="true">✓ ' + escapeHTML(t.self) + '</span>'
            : '<a class="daily-directory-link" href="' + escapeHTML(dest.url) + '" target="_blank" rel="noopener noreferrer">' +
                escapeHTML(t.open) + ' ' + escapeHTML(dest.repo) + ' <span class="daily-directory-ext" aria-hidden="true">↗</span></a>';

        return '<article class="daily-directory-card' + (isSelf ? ' is-self' : '') + '">' +
            '<h3 class="daily-directory-card-title">' + escapeHTML(copy.title || dest.title) + '</h3>' +
            '<p class="daily-directory-repo">' + escapeHTML(dest.repo) + '</p>' +
            '<p class="daily-directory-desc">' + escapeHTML(copy.description || dest.description) + '</p>' +
            '<ul class="daily-directory-slots">' + slotsHTML + '</ul>' +
            actionHTML +
        '</article>';
    }

    // Compact form for embedding under another daily surface (the hub strip): one line of chips
    // linking to the other owners. Hover or focus a chip to see what that owner publishes each day.
    function compactHTML(selfKey, t, lang, exclude) {
        var hidden = exclude || [];
        var chips = DESTINATIONS.filter(function (d) {
            return d.key !== selfKey && hidden.indexOf(d.key) === -1 && isVisibleDestination(d);
        }).map(function (d) {
            var tip = slotLabels(lang, d).join(' · ');
            var copy = cardCopy(lang, d);
            return '<a class="daily-directory-chip" href="' + escapeHTML(d.url) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHTML(tip) + '">' +
                escapeHTML(copy.title || d.title) +
                ' <span class="daily-directory-ext" aria-hidden="true">↗</span></a>';
        }).join('');
        return '<nav class="daily-directory daily-directory--compact" aria-label="' + escapeHTML(t.more) + '">' +
            '<span class="daily-directory-more">' + escapeHTML(t.more) + '</span>' + chips + '</nav>';
    }

    var rendered = [];

    function render(host) {
        if (rendered.indexOf(host) === -1) rendered.push(host);
        var selfKey = (host.getAttribute('data-self') || '').trim();
        var lang = (host.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2);
        var t = stringsFor(lang);
        if (host.getAttribute('data-compact') === 'true') {
            var exclude = (host.getAttribute('data-exclude') || '').split(',')
                .map(function (key) { return key.trim(); })
                .filter(Boolean);
            host.innerHTML = compactHTML(selfKey, t, lang, exclude);
            return;
        }
        var titleId = 'daily-directory-title-' + (++instanceSeq);

        host.innerHTML =
            '<section class="daily-directory" aria-labelledby="' + titleId + '">' +
                '<header class="daily-directory-header">' +
                    '<h2 class="daily-directory-title" id="' + titleId + '">' + escapeHTML(t.heading) + '</h2>' +
                    '<p class="daily-directory-sub">' + escapeHTML(t.sub) + '</p>' +
                '</header>' +
                '<div class="daily-directory-grid">' +
                    DESTINATIONS.filter(isVisibleDestination).map(function (d) { return cardHTML(d, selfKey, t, lang); }).join('') +
                '</div>' +
            '</section>';
    }

    // Host cards from the registry, with each slot resolved to the element it names.
    function hostsFromManifest(manifest) {
        if (!manifest || !Array.isArray(manifest.directory) || !manifest.directory.length) return null;
        var byId = {};
        (manifest.elements || []).forEach(function (el) { byId[el.id] = el; });
        return manifest.directory.filter(function (host) { return HIDDEN_DESTINATIONS.indexOf(host.key) === -1; }).map(function (host) {
            return {
                key: host.key,
                repo: host.repo,
                icon: host.icon,
                title: host.title,
                url: host.url,
                description: host.description,
                slots: (host.slots || []).map(function (id) {
                    var el = byId[id];
                    return { label: el ? el.title : id, icon: el ? el.icon : '' };
                })
            };
        });
    }

    function adoptManifest() {
        if (typeof fetch !== 'function') return;
        fetch(MANIFEST_URL)
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (manifest) {
                var hosts = hostsFromManifest(manifest);
                if (!hosts) return;
                DESTINATIONS = hosts;
                Array.prototype.forEach.call(document.querySelectorAll('[data-daily-directory]'), function (el) {
                    el.__dailyDirectoryRendered = false;
                });
                initAll();
            })
            .catch(function () { /* keep the built-in list */ });
    }

    // The heading and the cards follow the interface language, which the engine
    // resolves asynchronously: without this the first paint keeps the English
    // labels it read before the dictionary arrived.
    function relabel() {
        rendered.forEach(function (host) {
            if (!host || host.isConnected === false) return;
            if (host.getAttribute('data-lang')) return;
            render(host);
        });
    }

    // cosyI18nReady fires after the first dictionary load, cosyLanguageChanged on
    // every later switch; the directory is painted at DOMContentLoaded, before either.
    document.addEventListener('cosyI18nReady', relabel);
    document.addEventListener('cosyLanguageChanged', relabel);

    function initAll() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-daily-directory]'), function (el) {
            if (!el.__dailyDirectoryRendered) {
                render(el);
                el.__dailyDirectoryRendered = true;
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            initAll();
            adoptManifest();
        });
    } else {
        initAll();
        adoptManifest();
    }

    window.COSY_DailyDirectory = {
        DESTINATIONS: DESTINATIONS,
        hostsFromManifest: hostsFromManifest,
        render: render,
        renderCompact: function (host) { host.setAttribute('data-compact', 'true'); render(host); host.__dailyDirectoryRendered = true; },
        destinations: function () {
            return DESTINATIONS.filter(isVisibleDestination).map(function (d) {
                return {
                    key: d.key, repo: d.repo, title: d.title, icon: d.icon, url: d.url,
                    description: d.description,
                    slots: d.slots.map(function (s) { return { label: s.label, icon: s.icon }; })
                };
            });
        }
    };
})();
