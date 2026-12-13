/* COSYevents session nav — lightweight, replaces the heavy COSYlanguages ui.js shell.
   Builds a clean header matching the hub aesthetic, and provides an interactive
   Slide Deck Presentation system for all session pages. */
(function () {
  'use strict';

  // Inline session handlers (round toggles) expect this global.
  if (!window.COSY) {
    window.COSY = {
      toggleRound: function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var body = el.querySelector('.round-body');
        var toggle = el.querySelector('.round-toggle');
        if (!body) return;
        var open = body.style.display !== 'none';
        body.style.display = open ? 'none' : 'block';
        if (toggle) toggle.textContent = open ? '▼' : '▲';
      },
      toggleBlock: function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var body = el.querySelector('.round-body, .mistake-body');
        var toggle = el.querySelector('.round-toggle, .mistake-toggle');
        if (!body) return;
        var open = body.style.display !== 'none';
        body.style.display = open ? 'none' : 'block';
        if (toggle) toggle.textContent = open ? '▼' : '▲';
      },

      // The grammar drills wire these four names into inline onclick handlers,
      // and nothing ever defined them: every chip, gap and Check button on the
      // wonder decks was inert. A chip is picked, then tapped into a gap; the
      // gap remembers what it accepted through data-answer.
      selectGrammarChip: function (chip) {
        if (!chip) return;
        var chips = document.querySelectorAll('.grammar-tap-chip.selected, .grammar-chip.selected');
        for (var i = 0; i < chips.length; i++) {
          if (chips[i] === chip) continue;
          chips[i].classList.remove('selected');
          chips[i].setAttribute('aria-pressed', 'false');
        }
        var on = chip.classList.toggle('selected');
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
        cosySelectedChip = on ? chip : null;
      },

      placeGrammarChip: function (gap) {
        if (!gap) return;
        if (!cosySelectedChip) {
          cosyAnnounce(t('grammar_pick_first'));
          return;
        }
        var word = (cosySelectedChip.textContent || '').trim();
        gap.textContent = word;
        gap.classList.add('filled');
        gap.classList.remove('correct', 'incorrect');
        gap.setAttribute('aria-label', word);
        cosyAnnounce(word);
        cosySelectedChip.classList.remove('selected');
        cosySelectedChip.setAttribute('aria-pressed', 'false');
        cosySelectedChip = null;
      },

      verifyGrammarGame: function (btn) {
        var scope = (btn && btn.closest && btn.closest('.grammar-interactive-game')) || document;
        var gaps = scope.querySelectorAll('.grammar-gap');
        var right = 0;
        for (var i = 0; i < gaps.length; i++) {
          var gap = gaps[i];
          var want = (gap.getAttribute('data-answer') || '').trim();
          var got = (gap.textContent || '').trim();
          var filled = got && got !== '_____';
          var ok = filled && got === want;
          gap.classList.toggle('correct', ok);
          gap.classList.toggle('incorrect', filled && !ok);
          if (ok) right++;
        }
        cosyAnnounce(t('grammar_score')
          .replace('{right}', String(right))
          .replace('{total}', String(gaps.length)));
      },

      resetGrammarGame: function (btn) {
        var scope = (btn && btn.closest && btn.closest('.grammar-interactive-game')) || document;
        var gaps = scope.querySelectorAll('.grammar-gap');
        for (var i = 0; i < gaps.length; i++) {
          gaps[i].textContent = '_____';
          gaps[i].className = gaps[i].className.replace(/\s*(filled|correct|incorrect)/g, '');
          gaps[i].removeAttribute('aria-label');
        }
        var chips = scope.querySelectorAll('.grammar-tap-chip.selected');
        for (var j = 0; j < chips.length; j++) {
          chips[j].classList.remove('selected');
          chips[j].setAttribute('aria-pressed', 'false');
        }
        cosySelectedChip = null;
        cosyAnnounce(t('grammar_reset'));
      }
    };
  }

  var cosySelectedChip = null;

  function cosyAnnounce(message) {
    if (!message) return;
    var live = document.getElementById('cosy-grammar-status');
    if (!live) {
      live = document.createElement('p');
      live.id = 'cosy-grammar-status';
      live.className = 'sr-only';
      live.setAttribute('aria-live', 'polite');
      document.body.appendChild(live);
    }
    live.textContent = message;
  }

  function cosyWireGrammar() {
    var gaps = document.querySelectorAll('.grammar-gap');
    for (var i = 0; i < gaps.length; i++) {
      if (!gaps[i].hasAttribute('tabindex')) gaps[i].setAttribute('tabindex', '0');
      if (!gaps[i].hasAttribute('role')) gaps[i].setAttribute('role', 'button');
    }
    var chips = document.querySelectorAll('.grammar-tap-chip, .grammar-chip');
    for (var j = 0; j < chips.length; j++) {
      if (!chips[j].hasAttribute('role')) chips[j].setAttribute('role', 'button');
      if (!chips[j].hasAttribute('tabindex')) chips[j].setAttribute('tabindex', '0');
      chips[j].setAttribute('aria-pressed', 'false');
    }
  }

  // Chips and gaps are spans, so Enter and Space have to be forwarded to the
  // click handler the markup already carries.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    var el = e.target;
    if (!el || !el.classList) return;
    if (el.classList.contains('grammar-tap-chip') || el.classList.contains('grammar-chip') ||
        el.classList.contains('grammar-gap')) {
      e.preventDefault();
      el.click();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cosyWireGrammar);
  } else {
    cosyWireGrammar();
  }

  function rootPrefix() {
    var me = document.currentScript;
    var src = me && me.getAttribute('src');
    if (!src) {
      var scripts = document.scripts;
      for (var i = scripts.length - 1; i >= 0; i--) {
        var s = scripts[i].getAttribute('src') || '';
        if (s.indexOf('cosyevents-session.js') !== -1) { src = s; break; }
      }
    }
    if (!src) return '../../';
    src = src.split('?')[0].split('#')[0];
    return src.replace('shared/js/cosyevents-session.js', '');
  }

  var root = rootPrefix();

  // Background music inside speaking clubs, and on any page after the visitor
  // has started it. club-music.js moves into the persistent player shell, so a
  // normal link navigation inside that shell does not silence the audio.
  (function loadClubMusic() {
    var clubPath = /speaking-clubs|i-couldnt-help-but-wonder|keeping-up-with-science|lets-celebrate|the-greatest-quotes|mind-matters|my-life-with-without|debatable-relatable|if-you-were|long-reads|premium-events\/clubs\//.test(window.location.pathname);
    var playing = false;
    try { playing = window.sessionStorage.getItem('cosy_wonder_music_playing') === 'true'; } catch (e) {}
    if (!clubPath && !playing) return;
    if (window.COSYClubMusic || document.querySelector('script[data-cosy-club-music]')) return;
    var s = document.createElement('script');
    s.setAttribute('src', root + 'shared/js/club-music.js?v=20261212-5');
    s.setAttribute('data-cosy-club-music', '');
    document.head.appendChild(s);
  })();

  // Inject favicon, apple-touch-icon, manifest, and theme-color into head if missing
  (function injectHeadAssets() {
    if (!document.querySelector('link[rel="icon"]')) {
      var fav = document.createElement('link');
      fav.rel = 'icon';
      fav.type = 'image/png';
      fav.sizes = '32x32';
      fav.href = root + 'shared/assets/favicon-32.png';
      document.head.appendChild(fav);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      var appleFav = document.createElement('link');
      appleFav.rel = 'apple-touch-icon';
      appleFav.href = root + 'shared/assets/apple-touch-icon.png';
      document.head.appendChild(appleFav);
    }
    if (!document.querySelector('link[rel="manifest"]')) {
      var manifest = document.createElement('link');
      manifest.rel = 'manifest';
      manifest.href = root + 'manifest.json';
      document.head.appendChild(manifest);
    }
    if (!document.querySelector('meta[name="theme-color"]')) {
      var themeMeta = document.createElement('meta');
      themeMeta.name = 'theme-color';
      themeMeta.content = '#087a80';
      document.head.appendChild(themeMeta);
    }
  })();

  // Dynamically ensure the language and auth scripts are available.
  if (!window.CosyLang && !document.querySelector('script[src*="cosyevents-lang.js"]')) {
    var langScript = document.createElement('script');
    langScript.src = root + 'shared/js/cosyevents-lang.js?v=20261211-6';
    langScript.defer = true;
    document.head.appendChild(langScript);
  }
  if (!window.CosyAuth && !document.querySelector('script[src*="cosy-auth.js"]')) {
    var authScript = document.createElement('script');
    authScript.src = root + 'shared/js/cosy-auth.js?v=20261211-1';
    authScript.defer = true;
    document.head.appendChild(authScript);
  }
  if (!window.AuthSSO && !document.querySelector('script[src*="auth-sso.js"]')) {
    var ssoScript = document.createElement('script');
    ssoScript.src = root + 'shared/js/auth-sso.js';
    ssoScript.defer = true;
    document.head.appendChild(ssoScript);
  }

  var DICTIONARY = {
    en: {
      grammar_pick_first: "Pick a word chip first, then tap a gap.",
      grammar_score: "Correct answers: {right} of {total}.",
      grammar_reset: "Board cleared.",
      clubs: 'Clubs',
      group_speaking: 'Speaking Clubs',
      in_english: '(in English)',
      group_nights: 'Nights & Games',
      all_speaking: 'All Speaking Clubs',
      long_reads_strand: 'Long Reads (English)',
      cinema_nights: 'Cinema Nights',
      karaoke_nights: 'Karaoke Nights',
      game_evenings: 'Game Evenings',
      special_nights: 'Special Nights',
      overview: 'Overview',
      vocabulary: 'Vocabulary',
      slides_btn: 'Slides',
      slides_title: 'Slide Presentation Mode',
      scroll_btn: 'Scroll',
      scroll_title: 'Scroll View Mode',
      call_view_btn: 'Call view',
      exit_call_btn: 'Exit call view',
      call_view_title: 'Leave room for the video-call camera boxes and show one slide at a time',
      prev_btn: '← Previous',
      next_btn: 'Next →',
      fullscreen_btn: 'Fullscreen',
      fullscreen_title: 'Fullscreen Mode',
      slide_counter_prefix: 'Slide',
      slide_counter_of: 'of',
      gated_notes_title: "Facilitator's Notes",
      gated_rec_title: 'Session Recording',
      gated_default_title: 'Exclusive Session Content',
      gated_desc: 'Access to facilitator notes and session recordings is reserved for enrolled students and teachers.',
      gated_btn: 'Register / Login via COSYlanguages ',
      access_gate_title: 'Log in to continue',
      access_gate_body: 'This preview is free. Log in to open the discussion rounds and speaking tasks.',
      access_login_btn: 'Log in',
      access_locked: 'Locked',
      poll_option: 'Option',
      poll_votes: 'votes',
      access_preview_end: 'Preview ends here',
      privacy_text: 'Privacy &amp; legal notice',
      ecosystem_note_part: 'Part of the',
      ecosystem_note_explore: 'Explore',
      lesson_converted: 'A self-study version is available on COSYplatform &rarr;',
      lesson_planned: '◷ A self-study version of this session is coming soon.',
      nav_languages: 'Languages ',
      nav_practice: 'Free Practice ',
      nav_events: 'Events ',
      nav_games: 'Games ',
      today_wheel: 'Today\'s wheel',
      clubs_panel_label: 'Event categories',
      deck_controls_label: 'Presentation controls',
      browse_all: ' All sessions',
      footer_fb_p: 'Your friendly corner to master new languages and connect with the world. ',
      footer_h5_courses: 'Courses',
      footer_h5_explore: 'Explore',
      footer_h5_project: 'Project',
      footer_h5_contact: 'Contact',
      course_general: 'General Course ',
      course_spoken: 'Spoken Course ',
      course_exam: 'Exam Preparation ',
      course_travelling: 'Travelling Course ✈︎',
      course_professional: 'Professional Course ',
      course_relocation: 'Relocation Course ',
      footer_privacy: 'Privacy &amp; Safety ',
      footer_copy: '© 2026 COSYlanguages: All rights reserved',
      fab_label: 'Phrases',
      drawer_title: 'Speaking toolkit and sentence frames',
      drawer_close: 'Close the toolkit',
      copied_label: 'Copied to the clipboard',
      copy_blocked_label: 'Copying is blocked by the browser',
      group_agree: 'Agreeing and adding a point',
      group_disagree: 'Disagreeing with tact',
      group_time: 'Buying time and asking back',
      frame_agree_1: 'I completely agree, because...',
      frame_agree_2: 'That makes total sense, especially when...',
      frame_agree_3: 'Building on what you just said...',
      frame_disagree_1: 'I see your point, but on the other hand...',
      frame_disagree_2: 'That is one way to look at it, however...',
      frame_disagree_3: 'I am not entirely convinced that...',
      frame_time_1: 'That is a fascinating question. Let me think...',
      frame_time_2: 'What led you to that conclusion?',
      frame_time_3: 'Could you give a concrete example?',
    },
    fr: {
      grammar_pick_first: "Choisissez d’abord une étiquette, puis touchez un blanc.",
      grammar_score: "Bonnes réponses : {right} sur {total}.",
      grammar_reset: "Tableau réinitialisé.",
      clubs: 'Clubs',
      group_speaking: 'Clubs de conversation',
      in_english: '(en anglais)',
      group_nights: 'Soirées et jeux',
      all_speaking: 'Tous les clubs de conversation',
      long_reads_strand: 'Lectures longues (anglais)',
      cinema_nights: 'Soirées cinéma',
      karaoke_nights: 'Soirées karaoké',
      game_evenings: 'Soirées jeux',
      special_nights: 'Soirées spéciales',
      overview: 'Aperçu',
      vocabulary: 'Vocabulaire',
      slides_btn: 'Diapositives',
      slides_title: 'Mode présentation par diapositives',
      scroll_btn: 'Défilement',
      scroll_title: 'Mode vue défilante',
      call_view_btn: 'Vue appel',
      exit_call_btn: 'Quitter la vue appel',
      call_view_title: 'Laisser de la place aux caméras de l’appel et afficher une diapositive à la fois',
      prev_btn: '← Précédent',
      next_btn: 'Suivant →',
      fullscreen_btn: 'Plein écran',
      fullscreen_title: 'Mode plein écran',
      slide_counter_prefix: 'Diapositive',
      slide_counter_of: 'sur',
      gated_notes_title: 'Notes de l’animateur',
      gated_rec_title: 'Enregistrement de la session',
      gated_default_title: 'Contenu réservé de la session',
      gated_desc: 'L’accès aux notes de l’animateur et aux enregistrements est réservé aux élèves inscrits et aux enseignants.',
      gated_btn: 'S’inscrire / Se connecter via COSYlanguages ',
      access_gate_title: 'Connectez-vous pour continuer',
      access_gate_body: 'Cet aperçu est gratuit. Connectez-vous pour ouvrir les discussions et les tâches orales.',
      access_login_btn: 'Se connecter',
      access_locked: 'Verrouillé',
      poll_option: 'Option',
      poll_votes: 'votes',
      access_preview_end: 'L’aperçu s’arrête ici',
      privacy_text: 'Politique de confidentialité &amp; mentions légales',
      ecosystem_note_part: 'Fait partie de l’écosystème',
      ecosystem_note_explore: 'Explorer',
      lesson_converted: 'Une version en autonomie est disponible sur COSYplatform &rarr;',
      lesson_planned: '◷ Une version en autonomie de cette session arrive bientôt.',
      nav_languages: 'Langues ',
      nav_practice: 'Pratique libre ',
      nav_events: 'Événements ',
      nav_games: 'Jeux ',
      today_wheel: 'La roue du jour',
      clubs_panel_label: 'Catégories d’événements',
      deck_controls_label: 'Commandes de présentation',
      browse_all: ' Toutes les séances',
      footer_fb_p: 'Votre coin sympa pour maîtriser de nouvelles langues et vous ouvrir au monde. ',
      footer_h5_courses: 'Cours',
      footer_h5_explore: 'Explorer',
      footer_h5_project: 'Projet',
      footer_h5_contact: 'Contact',
      course_general: 'Cours général ',
      course_spoken: 'Cours oral ',
      course_exam: 'Préparation aux examens ',
      course_travelling: 'Cours pour voyager ✈︎',
      course_professional: 'Cours professionnel ',
      course_relocation: 'Cours pour s’expatrier ',
      footer_privacy: 'Confidentialité et sécurité ',
      footer_copy: '© 2026 COSYlanguages : Tous droits réservés',
      fab_label: 'Formules',
      drawer_title: 'Boîte à outils de conversation',
      drawer_close: 'Fermer la boîte à outils',
      copied_label: 'Copié dans le presse-papiers',
      copy_blocked_label: 'Le navigateur bloque la copie',
      group_agree: 'Être d\'accord et ajouter une idée',
      group_disagree: 'Être en désaccord avec tact',
      group_time: 'Gagner du temps et relancer',
      frame_agree_1: 'Je suis tout à fait d\'accord, parce que…',
      frame_agree_2: 'C\'est tout à fait logique, surtout quand…',
      frame_agree_3: 'Pour rebondir sur ce que vous venez de dire…',
      frame_disagree_1: 'Je vois ce que vous voulez dire, mais d\'un autre côté…',
      frame_disagree_2: 'C\'est une façon de voir les choses, cependant…',
      frame_disagree_3: 'Je ne suis pas entièrement convaincu que…',
      frame_time_1: 'C\'est une question passionnante. Laissez-moi réfléchir…',
      frame_time_2: 'Qu’est-ce qui vous a amené à cette conclusion ?',
      frame_time_3: 'Pourriez-vous donner un exemple concret ?',
    },
    it: {
      grammar_pick_first: "Scegli prima una parola, poi tocca uno spazio.",
      grammar_score: "Risposte corrette: {right} su {total}.",
      grammar_reset: "Tabella azzerata.",
      clubs: 'Club',
      group_speaking: 'Club di conversazione',
      in_english: '(in inglese)',
      group_nights: 'Serate e giochi',
      all_speaking: 'Tutti i club di conversazione',
      long_reads_strand: 'Letture lunghe (inglese)',
      cinema_nights: 'Serate Cinema',
      karaoke_nights: 'Serate Karaoke',
      game_evenings: 'Serate Giochi',
      special_nights: 'Serate speciali',
      overview: 'Panoramica',
      vocabulary: 'Vocabolario',
      slides_btn: 'Diapositive',
      slides_title: 'Modalità presentazione diapositive',
      scroll_btn: 'Scorrimento',
      scroll_title: 'Modalità vista a scorrimento',
      call_view_btn: 'Vista chiamata',
      exit_call_btn: 'Esci dalla vista chiamata',
      call_view_title: 'Lascia spazio alle videocamere della chiamata e mostra una diapositiva alla volta',
      prev_btn: '← Precedente',
      next_btn: 'Successivo →',
      fullscreen_btn: 'Schermo intero',
      fullscreen_title: 'Modalità schermo intero',
      slide_counter_prefix: 'Diapositiva',
      slide_counter_of: 'di',
      gated_notes_title: 'Note del facilitatore',
      gated_rec_title: 'Registrazione della sessione',
      gated_default_title: 'Contenuto esclusivo della sessione',
      gated_desc: 'L’accesso alle note del facilitatore e alle registrazioni è riservato agli studenti iscritti e agli insegnanti.',
      gated_btn: 'Registrati / Accedi via COSYlanguages ',
      access_gate_title: 'Accedi per continuare',
      access_gate_body: 'Questa anteprima è gratuita. Accedi per aprire le discussioni e le attività orali.',
      access_login_btn: 'Accedi',
      access_locked: 'Bloccato',
      poll_option: 'Opzione',
      poll_votes: 'voti',
      access_preview_end: 'L’anteprima finisce qui',
      privacy_text: 'Informativa sulla privacy &amp; note legali',
      ecosystem_note_part: 'Parte dell’ecosistema',
      ecosystem_note_explore: 'Esplora',
      lesson_converted: 'Una versione in autoapprendimento è disponibile su COSYplatform &rarr;',
      lesson_planned: '◷ Una versione in autoapprendimento di questa sessione arriverà presto.',
      nav_languages: 'Lingue ',
      nav_practice: 'Pratica libera ',
      nav_events: 'Eventi ',
      nav_games: 'Giochi ',
      today_wheel: 'La ruota del giorno',
      clubs_panel_label: 'Categorie di eventi',
      deck_controls_label: 'Controlli della presentazione',
      browse_all: ' Tutte le sessioni',
      footer_fb_p: 'Il tuo angolo accogliente per padroneggiare nuove lingue e connetterti con il mondo. ',
      footer_h5_courses: 'Corsi',
      footer_h5_explore: 'Esplora',
      footer_h5_project: 'Progetto',
      footer_h5_contact: 'Contatti',
      course_general: 'Corso generale ',
      course_spoken: 'Corso orale ',
      course_exam: 'Preparazione esami ',
      course_travelling: 'Corso per viaggiare ✈︎',
      course_professional: 'Corso professionale ',
      course_relocation: 'Corso per il trasferimento ',
      footer_privacy: 'Privacy e sicurezza ',
      footer_copy: '© 2026 COSYlanguages: Tutti i diritti riservati',
      fab_label: 'Frasi',
      drawer_title: 'Kit di conversazione',
      drawer_close: 'Chiudi il kit',
      copied_label: 'Copiato negli appunti',
      copy_blocked_label: 'Il browser blocca la copia',
      group_agree: 'Essere d\'accordo e aggiungere un\'idea',
      group_disagree: 'Disaccordo con tatto',
      group_time: 'Prendere tempo e rilanciare',
      frame_agree_1: 'Sono completamente d\'accordo, perché…',
      frame_agree_2: 'Ha molto senso, soprattutto quando…',
      frame_agree_3: 'Riprendendo quello che hai appena detto…',
      frame_disagree_1: 'Capisco il tuo punto di vista, ma d\'altra parte…',
      frame_disagree_2: 'È un modo di vedere le cose, però…',
      frame_disagree_3: 'Non sono del tutto convinto che…',
      frame_time_1: 'È una domanda interessante. Fammi riflettere…',
      frame_time_2: 'Cosa ti ha portato a questa conclusione?',
      frame_time_3: 'Potresti fare un esempio concreto?',
    },
    es: {
      grammar_pick_first: "Elige primero una palabra y luego toca un hueco.",
      grammar_score: "Respuestas correctas: {right} de {total}.",
      grammar_reset: "Tablero reiniciado.",
      clubs: 'Clubes',
      group_speaking: 'Clubes de conversación',
      in_english: '(en inglés)',
      group_nights: 'Noches y juegos',
      all_speaking: 'Todos los clubes de conversación',
      long_reads_strand: 'Lecturas largas (inglés)',
      cinema_nights: 'Noches de cine',
      karaoke_nights: 'Noches de karaoke',
      game_evenings: 'Noches de juegos',
      special_nights: 'Noches especiales',
      overview: 'Resumen',
      vocabulary: 'Vocabulario',
      slides_btn: 'Diapositivas',
      slides_title: 'Modo presentación de diapositivas',
      scroll_btn: 'Desplazar',
      scroll_title: 'Modo de vista con desplazamiento',
      call_view_btn: 'Vista llamada',
      exit_call_btn: 'Salir de la vista llamada',
      call_view_title: 'Deja espacio para las cámaras de la videollamada y muestra una diapositiva a la vez',
      prev_btn: '← Anterior',
      next_btn: 'Siguiente →',
      fullscreen_btn: 'Pantalla completa',
      fullscreen_title: 'Modo de pantalla completa',
      slide_counter_prefix: 'Diapositiva',
      slide_counter_of: 'de',
      gated_notes_title: 'Notas del facilitador',
      gated_rec_title: 'Grabación de la sesión',
      gated_default_title: 'Contenido exclusivo de la sesión',
      gated_desc: 'El acceso a las notas del facilitador y a las grabaciones está reservado a estudiantes matriculados y docentes.',
      gated_btn: 'Registrarse / Iniciar sesión con COSYlanguages ',
      access_gate_title: 'Inicia sesión para continuar',
      access_gate_body: 'Esta vista previa es gratuita. Inicia sesión para abrir las conversaciones y las tareas orales.',
      access_login_btn: 'Iniciar sesión',
      access_locked: 'Bloqueado',
      poll_option: 'Opción',
      poll_votes: 'votos',
      access_preview_end: 'La vista previa termina aquí',
      privacy_text: 'Política de privacidad y aviso legal',
      ecosystem_note_part: 'Forma parte del ecosistema',
      ecosystem_note_explore: 'Explorar',
      lesson_converted: 'Una versión de autoestudio está disponible en COSYplatform &rarr;',
      lesson_planned: '◷ Una versión de autoestudio de esta sesión llegará pronto.',
      nav_languages: 'Idiomas ',
      nav_practice: 'Práctica libre ',
      nav_events: 'Eventos ',
      nav_games: 'Juegos ',
      today_wheel: 'La ruleta del día',
      clubs_panel_label: 'Categorías de eventos',
      deck_controls_label: 'Controles de la presentación',
      browse_all: ' Todas las sesiones',
      footer_fb_p: 'Tu rincón acogedor para dominar nuevos idiomas y conectar con el mundo. ',
      footer_h5_courses: 'Cursos',
      footer_h5_explore: 'Explorar',
      footer_h5_project: 'Proyecto',
      footer_h5_contact: 'Contacto',
      course_general: 'Curso general ',
      course_spoken: 'Curso oral ',
      course_exam: 'Preparación de exámenes ',
      course_travelling: 'Curso para viajar ✈︎',
      course_professional: 'Curso profesional ',
      course_relocation: 'Curso para la reubicación ',
      footer_privacy: 'Privacidad y seguridad ',
      footer_copy: '© 2026 COSYlanguages: Todos los derechos reservados',
      fab_label: 'Frases',
      drawer_title: 'Kit de conversación',
      drawer_close: 'Cerrar el kit',
      copied_label: 'Copiado al portapapeles',
      copy_blocked_label: 'El navegador bloquea la copia',
      group_agree: 'Estar de acuerdo y añadir una idea',
      group_disagree: 'Desacuerdo con tacto',
      group_time: 'Ganar tiempo y preguntar de vuelta',
      frame_agree_1: 'Estoy totalmente de acuerdo, porque…',
      frame_agree_2: 'Tiene todo el sentido, sobre todo cuando…',
      frame_agree_3: 'Siguiendo lo que acabas de decir…',
      frame_disagree_1: 'Entiendo tu punto, pero por otro lado…',
      frame_disagree_2: 'Es una forma de verlo, sin embargo…',
      frame_disagree_3: 'No estoy del todo convencido de que…',
      frame_time_1: 'Es una pregunta interesante. Déjame pensar…',
      frame_time_2: '¿Qué te llevó a esa conclusión?',
      frame_time_3: '¿Podrías dar un ejemplo concreto?',
    },
    ru: {
      grammar_pick_first: "Сначала выберите слово, затем нажмите на пропуск.",
      grammar_score: "Верных ответов: {right} из {total}.",
      grammar_reset: "Доска очищена.",
      clubs: 'Клубы',
      group_speaking: 'Разговорные клубы',
      in_english: '(на английском)',
      group_nights: 'Вечера и игры',
      all_speaking: 'Все разговорные клубы',
      long_reads_strand: 'Долгие чтения (на английском)',
      cinema_nights: 'Киновечера',
      karaoke_nights: 'Караоке-вечера',
      game_evenings: 'Игровые вечера',
      special_nights: 'Особые вечера',
      overview: 'Обзор',
      vocabulary: 'Словарь',
      slides_btn: 'Слайды',
      slides_title: 'Режим презентации слайдов',
      scroll_btn: 'Прокрутка',
      scroll_title: 'Режим непрерывного просмотра',
      call_view_btn: 'Режим звонка',
      exit_call_btn: 'Выйти из режима звонка',
      call_view_title: 'Оставьте место для камер видеозвонка и показывайте по одному слайду',
      prev_btn: '← Назад',
      next_btn: 'Вперед →',
      fullscreen_btn: 'Полноэкранный режим',
      fullscreen_title: 'Полноэкранный режим',
      slide_counter_prefix: 'Слайд',
      slide_counter_of: 'из',
      gated_notes_title: 'Заметки ведущего',
      gated_rec_title: 'Запись сессии',
      gated_default_title: 'Эксклюзивный контент сессии',
      gated_desc: 'Доступ к заметкам ведущего и записям сессий ограничен зачисленными студентами и преподавателями.',
      gated_btn: 'Зарегистрироваться / Войти через COSYlanguages ',
      access_gate_title: 'Войдите, чтобы продолжить',
      access_gate_body: 'Этот предварительный просмотр бесплатный. Войдите, чтобы открыть обсуждения и разговорные задания.',
      access_login_btn: 'Войти',
      access_locked: 'Закрыто',
      poll_option: 'Вариант',
      poll_votes: 'голосов',
      access_preview_end: 'Предпросмотр заканчивается здесь',
      privacy_text: 'Политика конфиденциальности и правовая информация',
      ecosystem_note_part: 'Часть экосистемы',
      ecosystem_note_explore: 'Исследовать',
      lesson_converted: 'Версия для самостоятельной работы доступна на COSYplatform &rarr;',
      lesson_planned: '◷ Скоро появится версия этой сессии для самостоятельной работы.',
      nav_languages: 'Языки ',
      nav_practice: 'Свободная практика ',
      nav_events: 'Мероприятия ',
      nav_games: 'Игры ',
      today_wheel: 'Колесо дня',
      clubs_panel_label: 'Категории мероприятий',
      deck_controls_label: 'Управление презентацией',
      browse_all: ' Все занятия',
      footer_fb_p: 'Уютное место, где вы осваиваете новые языки и открываете мир. ',
      footer_h5_courses: 'Курсы',
      footer_h5_explore: 'Разделы',
      footer_h5_project: 'Проект',
      footer_h5_contact: 'Контакты',
      course_general: 'Общий курс ',
      course_spoken: 'Разговорный курс ',
      course_exam: 'Подготовка к экзаменам ',
      course_travelling: 'Курс для путешествий ✈︎',
      course_professional: 'Профессиональный курс ',
      course_relocation: 'Курс для релокации ',
      footer_privacy: 'Конфиденциальность и безопасность ',
      footer_copy: '© 2026 COSYlanguages: Все права защищены',
      fab_label: 'Фразы',
      drawer_title: 'Разговорные фразы',
      drawer_close: 'Закрыть панель',
      copied_label: 'Скопировано в буфер обмена',
      copy_blocked_label: 'Браузер блокирует копирование',
      group_agree: 'Согласие и добавление мысли',
      group_disagree: 'Вежливое несогласие',
      group_time: 'Выиграть время и задать встречный вопрос',
      frame_agree_1: 'Я полностью согласен(-на), потому что…',
      frame_agree_2: 'Это совершенно логично, особенно когда…',
      frame_agree_3: 'Развивая вашу мысль…',
      frame_disagree_1: 'Понимаю вашу точку зрения, но с другой стороны…',
      frame_disagree_2: 'Это один из возможных взглядов, однако…',
      frame_disagree_3: 'Я не совсем уверен(-а), что…',
      frame_time_1: 'Очень интересный вопрос. Дайте подумать…',
      frame_time_2: 'Что привело вас к такому выводу?',
      frame_time_3: 'Можете привести конкретный пример?',
    },
    el: {
      grammar_pick_first: "Διάλεξε πρώτα μια λέξη και μετά πάτησε ένα κενό.",
      grammar_score: "Σωστές απαντήσεις: {right} από {total}.",
      grammar_reset: "Ο πίνακας καθαρίστηκε.",
      clubs: 'Λέσχες',
      group_speaking: 'Λέσχες συζήτησης',
      in_english: '(στα αγγλικά)',
      group_nights: 'Βραδιές και παιχνίδια',
      all_speaking: 'Όλες οι λέσχες συζήτησης',
      long_reads_strand: 'Μεγάλες αναγνώσεις (στα αγγλικά)',
      cinema_nights: 'Βραδιές κινηματογράφου',
      karaoke_nights: 'Βραδιές καραόκε',
      game_evenings: 'Βραδιές παιχνιδιών',
      special_nights: 'Ειδικές βραδιές',
      overview: 'Επισκόπηση',
      vocabulary: 'Λεξιλόγιο',
      slides_btn: 'Διαφάνειες',
      slides_title: 'Λειτουργία παρουσίασης διαφανειών',
      scroll_btn: 'Κύλιση',
      scroll_title: 'Λειτουργία προβολής κύλισης',
      call_view_btn: 'Προβολή κλήσης',
      exit_call_btn: 'Έξοδος από την προβολή κλήσης',
      call_view_title: 'Αφήστε χώρο για τις κάμερες της βιντεοκλήσης και δείξτε μία διαφάνεια κάθε φορά',
      prev_btn: '← Προηγούμενο',
      next_btn: 'Επόμενο →',
      fullscreen_btn: 'Πλήρης οθόνη',
      fullscreen_title: 'Λειτουργία πλήρους οθόνης',
      slide_counter_prefix: 'Διαφάνεια',
      slide_counter_of: 'από',
      gated_notes_title: 'Σημειώσεις συντονιστή',
      gated_rec_title: 'Βιντεοσκόπηση συνεδρίας',
      gated_default_title: 'Αποκλειστικό περιεχόμενο συνεδρίας',
      gated_desc: 'Η πρόσβαση στις σημειώσεις συντονιστή και στις εγγραφές προορίζεται αποκλειστικά για εγγεγραμμένους μαθητές και καθηγητές.',
      gated_btn: 'Εγγραφή / Σύνδεση μέσω COSYlanguages ',
      access_gate_title: 'Συνδεθείτε για να συνεχίσετε',
      access_gate_body: 'Αυτή η προεπισκόπηση είναι δωρεάν. Συνδεθείτε για να ανοίξετε τις συζητήσεις και τις προφορικές εργασίες.',
      access_login_btn: 'Σύνδεση',
      access_locked: 'Κλειδωμένο',
      poll_option: 'Επιλογή',
      poll_votes: 'ψήφοι',
      access_preview_end: 'Η προεπισκόπηση τελειώνει εδώ',
      privacy_text: 'Πολιτική απορρήτου &amp; νομική σημείωση',
      ecosystem_note_part: 'Μέρος του οικοσυστήματος',
      ecosystem_note_explore: 'Εξερευνήστε',
      lesson_converted: 'Μια έκδοση αυτομελέτης είναι διαθέσιμη στο COSYplatform &rarr;',
      lesson_planned: '◷ Μια έκδοση αυτομελέτης αυτής της συνεδρίας έρχεται σύντομα.',
      nav_languages: 'Γλώσσες ',
      nav_practice: 'Ελεύθερη εξάσκηση ',
      nav_events: 'Εκδηλώσεις ',
      nav_games: 'Παιχνίδια ',
      today_wheel: 'Ο τροχός της ημέρας',
      clubs_panel_label: 'Κατηγορίες εκδηλώσεων',
      deck_controls_label: 'Στοιχεία ελέγχου της παρουσίασης',
      browse_all: ' Όλες οι συνεδρίες',
      footer_fb_p: 'Η φιλική σας γωνιά για να κατακτήσετε νέες γλώσσες και να συνδεθείτε με τον κόσμο. ',
      footer_h5_courses: 'Μαθήματα',
      footer_h5_explore: 'Εξερεύνηση',
      footer_h5_project: 'Έργο',
      footer_h5_contact: 'Επικοινωνία',
      course_general: 'Γενικό μάθημα ',
      course_spoken: 'Μάθημα προφορικού λόγου ',
      course_exam: 'Προετοιμασία εξετάσεων ',
      course_travelling: 'Μάθημα για ταξίδια ✈︎',
      course_professional: 'Επαγγελματικό μάθημα ',
      course_relocation: 'Μάθημα για μετεγκατάσταση ',
      footer_privacy: 'Απόρρητο και ασφάλεια ',
      footer_copy: '© 2026 COSYlanguages: Με την επιφύλαξη παντός δικαιώματος',
      fab_label: 'Φράσεις',
      drawer_title: 'Εργαλειοθήκη συζήτησης',
      drawer_close: 'Κλείσιμο εργαλειοθήκης',
      copied_label: 'Αντιγράφηκε στο πρόχειρο',
      copy_blocked_label: 'Το πρόγραμμα περιήγησης μπλοκάρει την αντιγραφή',
      group_agree: 'Συμφωνία και προσθήκη ιδέας',
      group_disagree: 'Ευγενική διαφωνία',
      group_time: 'Κερδίζοντας χρόνο και ρωτώντας πίσω',
      frame_agree_1: 'Συμφωνώ απόλυτα, γιατί…',
      frame_agree_2: 'Βγάζει απόλυτο νόημα, ειδικά όταν…',
      frame_agree_3: 'Συνεχίζοντας αυτό που μόλις είπες…',
      frame_disagree_1: 'Καταλαβαίνω την άποψή σου, αλλά από την άλλη…',
      frame_disagree_2: 'Είναι ένας τρόπος να το δεις, ωστόσο…',
      frame_disagree_3: 'Δεν είμαι απόλυτα πεπεισμένος ότι…',
      frame_time_1: 'Είναι πολύ ενδιαφέρουσα ερώτηση. Άφησέ με να σκεφτώ…',
      frame_time_2: 'Τι σε οδήγησε σε αυτό το συμπέρασμα;',
      frame_time_3: 'Μπορείς να δώσεις ένα συγκεκριμένο παράδειγμα;',
    }
  };

  function getPageLang() {
    var htmlLang = document.documentElement.getAttribute('lang') || 'en';
    htmlLang = htmlLang.toLowerCase().substring(0, 2);
    if (['en', 'fr', 'it', 'ru', 'el', 'es'].indexOf(htmlLang) !== -1) {
      return htmlLang;
    }
    var currentPath = window.location.pathname;
    if (window.CosyLang && window.CosyLang.detectPageLang) {
      return window.CosyLang.detectPageLang(currentPath);
    }
    if (currentPath.indexOf('/fr/') !== -1) return 'fr';
    if (currentPath.indexOf('/ru/') !== -1) return 'ru';
    if (currentPath.indexOf('/it/') !== -1) return 'it';
    if (currentPath.indexOf('/el/') !== -1) return 'el';
    if (currentPath.indexOf('/es/') !== -1) return 'es';
    return 'en';
  }

  function t(key) {
    var lang = getPageLang();
    var dict = DICTIONARY[lang] || DICTIONARY.en;
    return dict[key] || DICTIONARY.en[key] || '';
  }

  // The static footer carries data-translate-key attributes so the chrome can
  // follow the page language without shipping five copies of the markup.
  // English pages need nothing; elsewhere every tagged element is rewritten.
  function translateStatic() {
    var lang = getPageLang();
    if (!lang || lang === 'en') return;
    var els = document.querySelectorAll('[data-translate-key]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-translate-key');
      var value = t(key);
      if (value) els[i].innerHTML = value;
    }
  }

  var clubGroups = [
    {
      label: t('group_speaking'),
      links: [
        [t('all_speaking'), 'speaking-clubs.html'],
        ['Basic Speaking Club', 'basic-speaking-club.html'],
        ['A2 Speaking Club', 'a2-speaking-club.html'],
        ['B1–B2 Speaking Club', 'b1-b2-speaking-club.html'],
        ['C1–C2 Speaking Club', 'c1-c2-speaking-club.html'],
        ['Mind Matters', 'mind-matters.html'],
        ['The Greatest Quotes', 'the-greatest-quotes.html'],
        ["I Couldn't Help But Wonder", 'i-couldnt-help-but-wonder.html'],
        ['Debatable & Relatable', 'debatable-relatable.html'],
        ['Keeping Up with Science', 'keeping-up-with-science.html'],
        ["Let's Celebrate", 'lets-celebrate.html'],
        ['My Life With & Without', 'my-life-with-without.html'],
        ['If You Were', 'if-you-were.html'],
        [t('long_reads_strand'), 'long-reads.html', 'en'],
      ],
    },
    {
      label: t('group_nights'),
      links: [
        [t('cinema_nights'), 'cinema-club.html', 'en'],
        [t('karaoke_nights'), 'karaoke-club.html', 'en'],
        [t('game_evenings'), 'game-evenings.html', 'en'],
        [t('special_nights'), 'special-events/index.html'],
      ],
    },
  ];

  var nav = document.getElementById('cosy-nav');
  if (nav) {
    var pageLang = getPageLang();
    var clubsLabel = t('clubs');
    var browseHref = pageLang === 'en' ? root + 'browse.html' : root + pageLang + '/browse.html';
    // The brand is the ecosystem trigger only where the strip is actually mounted.
    var ecoTrigger = document.querySelector('[data-ecosystem-strip]') ? ' data-ecosystem-trigger' : '';

    var html =
      // A second <header> is a duplicate banner landmark; this bar is navigation.
      '<nav class="ce-session-nav" aria-label="' + pageLang.toUpperCase() + ' session navigation">' +
        '<a class="ce-nav-brand"' + ecoTrigger + ' href="' + root + 'index.html">' +
          '<img src="' + root + 'shared/images/logo-96.png" alt="COSYlanguages logo" />' +
          '<span>COSYevents</span>' +
        '</a>' +
        '<div class="ce-clubs-disclosure">' +
          '<button class="ce-clubs-btn" type="button" aria-expanded="false" aria-controls="ce-clubs-panel">' +
            '<span>' + clubsLabel + '</span> <span class="ce-clubs-arrow">▾</span>' +
          '</button>' +
          '<div id="ce-clubs-panel" class="ce-clubs-panel" role="region" aria-label="' + t('clubs_panel_label') + '" hidden>' +
            '<div class="ce-clubs-grid">' +
              '<a class="ce-club-link ce-club-link-today" href="' + root + 'today.html">' + t('today_wheel') + '</a>' +
              '<a class="ce-club-link" href="' + browseHref + '">' + t('browse_all') + '</a>' +
              clubGroups.map(function (group) {
                return '<div class="ce-clubs-group">' + group.label + '</div>' +
                  group.links.map(function (c) {
                    var targetRel = c[1];
                    if (c[1] === 'special-events/index.html' && pageLang !== 'en') {
                      targetRel = pageLang + '/special-events/index.html';
                    } else if (c[2] !== 'en' && window.CosyLang && window.CosyLang.equivalentPath) {
                      var eq = window.CosyLang.equivalentPath(pageLang, targetRel, window.CosyLang.state ? window.CosyLang.state.manifest : null, window.CosyLang.state ? window.CosyLang.state.aliases : null);
                      if (eq) targetRel = eq;
                    }
                    var hreflang = c[2] ? ' hreflang="' + c[2] + '"' : '';
                    var noLocalize = c[2] === 'en' ? ' data-no-localize' : '';
                    var badge = c[2] === 'en' && pageLang !== 'en'
                      ? '<span class="ce-lang-badge" aria-hidden="true">EN</span><span class="ce-sr-only">' + t('in_english') + '</span>'
                      : '';
                    return '<a class="ce-club-link" href="' + root + targetRel + '"' + hreflang + noLocalize + '>' + c[0] + badge + '</a>';
                  }).join('');
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ce-nav-right">' +
          '<div class="ce-nav-right-account" data-cosy-account></div>' +
          '<div class="ce-nav-right-switcher" data-ce-lang-switcher></div>' +
        '</div>' +
      '</nav>';

    nav.innerHTML = html;

    // Disclosure Panel logic
    var clubsBtn = nav.querySelector('.ce-clubs-btn');
    var clubsPanel = nav.querySelector('#ce-clubs-panel');

    function openClubsPanel() {
      if (!clubsPanel || !clubsBtn) return;
      clubsBtn.setAttribute('aria-expanded', 'true');
      clubsPanel.hidden = false;
      clubsPanel.classList.add('open');
      var firstLink = clubsPanel.querySelector('a');
      if (firstLink) {
        firstLink.focus();
      }
    }

    function closeClubsPanel() {
      if (!clubsPanel || !clubsBtn) return;
      if (clubsBtn.getAttribute('aria-expanded') === 'false') return;
      clubsBtn.setAttribute('aria-expanded', 'false');
      clubsPanel.hidden = true;
      clubsPanel.classList.remove('open');
      clubsBtn.focus();
    }

    if (clubsBtn && clubsPanel) {
      clubsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var expanded = clubsBtn.getAttribute('aria-expanded') === 'true';
        if (expanded) {
          closeClubsPanel();
        } else {
          openClubsPanel();
        }
      });

      document.addEventListener('click', function (e) {
        if (!nav.contains(e.target)) {
          closeClubsPanel();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeClubsPanel();
        }
      });
    }
  }

  // Lesson Conversion Banner logic
  function renderConversionBanner(eventData) {
    if (!eventData || !eventData.conversionStatus) return;
    var status = eventData.conversionStatus;
    if (status !== 'converted' && status !== 'planned') return;

    var container = document.querySelector('.content-container') ||
                    document.querySelector('main') ||
                    document.body;
    if (!container) return;

    var banner = document.createElement('div');
    banner.className = 'ce-conversion-banner';
    banner.style.cssText = 'background: var(--cosy-color-honey-pale, #fff8e7); border: 1.5px solid var(--cosy-color-amber, #945e05); border-radius: 12px; padding: 0.9rem 1.25rem; margin: 1rem 0 1.5rem 0; font-size: 0.92rem; color: var(--cosy-color-amber-dark, #7d4d03); display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; box-shadow: 0 2px 8px rgba(0,0,0,0.05); font-family: var(--cosy-font-sans, sans-serif);';

    var textSpan = document.createElement('span');
    textSpan.style.cssText = 'font-weight: 600; flex: 1; min-width: 200px;';

    if (status === 'converted') {
      var linkUrl = eventData.convertedLessonUrl || '#';
      textSpan.innerHTML = t('lesson_converted') + ' <a href="' + linkUrl + '" target="_blank" rel="noopener" style="color: var(--cosy-color-amber-dark, #7d4d03); text-decoration: underline; font-weight: 700;">' + linkUrl + '</a>';
    } else if (status === 'planned') {
      textSpan.innerHTML = t('lesson_planned');
    }

    banner.appendChild(textSpan);

    var hero = document.querySelector('.session-hero') || document.querySelector('header');
    if (hero && hero.nextSibling) {
      hero.parentNode.insertBefore(banner, hero.nextSibling);
    } else {
      container.insertBefore(banner, container.firstChild);
    }
  }

  function checkEventConversion() {
    var eventsPath = root + 'shared/calendar-data/events.json';
    fetch(eventsPath)
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (events) {
        if (!events || !Array.isArray(events)) return;
        var currentPath = window.location.pathname;
        var matchedEvent = events.find(function (evt) {
          if (!evt.materials) return false;
          try {
            var urlObj = new URL(evt.materials);
            return urlObj.pathname.endsWith(currentPath.split('/').slice(-2).join('/')) ||
                   currentPath.endsWith(urlObj.pathname.split('/').slice(-2).join('/'));
          } catch (e) {
            return evt.materials.indexOf(currentPath) !== -1 || currentPath.indexOf(evt.materials) !== -1;
          }
        });

        if (matchedEvent) {
          renderConversionBanner(matchedEvent);
        }
      })
      .catch(function () {});
  }

  /* ──────────────────────────────────────────────────────────────
     INTERACTIVE SLIDE DECK PRESENTATION SYSTEM
     Converts session sections/rounds into step-by-step slides.
     ────────────────────────────────────────────────────────────── */
  function initSlideDeck() {
    var container = document.querySelector('.session-container') ||
                    document.querySelector('.content-container') ||
                    document.querySelector('.session-grid') ||
                    document.querySelector('main');
    if (!container) return;

    var slides = [];

    // Check Strategy A: explicit .session-section elements, or the round cards
    // used by the speaking-club decks. Both are already one section per page.
    var explicitSections = container.querySelectorAll('.session-section');
    var cardSections = document.querySelector('.session-hero') ?
      container.querySelectorAll('.card-grid > .card') : [];
    if (explicitSections.length > 1 || cardSections.length > 1) {
      var sectionList = explicitSections.length > 1 ? explicitSections : cardSections;
      sectionList.forEach(function (el, idx) {
        var h = el.querySelector('h1, h2, h3, h4');
        var title = h ? h.textContent.trim() : (t('slide_counter_prefix') + ' ' + (idx + 1));
        slides.push({
          element: el,
          title: title
        });
      });
    } else {
      // Check Strategy B: standard COSYevents sessions with rounds / vocabulary / meta
      var roundBlocks = Array.from(container.querySelectorAll('.round-block, .mistake-block'));
      var vocabSection = container.querySelector('#vocabulary, .vocab-grid-10');
      // On song decks the vocabulary block is itself a round block, which is already a
      // slide; counting it twice added an empty "Vocabulary" slide.
      if (vocabSection && vocabSection.closest('.round-block, .mistake-block')) vocabSection = null;

      // Group 0: Overview (meta grid, debate duel box, snapshot, intro text)
      var metaGrid = container.querySelector('.session-meta-grid, .debate-duel-box, .theme-box, .perspective-mirror-box, .science-journal-box, .life-ledger-box, .mind-profile-box, .wonder-column-box');
      if (metaGrid) {
        var overviewChildren = [];
        var overviewWrapper = document.createElement('div');
        overviewWrapper.className = 'ce-slide-overview-wrapper';

        var stopsAt = vocabSection || (roundBlocks.length > 0 ? roundBlocks[0] : null);
        var current = container.firstElementChild;
        // Stop at the container that holds the first round too: taking it into the
        // overview made every round slide a child of a hidden wrapper, so slides 2+
        // rendered blank.
        while (current && current !== stopsAt && !(stopsAt && current.contains(stopsAt))) {
          var next = current.nextElementSibling;
          if (!current.classList.contains('cosy-breadcrumbs') &&
              !current.classList.contains('back-link') &&
              !current.classList.contains('section-title') &&
              current.tagName !== 'NAV') {
            overviewChildren.push(current);
          }
          current = next;
        }

        if (overviewChildren.length > 0) {
          overviewChildren[0].parentNode.insertBefore(overviewWrapper, overviewChildren[0]);
          overviewChildren.forEach(function (child) {
            overviewWrapper.appendChild(child);
          });
          // The overview slide has no heading of its own, so a heading-order jump lands on the
          // footer. Name the slide for screen readers without adding anything visible.
          var overviewHeading = document.createElement('h2');
          overviewHeading.className = 'sr-only';
          overviewHeading.textContent = t('overview');
          overviewWrapper.insertBefore(overviewHeading, overviewWrapper.firstChild);
          slides.push({
            element: overviewWrapper,
            title: t('overview')
          });
        }
      }

      // Group 1: Vocabulary
      if (vocabSection) {
        var vocabTitle = t('vocabulary');
        var parentSection = vocabSection.closest('section');
        var vocabSlideElem = parentSection || vocabSection;
        slides.push({
          element: vocabSlideElem,
          title: vocabTitle
        });
      }

      // Group 2..N: Round blocks and mistake blocks
      if (roundBlocks.length > 0) {
        roundBlocks.forEach(function (rb) {
          var headerSpan = rb.querySelector('.round-header span, .mistake-header span');
          var titleText = headerSpan ? headerSpan.textContent.trim() : 'Round';
          slides.push({
            element: rb,
            title: titleText
          });
        });
      }
    }

    // A malformed page can leave a captured block outside the document, or nest one
    // round inside another (an unclosed div). Either way a tab for it opens on nothing,
    // because its ancestor slide is hidden; the block still shows with its parent.
    var capturedSlides = slides;
    slides = slides.filter(function (s) {
      if (!s.element || !s.element.isConnected) return false;
      return !capturedSlides.some(function (other) {
        return other !== s && other.element && other.element.contains(s.element);
      });
    });

    if (slides.length === 0) return;

    // The vocabulary slide is the free preview: it is the preparation page a
    // student needs before the session. Every other slide needs a signed-in
    // account. Pages without a vocabulary slide still get one free slide so the
    // deck is not a blank wall.
    var hasVocabularySlide = slides.some(function (s) {
      return s.title === t('vocabulary') || !!s.element.querySelector('.vocab-grid, .vocab-grid-10');
    });
    slides.forEach(function (s, idx) {
      s.free = s.title === t('vocabulary') || s.title === t('overview') ||
               !!s.element.querySelector('.vocab-grid, .vocab-grid-10') ||
               (!hasVocabularySlide && idx === 0);
    });

    if (slides.length === 1 && slides[0].free) return;

    // Blocks that sit between rounds without being round blocks (the science
    // evaluation box, the final-challenge box) were never hidden, so they showed on
    // every slide and their h4 skipped the round's hidden h3. They belong to the
    // round above them.
    var slideElements = slides.map(function (s) { return s.element; });
    slides.forEach(function (slide) {
      var sibling = slide.element.nextElementSibling;
      while (sibling && slideElements.indexOf(sibling) === -1) {
        var wrapsSlide = slideElements.some(function (el) { return el !== sibling && sibling.contains(el); });
        if (sibling.nodeType === 1 && !wrapsSlide &&
            sibling.tagName !== 'NAV' && sibling.tagName !== 'SCRIPT' &&
            sibling.tagName !== 'STYLE' && sibling.tagName !== 'LINK' &&
            !sibling.classList.contains('cosy-breadcrumbs') &&
            !sibling.classList.contains('back-link') &&
            !sibling.classList.contains('section-title')) {
          (slide.extras = slide.extras || []).push(sibling);
        }
        sibling = sibling.nextElementSibling;
      }
    });

    // Tag slides with classes
    slides.forEach(function (item, idx) {
      item.element.classList.add('ce-slide-item');
      item.element.setAttribute('data-slide-index', idx);
    });

    // Create Slide Navigation Controls Container
    var deckControls = document.createElement('div');
    deckControls.className = 'ce-slide-deck-bar';
    // Sits between the hero and <main>, so without a landmark its controls
    // float loose on the page for a screen reader.
    deckControls.setAttribute('role', 'region');
    deckControls.setAttribute('aria-label', t('deck_controls_label'));

    var currentSlideIndex = 0;
    // Readers land on the full session, not on one slide with the rest hidden.
    // The slide view stays available from the deck bar.
    var callView = false;
    try { callView = window.localStorage.getItem('cosy.callView') === '1'; } catch (e) {}
    var isSlideMode = callView;

    var tabPillsHtml = slides.map(function (s, idx) {
      // Pill labels stay short: the index is already in its own chip, and a
      // "Round 1 — " prefix or a colon subtitle only pushes the row to wrap.
      var shortTitle = s.title.replace(/^[0-9\.\s:]+/, '').trim();
      shortTitle = shortTitle.replace(/^[^\p{L}\p{N}]+/u, '');
      shortTitle = shortTitle.replace(/^Round\s+\d+\s*(?:[—–-]|:)\s*/i, '');
      shortTitle = shortTitle.split(/\s+[—–-]\s+/)[0];
      shortTitle = shortTitle.split(/\s*[:+]\s*/)[0].trim();
      shortTitle = shortTitle.replace(/^Real-life\s+/i, '').replace(/^Outro\s*&\s*/i, '');
      if (shortTitle) shortTitle = shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1);
      if (!shortTitle) shortTitle = s.title.trim();
      if (shortTitle.length > 25) shortTitle = shortTitle.substring(0, 22) + '...';
      return '<button type="button" class="ce-slide-tab ' + (idx === 0 ? 'active' : '') + '" data-slide-goto="' + idx + '">' +
               '<span class="ce-tab-num">' + (idx + 1) + '</span> ' + shortTitle +
             '</button>';
    }).join('');

    deckControls.innerHTML =
      '<div class="ce-slide-deck-header">' +
        '<div class="ce-slide-tabs-scroll">' +
          '<div class="ce-slide-tabs">' + tabPillsHtml + '</div>' +
        '</div>' +
        '<div class="ce-slide-view-actions">' +
          '<div class="ce-slide-mode-toggle">' +
            '<button type="button" class="ce-view-btn ce-btn-slides" title="' + t('slides_title') + '">' + t('slides_btn') + '</button>' +
            '<button type="button" class="ce-view-btn ce-btn-scroll active" title="' + t('scroll_title') + '">' + t('scroll_btn') + '</button>' +
          '</div>' +
          '<button type="button" class="ce-call-view-btn" aria-pressed="false" title="' + t('call_view_title') + '">' + t('call_view_btn') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ce-slide-progress-track">' +
        '<div class="ce-slide-progress-fill" style="width: ' + Math.round(1 / slides.length * 100) + '%;"></div>' +
      '</div>' +
      '<div class="ce-slide-deck-footer">' +
        '<button type="button" class="ce-slide-nav-btn ce-prev-btn" disabled>' + t('prev_btn') + '</button>' +
        '<span class="ce-slide-counter" aria-live="polite">' + t('slide_counter_prefix') + ' <strong class="ce-curr-num">1</strong> ' + t('slide_counter_of') + ' ' + slides.length + '</span>' +
        '<button type="button" class="ce-slide-nav-btn ce-next-btn">' + t('next_btn') + '</button>' +
        '<button type="button" class="ce-slide-fs-btn" title="' + t('fullscreen_title') + '">' + t('fullscreen_btn') + '</button>' +
      '</div>';

    // Insert controls above the container (or right below hero)
    var insertTarget = document.querySelector('.session-hero') || container;
    if (insertTarget.classList.contains('session-hero') && insertTarget.nextSibling) {
      insertTarget.parentNode.insertBefore(deckControls, insertTarget.nextSibling);
    } else {
      container.parentNode.insertBefore(deckControls, container);
    }

    var bodyElem = document.body;
    bodyElem.classList.add('ce-slide-deck-present');

    var tabs = deckControls.querySelectorAll('.ce-slide-tab');
    var tabsScroll = deckControls.querySelector('.ce-slide-tabs-scroll');

    function updateTabScrollState() {
      if (!tabsScroll) return;
      var max = tabsScroll.scrollWidth - tabsScroll.clientWidth;
      tabsScroll.classList.toggle('is-scrollable', max > 2);
      tabsScroll.classList.toggle('is-at-start', tabsScroll.scrollLeft <= 2);
      tabsScroll.classList.toggle('is-at-end', max <= 2 || tabsScroll.scrollLeft >= max - 2);
    }
    tabsScroll.addEventListener('scroll', updateTabScrollState, { passive: true });
    window.addEventListener('resize', updateTabScrollState);
    window.setTimeout(updateTabScrollState, 300);

    var prevBtn = deckControls.querySelector('.ce-prev-btn');
    var nextBtn = deckControls.querySelector('.ce-next-btn');
    var counter = deckControls.querySelector('.ce-slide-counter');
    var progressFill = deckControls.querySelector('.ce-slide-progress-fill');
    var slidesBtn = deckControls.querySelector('.ce-btn-slides');
    var scrollBtn = deckControls.querySelector('.ce-btn-scroll');
    var callBtn = deckControls.querySelector('.ce-call-view-btn');
    var fsBtn = deckControls.querySelector('.ce-slide-fs-btn');

    function applyCallView() {
      bodyElem.classList.toggle('ce-call-view', callView);
      if (callBtn) {
        callBtn.setAttribute('aria-pressed', callView ? 'true' : 'false');
        callBtn.textContent = callView ? t('exit_call_btn') : t('call_view_btn');
        callBtn.title = t('call_view_title');
      }
      if (callView) {
        isSlideMode = true;
        slidesBtn.classList.add('active');
        scrollBtn.classList.remove('active');
      }
      updateSlideDisplay();
      updateTabScrollState();
    }

    if (callBtn) {
      callBtn.addEventListener('click', function () {
        callView = !callView;
        try { window.localStorage.setItem('cosy.callView', callView ? '1' : '0'); } catch (e) {}
        if (!callView) {
          isSlideMode = false;
          scrollBtn.classList.add('active');
          slidesBtn.classList.remove('active');
        }
        applyCallView();
        deckControls.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    var hasLockedSlides = slides.some(function (s) { return !s.free; });
    var accessUnlocked = !!(window.CosyAuth && window.CosyAuth.getSession && window.CosyAuth.getSession());
    var accessGateActive = false;
    var accessGate = null;

    function getLoginUrl() {
      var base = '../../';
      if (window.CosyAuth && window.CosyAuth._state && window.CosyAuth._state.baseUrl) {
        base = window.CosyAuth._state.baseUrl;
      } else {
        var scripts = document.querySelectorAll('script[src]');
        for (var i = 0; i < scripts.length; i++) {
          var src = scripts[i].getAttribute('src') || '';
          var idx = src.indexOf('shared/js/');
          if (idx !== -1) { base = src.substring(0, idx); break; }
        }
      }
      var next = window.location.pathname + window.location.search + window.location.hash;
      return base + 'login.html?v=20261125-1&next=' + encodeURIComponent(next);
    }

    function buildAccessGate() {
      if (!hasLockedSlides) return;
      accessGate = document.createElement('div');
      accessGate.className = 'ce-access-gate';
      accessGate.setAttribute('role', 'region');
      accessGate.setAttribute('aria-label', t('access_gate_title'));
      accessGate.setAttribute('tabindex', '-1');

      var title = document.createElement('p');
      title.className = 'ce-access-gate-title';
      title.textContent = t('access_gate_title');

      var body = document.createElement('p');
      body.className = 'ce-access-gate-body';
      body.textContent = t('access_gate_body');

      var login = document.createElement('a');
      login.className = 'ce-access-login-btn';
      login.href = getLoginUrl();
      login.textContent = t('access_login_btn');

      accessGate.appendChild(title);
      accessGate.appendChild(body);
      accessGate.appendChild(login);

      var firstLocked = slides.filter(function (s) { return !s.free; })[0];
      if (firstLocked && firstLocked.element.parentNode) {
        firstLocked.element.parentNode.insertBefore(accessGate, firstLocked.element);
      } else {
        container.appendChild(accessGate);
      }
    }

    function applyAccessVisibility() {
      if (!accessGate) return;
      var locked = !accessUnlocked;
      bodyElem.classList.toggle('ce-access-locked', locked);
      bodyElem.classList.toggle('ce-access-gate-active', locked && accessGateActive);

      slides.forEach(function (s) {
        var hide = locked && (!s.free || accessGateActive);
        s.element.classList.toggle('ce-access-hidden', hide);
        (s.extras || []).forEach(function (extra) {
          extra.classList.toggle('ce-access-hidden', hide);
        });
      });

      if (locked && accessGateActive) {
        accessGate.hidden = false;
      } else if (locked && !isSlideMode) {
        accessGate.hidden = false;
      } else {
        accessGate.hidden = true;
      }

      tabs.forEach(function (tab, idx) {
        var lockedTab = locked && !slides[idx].free;
        tab.classList.toggle('ce-access-tab-locked', lockedTab);
        tab.setAttribute('aria-disabled', lockedTab ? 'true' : 'false');
        var lock = tab.querySelector('.ce-tab-lock');
        if (lockedTab && !lock) {
          lock = document.createElement('span');
          lock.className = 'ce-tab-lock';
          lock.textContent = '';
          lock.setAttribute('role', 'img');
          lock.setAttribute('aria-label', t('access_locked'));
          tab.appendChild(lock);
          tab.title = t('access_locked');
        } else if (!lockedTab && lock) {
          lock.remove();
          tab.removeAttribute('title');
        }
      });
    }

    function showAccessGate() {
      if (accessUnlocked || !accessGate) return;
      accessGateActive = true;
      isSlideMode = true;
      slidesBtn.classList.add('active');
      scrollBtn.classList.remove('active');
      updateSlideDisplay();
      accessGate.scrollIntoView({ behavior: 'smooth', block: 'center' });
      try { accessGate.focus({ preventScroll: true }); } catch (e) { accessGate.focus(); }
    }

    function refreshAccessState() {
      if (!accessGate) return;
      if (!accessUnlocked && currentSlideIndex >= 0 && !slides[currentSlideIndex].free) {
        accessGateActive = true;
      }
      updateSlideDisplay();
    }

    function renderCounter(gate) {
      if (gate) {
        counter.textContent = t('access_preview_end');
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
      }
      counter.innerHTML = t('slide_counter_prefix') + ' <strong class="ce-curr-num">' + (currentSlideIndex + 1) + '</strong> ' + t('slide_counter_of') + ' ' + slides.length;
      prevBtn.disabled = currentSlideIndex === 0;
      nextBtn.disabled = currentSlideIndex === slides.length - 1;
    }

    function updateSlideDisplay() {
      if (!isSlideMode) {
        bodyElem.classList.remove('ce-slide-mode-active');
        slides.forEach(function (s) {
          s.element.classList.remove('ce-slide-active', 'ce-slide-hidden');
          (s.extras || []).forEach(function (extra) { extra.classList.remove('ce-slide-hidden'); });
          if (s.element.classList.contains('round-block') || s.element.classList.contains('mistake-block')) {
            var body = s.element.querySelector('.round-body, .mistake-body');
            if (body) body.style.display = 'block';
          }
        });
        renderCounter(false);
        applyAccessVisibility();
        return;
      }

      bodyElem.classList.add('ce-slide-mode-active');

      slides.forEach(function (s) {
        (s.extras || []).forEach(function (extra) { extra.classList.add('ce-slide-hidden'); });
      });

      slides.forEach(function (s, idx) {
        if (idx === currentSlideIndex) {
          s.element.classList.add('ce-slide-active');
          s.element.classList.remove('ce-slide-hidden');
          (s.extras || []).forEach(function (extra) { extra.classList.remove('ce-slide-hidden'); });
          if (s.element.classList.contains('round-block') || s.element.classList.contains('mistake-block')) {
            s.element.classList.add('open');
            var body = s.element.querySelector('.round-body, .mistake-body');
            if (body) body.style.display = 'block';
          }
        } else {
          s.element.classList.remove('ce-slide-active');
          s.element.classList.add('ce-slide-hidden');
        }
      });

      // Update Tabs
      tabs.forEach(function (tab, idx) {
        if (idx === currentSlideIndex) {
          tab.classList.add('active');
          tab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } else {
          tab.classList.remove('active');
        }
      });

      renderCounter(accessGateActive);
      progressFill.style.width = Math.round((currentSlideIndex + 1) / slides.length * 100) + '%';
      applyAccessVisibility();
    }

    function goToSlide(idx, focusContent) {
      if (idx < 0 || idx >= slides.length) return;
      if (!accessUnlocked && !slides[idx].free) {
        showAccessGate();
        return;
      }
      if (!isSlideMode) {
        isSlideMode = true;
        slidesBtn.classList.add('active');
        scrollBtn.classList.remove('active');
      }
      accessGateActive = false;
      currentSlideIndex = idx;
      updateSlideDisplay();

      if (focusContent) {
        var target = slides[currentSlideIndex].element;
        var top = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        deckControls.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    buildAccessGate();

    // Event Listeners for Slide Deck
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        if (!isSlideMode) {
          isSlideMode = true;
          slidesBtn.classList.add('active');
          scrollBtn.classList.remove('active');
        }
        var idx = parseInt(tab.getAttribute('data-slide-goto'), 10);
        goToSlide(idx, true);
      });
    });

    prevBtn.addEventListener('click', function () {
      if (currentSlideIndex > 0) goToSlide(currentSlideIndex - 1);
    });

    nextBtn.addEventListener('click', function () {
      if (currentSlideIndex < slides.length - 1) goToSlide(currentSlideIndex + 1);
    });

    slidesBtn.addEventListener('click', function () {
      isSlideMode = true;
      accessGateActive = false;
      slidesBtn.classList.add('active');
      scrollBtn.classList.remove('active');
      updateSlideDisplay();
    });

    scrollBtn.addEventListener('click', function () {
      isSlideMode = false;
      accessGateActive = false;
      scrollBtn.classList.add('active');
      slidesBtn.classList.remove('active');
      updateSlideDisplay();
    });

    fsBtn.addEventListener('click', function () {
      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          container.requestFullscreen();
        } else if (container.webkitRequestFullscreen) {
          container.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      }
    });

    // Keyboard Arrow Navigation
    document.addEventListener('keydown', function (e) {
      if (!isSlideMode) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].indexOf(document.activeElement.tagName) !== -1) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (currentSlideIndex < slides.length - 1) {
          e.preventDefault();
          goToSlide(currentSlideIndex + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (currentSlideIndex > 0) {
          e.preventDefault();
          goToSlide(currentSlideIndex - 1);
        }
      }
    });

    function handleAuthState(event) {
      var session = event && event.detail ? event.detail.session : null;
      accessUnlocked = !!session;
      if (accessUnlocked) accessGateActive = false;
      refreshAccessState();
    }
    window.addEventListener('cosy:auth', handleAuthState);

    // CosyAuth loads asynchronously from this script. If auth is disabled (a
    // local copy without Supabase), do not lock the page forever; otherwise a
    // null session is the honest answer and the gate stays.
    window.setTimeout(function () {
      if (window.CosyAuth && window.CosyAuth._state && window.CosyAuth._state.enabled === false) {
        accessUnlocked = true;
        refreshAccessState();
      } else if (window.CosyAuth && window.CosyAuth.getSession && window.CosyAuth.getSession()) {
        accessUnlocked = true;
        refreshAccessState();
      }
    }, 1500);

    // Initialize display state
    updateSlideDisplay();
    updateTabScrollState();
    applyCallView();
  }

  // Lighter Footer Note for Gated Session Pages
  function renderGatedFooterNote() {
    var footer = document.querySelector('footer');
    if (!footer) {
      footer = document.createElement('footer');
      footer.className = 'hub-footer';
      document.body.appendChild(footer);
    }

    if (!document.querySelector('.cosy-gated-ecosystem-note')) {
      var note = document.createElement('div');
      note.className = 'cosy-gated-ecosystem-note';
      note.innerHTML = t('ecosystem_note_part') + ' <a href="https://cosylanguages.github.io/COSYlanguages/" target="_blank" rel="noopener">COSYlanguages</a> (2020–2026) &bull; COSYevents (2024–2026) &bull; ' + t('ecosystem_note_explore') + ' <a href="https://cosylanguages.github.io/COSYtools/" target="_blank" rel="noopener">COSYtools </a> &bull; <a href="https://cosylanguages.github.io/COSYgames/" target="_blank" rel="noopener">COSYgames </a>';
      footer.appendChild(note);
    }

    if (!document.querySelector('.ce-privacy-footer-link')) {
      var pageLang = getPageLang();
      var privacyUrl = (pageLang === 'fr') ? (root + 'fr/privacy.html') : (root + 'privacy.html');
      var privacyText = t('privacy_text');

      var linkContainer = document.createElement('div');
      linkContainer.className = 'ce-privacy-footer-link';
      linkContainer.style.cssText = 'margin-top: 0.5rem; font-size: 0.85rem; text-align: center;';
      linkContainer.innerHTML = '<a href="' + privacyUrl + '">' + privacyText + '</a>';
      footer.appendChild(linkContainer);
    }
  }

  function loadSectionRail() {
    if (window.CosySectionRail) {
      window.CosySectionRail.init();
      return;
    }
    if (document.querySelector('script[src*="section-rail.js"]')) return;
    var script = document.createElement('script');
    script.src = root + 'shared/js/section-rail.js?v=20261212-1';
    script.defer = true;
    script.onload = function () {
      if (window.CosySectionRail) window.CosySectionRail.init();
    };
    document.head.appendChild(script);
  }

  // Auto-load wonder-voiceover.js if wonder audio placeholder is present
  function checkWonderVoiceover() {
    if (document.querySelector('.wonder-audio-player-placeholder') && !document.querySelector('script[src*="wonder-voiceover.js"]')) {
      var script = document.createElement('script');
      script.src = root + 'shared/js/wonder-voiceover.js';
      document.head.appendChild(script);
    }
  }

  // Session materials are repository-hosted; no database fetch or auth gate is used here.

  /* ──────────────────────────────────────────────────────────────
     MODERN CLASSROOM ENGINE (Skyeng / Edvibe / Preply Style)
     Interactive countdown timers, turn-taking speaker tags,
     sentence starter expanders, flash poll voters, and phrases drawer.
     ────────────────────────────────────────────────────────────── */
  function initClassroomWidgets() {
    var container = document.querySelector('.content-container') ||
                    document.querySelector('.session-container') ||
                    document.querySelector('main');
    if (!container) return;

    // 1. Put consecutive prompt rows into one grid so cards line up in equal columns.
    function wrapRoundItemRuns() {
      var items = Array.from(container.querySelectorAll('.round-item:not(.edv-converted)'));
      var parents = [];
      items.forEach(function (item) {
        if (item.parentElement && parents.indexOf(item.parentElement) === -1) {
          parents.push(item.parentElement);
        }
      });
      parents.forEach(function (parent) {
        if (parent.classList.contains('round-items')) return;
        var run = [];
        Array.from(parent.children).forEach(function (child) {
          if (child.classList && child.classList.contains('round-item')) {
            run.push(child);
          } else {
            flushRun(run, parent);
            run = [];
          }
        });
        flushRun(run, parent);
      });
      function flushRun(run, parent) {
        if (run.length < 2) return;
        var wrapper = document.createElement('div');
        wrapper.className = 'round-items edv-round-items';
        parent.insertBefore(wrapper, run[0]);
        run.forEach(function (el) { wrapper.appendChild(el); });
      }
    }
    wrapRoundItemRuns();

    // One line of starters per round, not three chips repeated on every card.
    function roundStarters(owner) {
      var scope = owner.closest('.card, .round-block, section') || owner;
      var boxes = Array.from(scope.querySelectorAll('.frame-box'));
      for (var i = 0; i < boxes.length; i++) {
        var box = boxes[i];
        if (owner.contains(box)) continue;
        var labelEl = box.querySelector('strong');
        var label = labelEl ? labelEl.textContent : '';
        if (!/frame|say it|useful/i.test(label)) continue;
        var phrases = [];
        var code = box.querySelector('code');
        if (code) {
          phrases = code.textContent.split(/\s*\/\s*|\s*·\s*/);
        } else {
          phrases = Array.from(box.querySelectorAll('li')).map(function (li) {
            return li.textContent;
          });
        }
        phrases = phrases
          .map(function (phrase) {
            return phrase.replace(/^[\s“”"']+|[\s“”"']+$/g, '').replace(/[.;,]+$/, '').trim();
          })
          .filter(function (phrase) {
            return phrase.length > 2 && phrase.length < 70 && !/^[_…]+$/.test(phrase);
          });
        if (phrases.length) return phrases.slice(0, 3);
      }
      return ['In my opinion...', 'As far as I know...', 'Speaking from experience...'];
    }

    function addStarterChip(bar, starter) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'edv-starter-chip';
      chip.textContent = starter;
      chip.addEventListener('click', function () {
        try {
          navigator.clipboard.writeText(starter + ' ');
          chip.textContent = '✓ Copied!';
          setTimeout(function () { chip.textContent = starter; }, 1500);
        } catch (e) {}
      });
      bar.appendChild(chip);
    }

    function ensureStartersBar(item) {
      var owner = item.closest('.round-items, .round-body, .round-questions') || item.parentElement;
      if (!owner || owner.dataset.edvStarters === '1') return;
      owner.dataset.edvStarters = '1';
      var bar = document.createElement('div');
      bar.className = 'edv-round-starters';
      var label = document.createElement('span');
      label.className = 'edv-starters-label';
      label.textContent = 'Starters:';
      bar.appendChild(label);
      roundStarters(owner).forEach(function (starter) {
        addStarterChip(bar, starter);
      });
      if (owner.classList.contains('round-items')) {
        // Keep the bar outside the grid so the last odd card can span a full row.
        owner.parentNode.insertBefore(bar, owner);
      } else {
        var first = owner.querySelector('.round-item');
        owner.insertBefore(bar, first || owner.firstChild);
      }
    }

    // 2. Upgrade discussion round items into compact prompt cards.
    var roundItems = container.querySelectorAll('.round-item:not(.edv-converted)');
    roundItems.forEach(function (item) {
      item.classList.add('edv-converted');
      ensureStartersBar(item);
      var mainTextEl = item.querySelector('.round-item-main');
      var personalEl = item.querySelector('.round-item-personal');
      var siblings = item.parentElement.querySelectorAll('.round-item');
      var qIndex = Array.prototype.indexOf.call(siblings, item);

      var promptCard = document.createElement('div');
      promptCard.className = 'edv-prompt-card';

      // Header with turn-taking speaker chip and question number.
      var header = document.createElement('div');
      header.className = 'edv-prompt-header';

      var speakerChip = document.createElement('span');
      var isSpeakerA = qIndex % 2 === 0;
      speakerChip.className = 'edv-speaker-chip ' + (isSpeakerA ? 'speaker-a' : 'speaker-b');
      speakerChip.textContent = isSpeakerA ? 'Speaker A' : 'Speaker B';

      var numBadge = document.createElement('span');
      numBadge.className = 'edv-prompt-num';
      numBadge.textContent = 'Q' + (qIndex + 1);

      header.appendChild(speakerChip);
      header.appendChild(numBadge);
      promptCard.appendChild(header);

      if (mainTextEl) {
        var textDiv = document.createElement('div');
        textDiv.className = 'edv-prompt-text';
        textDiv.textContent = mainTextEl.textContent.trim();
        promptCard.appendChild(textDiv);
      }

      if (personalEl) {
        var pDiv = document.createElement('div');
        pDiv.className = 'edv-prompt-personal';
        pDiv.textContent = personalEl.textContent.trim();
        promptCard.appendChild(pDiv);
      }

      item.textContent = '';
      item.appendChild(promptCard);
    });

    // 2. Attach Interactive Countdown Timers to Slide Deck & Round Headers
    var deckFooter = document.querySelector('.ce-slide-deck-footer');
    if (deckFooter && !deckFooter.querySelector('.edv-timer-widget')) {
      var timerWidget = document.createElement('div');
      timerWidget.className = 'edv-timer-widget';

      var timeRemaining = 60; // 60s default timer
      var timerInterval = null;

      var display = document.createElement('span');
      display.className = 'edv-timer-display';
      display.textContent = '01:00';

      var playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'edv-timer-btn';
      playBtn.textContent = '▶';
      playBtn.title = 'Start / Pause Timer';
      playBtn.setAttribute('aria-label', 'Start or pause the timer');

      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'edv-timer-btn';
      resetBtn.textContent = '↺';
      resetBtn.title = 'Reset Timer';
      resetBtn.setAttribute('aria-label', 'Reset the timer');

      function formatTime(s) {
        var m = Math.floor(s / 60);
        var sec = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
      }

      playBtn.addEventListener('click', function () {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
          playBtn.textContent = '▶';
          playBtn.classList.remove('active');
        } else {
          playBtn.textContent = '⏸';
          playBtn.classList.add('active');
          timerInterval = setInterval(function () {
            if (timeRemaining > 0) {
              timeRemaining--;
              display.textContent = formatTime(timeRemaining);
            } else {
              clearInterval(timerInterval);
              timerInterval = null;
              playBtn.textContent = '▶';
              playBtn.classList.remove('active');
              display.textContent = '00:00';
            }
          }, 1000);
        }
      });

      resetBtn.addEventListener('click', function () {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }
        timeRemaining = 60;
        display.textContent = '01:00';
        playBtn.textContent = '▶';
        playBtn.classList.remove('active');
      });

      timerWidget.appendChild(display);
      timerWidget.appendChild(playBtn);
      timerWidget.appendChild(resetBtn);

      deckFooter.insertBefore(timerWidget, deckFooter.lastElementChild);
    }

    // 3. Transform Interlude Flash Debate & Vote into Interactive Poll Widget
    var lstBlock = document.querySelector('#s-lst .round-body');
    if (lstBlock && !lstBlock.querySelector('.edv-poll-container') && !lstBlock.querySelector('.ranker-container')) {
      var optADiv = null;
      var optBDiv = null;
      var gridChild = lstBlock.querySelector('div[style*="grid"]');
      if (gridChild && !gridChild.querySelector('.rank-card') && gridChild.children.length >= 2) {
        optADiv = gridChild.children[0];
        optBDiv = gridChild.children[1];
      }

      var textA = optADiv ? optADiv.textContent.replace(/^Option\s*A:?\s*/i, '').trim() : 'Option A';
      var textB = optBDiv ? optBDiv.textContent.replace(/^Option\s*B:?\s*/i, '').trim() : 'Option B';

      var pollWrap = document.createElement('div');
      pollWrap.className = 'edv-poll-container';

      var votesA = 4;
      var votesB = 3;

      function createPollCard(letter, text, votes, isA) {
        var card = document.createElement('div');
        card.className = 'edv-poll-card';

        var tag = document.createElement('span');
        tag.className = 'edv-poll-tag';
        tag.textContent = t('poll_option') + ' ' + letter;

        var title = document.createElement('div');
        title.className = 'edv-poll-title';
        title.textContent = text;

        var track = document.createElement('div');
        track.className = 'edv-poll-bar-track';
        var fill = document.createElement('div');
        fill.className = 'edv-poll-bar-fill';
        track.appendChild(fill);

        var meta = document.createElement('div');
        meta.className = 'edv-poll-meta';
        var voteCount = document.createElement('span');
        voteCount.className = 'vote-count-text';
        var percent = document.createElement('span');
        percent.className = 'percent-text';
        meta.appendChild(voteCount);
        meta.appendChild(percent);

        card.appendChild(tag);
        card.appendChild(title);
        card.appendChild(track);
        card.appendChild(meta);

        return { card: card, fill: fill, voteCount: voteCount, percent: percent, isA: isA };
      }

      var cardObjA = createPollCard('A', textA, votesA, true);
      var cardObjB = createPollCard('B', textB, votesB, false);

      function pollVotesText(n) {
        var lang = (document.documentElement.lang || 'en').slice(0, 2);
        if (lang === 'ru') {
          var n10 = n % 10;
          var n100 = n % 100;
          if (n10 === 1 && n100 !== 11) return n + ' голос';
          if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return n + ' голоса';
          return n + ' голосов';
        }
        return n + ' ' + t('poll_votes');
      }

      function updatePollUI() {
        var total = votesA + votesB;
        var pctA = total > 0 ? Math.round((votesA / total) * 100) : 50;
        var pctB = 100 - pctA;

        cardObjA.fill.style.width = pctA + '%';
        cardObjA.voteCount.textContent = pollVotesText(votesA);
        cardObjA.percent.textContent = pctA + '%';

        cardObjB.fill.style.width = pctB + '%';
        cardObjB.voteCount.textContent = pollVotesText(votesB);
        cardObjB.percent.textContent = pctB + '%';
      }

      cardObjA.card.addEventListener('click', function () {
        if (!cardObjA.card.classList.contains('selected')) {
          votesA++;
          if (cardObjB.card.classList.contains('selected')) votesB--;
          cardObjA.card.classList.add('selected');
          cardObjB.card.classList.remove('selected');
          updatePollUI();
        }
      });

      cardObjB.card.addEventListener('click', function () {
        if (!cardObjB.card.classList.contains('selected')) {
          votesB++;
          if (cardObjA.card.classList.contains('selected')) votesA--;
          cardObjB.card.classList.add('selected');
          cardObjA.card.classList.remove('selected');
          updatePollUI();
        }
      });

      updatePollUI();
      pollWrap.appendChild(cardObjA.card);
      pollWrap.appendChild(cardObjB.card);

      if (gridChild) {
        gridChild.replaceWith(pollWrap);
      } else {
        lstBlock.appendChild(pollWrap);
      }
    }

    // 4. Mount Floating Useful Phrases & Sentence Frames Drawer
    if (!document.querySelector('.edv-phrases-fab')) {
      var fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'edv-phrases-fab';
      fab.setAttribute('aria-expanded', 'false');
      fab.setAttribute('aria-controls', 'edv-phrases-drawer');
      fab.innerHTML = '<span>' + t('fab_label') + '</span>';

      function frameGroup(title, keys) {
        return '<div class="edv-drawer-group">' +
          '<h5>' + title + '</h5>' +
          '<ul class="edv-drawer-list">' +
          keys.map(function (key) { return '<li class="edv-drawer-item">' + t(key) + '</li>'; }).join('') +
          '</ul>' +
        '</div>';
      }

      var drawer = document.createElement('div');
      drawer.className = 'edv-phrases-drawer';
      drawer.id = 'edv-phrases-drawer';
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-labelledby', 'edv-phrases-title');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.innerHTML =
        '<div class="edv-drawer-header">' +
          '<h4 class="edv-drawer-title" id="edv-phrases-title">' + t('drawer_title') + '</h4>' +
          '<button type="button" class="edv-drawer-close" aria-label="' + t('drawer_close') + '">&times;</button>' +
        '</div>' +
        '<div class="edv-drawer-body">' +
          frameGroup(t('group_agree'), ['frame_agree_1', 'frame_agree_2', 'frame_agree_3']) +
          frameGroup(t('group_disagree'), ['frame_disagree_1', 'frame_disagree_2', 'frame_disagree_3']) +
          frameGroup(t('group_time'), ['frame_time_1', 'frame_time_2', 'frame_time_3']) +
        '</div>';

      document.body.appendChild(fab);
      document.body.appendChild(drawer);
      document.body.classList.add('ce-has-float-controls');

      var status = document.createElement('p');
      status.className = 'sr-only';
      status.setAttribute('aria-live', 'polite');
      document.body.appendChild(status);

      var closeBtn = drawer.querySelector('.edv-drawer-close');

      function setOpen(open) {
        drawer.classList.toggle('open', open);
        fab.setAttribute('aria-expanded', open ? 'true' : 'false');
        drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
        var target = open ? closeBtn : fab;
        if (target) target.focus();
      }

      fab.addEventListener('click', function () {
        setOpen(!drawer.classList.contains('open'));
      });

      if (closeBtn) {
        closeBtn.addEventListener('click', function () { setOpen(false); });
      }

      document.addEventListener('keydown', function (e) {
        if ((e.key === 'Escape' || e.key === 'Esc') && drawer.classList.contains('open')) {
          setOpen(false);
        }
      });

      function announceCopy(ok, item) {
        status.textContent = t(ok ? 'copied_label' : 'copy_blocked_label');
        if (!ok) return;
        item.classList.add('edv-drawer-item--copied');
        setTimeout(function () { item.classList.remove('edv-drawer-item--copied'); }, 1200);
      }

      var drawerItems = drawer.querySelectorAll('.edv-drawer-item');
      drawerItems.forEach(function (item) {
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');

        function copyFrame() {
          var text = item.textContent;
          var request = null;
          try {
            request = navigator.clipboard && navigator.clipboard.writeText(text);
          } catch (e) {
            request = null;
          }
          if (request && typeof request.then === 'function') {
            request.then(function () { announceCopy(true, item); }, function () { announceCopy(false, item); });
          } else {
            announceCopy(false, item);
          }
        }

        item.addEventListener('click', copyFrame);
        item.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            copyFrame();
          }
        });
      });
    }
  }

  // Localized quote decks sometimes carry one quote and no handler, so the
  // "Next Page in Ledger" button is a control that cannot do anything. Hide it
  // rather than leave a dead button on the page.
  function hideDeadLedgerButton() {
    var btn = document.getElementById('ledger-next-btn');
    if (!btn) return;
    var hasClickHandler = false;
    var scripts = document.querySelectorAll('script:not([src])');
    for (var i = 0; i < scripts.length; i++) {
      var text = scripts[i].textContent || '';
      if (/nextBtn\.addEventListener\s*\(\s*['"]click/.test(text)) {
        hasClickHandler = true;
        break;
      }
    }
    if (!hasClickHandler) {
      btn.hidden = true;
      btn.style.display = 'none';
      btn.setAttribute('aria-hidden', 'true');
    }
  }


  function syncFloatControls() {
    var body = document.body;
    if (!body || !body.classList || typeof body.classList.toggle !== 'function') return;
    body.classList.add('ce-dock-ready');
    body.classList.toggle('ce-scrolled', window.scrollY > 240);
  }
  window.addEventListener('scroll', syncFloatControls, { passive: true });
  syncFloatControls();

  window.initSlideDeck = initSlideDeck;
  window.initClassroomWidgets = initClassroomWidgets;

  document.addEventListener('cosy:session-rendered', function () {
    initSlideDeck();
    initClassroomWidgets();
    hideDeadLedgerButton();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      translateStatic();
      checkEventConversion();
      initSlideDeck();
      initClassroomWidgets();
      hideDeadLedgerButton();
      renderGatedFooterNote();
      checkWonderVoiceover();
      loadSectionRail();

    });
  } else {
    translateStatic();
    checkEventConversion();
    initSlideDeck();
    initClassroomWidgets();
    hideDeadLedgerButton();
    renderGatedFooterNote();
    checkWonderVoiceover();
    loadSectionRail();

  }
})();
