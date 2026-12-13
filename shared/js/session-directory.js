/**
 * COSYlanguages — Session Directory Vanilla JS Component
 * Standalone, dependency-free static directory component.
 */

(function () {
  'use strict';

  const DIRECTORY_LABELS = {
    en: {
      filterAria: 'Session Filter Controls',
      searchPlaceholder: 'Search by title or topic...',
      searchAria: 'Search sessions by title or topic',
      familyAria: 'Filter sessions by product family',
      strandAria: 'Filter Speaking Clubs by strand',
      languageAria: 'Filter sessions by language',
      levelAria: 'Filter sessions by level',
      resultsAria: 'Session Search Results',
      levelLabel: 'Level:',
      allProducts: 'All Products',
      allStrands: 'All Strands',
      allLanguages: 'All Languages',
      showing: 'Showing {shown} of {total} sessions',
      showingOne: 'Showing 1 session',
      showingInitial: 'Showing {total} sessions',
      showingOf: 'Showing {shown} of {total}',
      reset: '✕ Reset Filters',
      resetAria: 'Reset all active filters',
      resetTitle: 'Clear all active filters',
      allLevels: 'All Levels',
      notSpecified: 'Not specified',
      saved: 'Saved',
      noResultsTitle: 'No matching sessions found',
      noResultsBody: 'No sessions match those filters — try clearing the level or switching languages.',
      clearFilters: 'Clear All Filters',
      showMore: 'Show {next} more sessions',
      showAll: 'Show all {total} sessions',
      explore: 'Explore Session ➔',
      exploreAria: 'Explore session: {title}',
      saveWishlist: 'Save to wishlist',
      removeWishlist: 'Remove from saved wishlist',
      saveSession: 'Save session',
      removeSaved: 'Remove from saved',
      allLevelsCard: 'All Levels',
      languageNA: 'Language N/A',
      speakingClub: 'Speaking Club',
      loading: 'Loading session directory... ◷',
      loadErrorTitle: 'Unable to load sessions',
      loadErrorBody: 'Please check your network connection or reload the page.'
    },
    fr: {
      filterAria: 'Filtres des séances',
      searchPlaceholder: 'Rechercher par titre ou thème…',
      searchAria: 'Rechercher les séances par titre ou thème',
      familyAria: 'Filtrer les séances par famille de produits',
      strandAria: 'Filtrer les clubs de conversation par branche',
      languageAria: 'Filtrer les séances par langue',
      levelAria: 'Filtrer les séances par niveau',
      resultsAria: 'Résultats de la recherche de séances',
      levelLabel: 'Niveau :',
      allProducts: 'Tous les produits',
      allStrands: 'Toutes les branches',
      allLanguages: 'Toutes les langues',
      showing: 'Affichage de {shown} séances sur {total}',
      showingOne: 'Affichage d’une séance',
      showingInitial: 'Affichage de {total} séances',
      showingOf: 'Affichage de {shown} sur {total}',
      reset: '✕ Réinitialiser les filtres',
      resetAria: 'Réinitialiser tous les filtres actifs',
      resetTitle: 'Effacer tous les filtres actifs',
      allLevels: 'Tous les niveaux',
      notSpecified: 'Non précisé',
      saved: 'Enregistrées',
      noResultsTitle: 'Aucune séance ne correspond',
      noResultsBody: 'Aucune séance ne correspond à ces filtres — essayez d’effacer le niveau ou de changer de langue.',
      clearFilters: 'Effacer tous les filtres',
      showMore: 'Afficher {next} séances de plus',
      showAll: 'Afficher les {total} séances',
      explore: 'Explorer la séance ➔',
      exploreAria: 'Explorer la séance : {title}',
      saveWishlist: 'Ajouter aux séances enregistrées',
      removeWishlist: 'Retirer des séances enregistrées',
      saveSession: 'Enregistrer la séance',
      removeSaved: 'Retirer des séances enregistrées',
      allLevelsCard: 'Tous les niveaux',
      languageNA: 'Langue non précisée',
      speakingClub: 'Club de conversation',
      loading: 'Chargement du répertoire des séances… ◷',
      loadErrorTitle: 'Impossible de charger les séances',
      loadErrorBody: 'Vérifiez votre connexion réseau ou rechargez la page.'
    },
    it: {
      filterAria: 'Filtri delle sessioni',
      searchPlaceholder: 'Cerca per titolo o tema…',
      searchAria: 'Cerca le sessioni per titolo o tema',
      familyAria: 'Filtra le sessioni per famiglia di prodotti',
      strandAria: 'Filtra i club di conversazione per ramo',
      languageAria: 'Filtra le sessioni per lingua',
      levelAria: 'Filtra le sessioni per livello',
      resultsAria: 'Risultati della ricerca delle sessioni',
      levelLabel: 'Livello:',
      allProducts: 'Tutti i prodotti',
      allStrands: 'Tutti i rami',
      allLanguages: 'Tutte le lingue',
      showing: 'Visualizzazione di {shown} sessioni su {total}',
      showingOne: 'Visualizzazione di 1 sessione',
      showingInitial: 'Visualizzazione di {total} sessioni',
      showingOf: 'Visualizzazione di {shown} su {total}',
      reset: '✕ Reimposta filtri',
      resetAria: 'Reimposta tutti i filtri attivi',
      resetTitle: 'Cancella tutti i filtri attivi',
      allLevels: 'Tutti i livelli',
      notSpecified: 'Non specificato',
      saved: 'Salvate',
      noResultsTitle: 'Nessuna sessione corrispondente',
      noResultsBody: 'Nessuna sessione corrisponde a questi filtri — prova a cancellare il livello o a cambiare lingua.',
      clearFilters: 'Cancella tutti i filtri',
      showMore: 'Mostra altre {next} sessioni',
      showAll: 'Mostra tutte le {total} sessioni',
      explore: 'Esplora la sessione ➔',
      exploreAria: 'Esplora la sessione: {title}',
      saveWishlist: 'Aggiungi alle sessioni salvate',
      removeWishlist: 'Rimuovi dalle sessioni salvate',
      saveSession: 'Salva la sessione',
      removeSaved: 'Rimuovi dalle sessioni salvate',
      allLevelsCard: 'Tutti i livelli',
      languageNA: 'Lingua non indicata',
      speakingClub: 'Club di conversazione',
      loading: 'Caricamento del repertorio delle sessioni… ◷',
      loadErrorTitle: 'Impossibile caricare le sessioni',
      loadErrorBody: 'Controlla la connessione di rete o ricarica la pagina.'
    },
    ru: {
      filterAria: 'Фильтры сессий',
      searchPlaceholder: 'Поиск по названию или теме…',
      searchAria: 'Поиск сессий по названию или теме',
      familyAria: 'Фильтр сессий по семейству продуктов',
      strandAria: 'Фильтр клубов разговорного языка по направлению',
      languageAria: 'Фильтр сессий по языку',
      levelAria: 'Фильтр сессий по уровню',
      resultsAria: 'Результаты поиска сессий',
      levelLabel: 'Уровень:',
      allProducts: 'Все продукты',
      allStrands: 'Все направления',
      allLanguages: 'Все языки',
      showing: 'Показано {shown} из {total} сессий',
      showingOne: 'Показана 1 сессия',
      showingInitial: 'Показано {total} сессий',
      showingOf: 'Показано {shown} из {total}',
      reset: '✕ Сбросить фильтры',
      resetAria: 'Сбросить все активные фильтры',
      resetTitle: 'Очистить все активные фильтры',
      allLevels: 'Все уровни',
      notSpecified: 'Не указан',
      saved: 'Сохранённые',
      noResultsTitle: 'Подходящих сессий нет',
      noResultsBody: 'Ни одна сессия не соответствует фильтрам — попробуйте сбросить уровень или сменить язык.',
      clearFilters: 'Очистить все фильтры',
      showMore: 'Показать ещё {next} сессий',
      showAll: 'Показать все {total} сессий',
      explore: 'Открыть сессию ➔',
      exploreAria: 'Открыть сессию: {title}',
      saveWishlist: 'Добавить в сохранённые',
      removeWishlist: 'Удалить из сохранённых',
      saveSession: 'Сохранить сессию',
      removeSaved: 'Удалить из сохранённых',
      allLevelsCard: 'Все уровни',
      languageNA: 'Язык не указан',
      speakingClub: 'Клуб разговорного языка',
      loading: 'Загрузка каталога сессий… ◷',
      loadErrorTitle: 'Не удалось загрузить сессии',
      loadErrorBody: 'Проверьте подключение к сети или перезагрузите страницу.'
    },
    el: {
      filterAria: 'Φίλτρα συνεδριών',
      searchPlaceholder: 'Αναζήτηση με τίτλο ή θέμα…',
      searchAria: 'Αναζήτηση συνεδριών με τίτλο ή θέμα',
      familyAria: 'Φιλτράρισμα συνεδριών κατά οικογένεια προϊόντων',
      strandAria: 'Φιλτράρισμα λεσχών συνομιλίας κατά κατεύθυνση',
      languageAria: 'Φιλτράρισμα συνεδριών κατά γλώσσα',
      levelAria: 'Φιλτράρισμα συνεδριών κατά επίπεδο',
      resultsAria: 'Αποτελέσματα αναζήτησης συνεδριών',
      levelLabel: 'Επίπεδο:',
      allProducts: 'Όλα τα προϊόντα',
      allStrands: 'Όλες οι κατευθύνσεις',
      allLanguages: 'Όλες οι γλώσσες',
      showing: 'Εμφάνιση {shown} από {total} συνεδρίες',
      showingOne: 'Εμφάνιση 1 συνεδρίας',
      showingInitial: 'Εμφάνιση {total} συνεδριών',
      showingOf: 'Εμφάνιση {shown} από {total}',
      reset: '✕ Επαναφορά φίλτρων',
      resetAria: 'Επαναφορά όλων των ενεργών φίλτρων',
      resetTitle: 'Καθαρισμός όλων των ενεργών φίλτρων',
      allLevels: 'Όλα τα επίπεδα',
      notSpecified: 'Δεν έχει οριστεί',
      saved: 'Αποθηκευμένες',
      noResultsTitle: 'Δεν βρέθηκαν συνεδρίες',
      noResultsBody: 'Καμία συνεδρία δεν ταιριάζει με αυτά τα φίλτρα — δοκιμάστε να καθαρίσετε το επίπεδο ή να αλλάξετε γλώσσα.',
      clearFilters: 'Καθαρισμός όλων των φίλτρων',
      showMore: 'Εμφάνιση {next} ακόμη συνεδριών',
      showAll: 'Εμφάνιση όλων των {total} συνεδριών',
      explore: 'Εξερεύνηση συνεδρίας ➔',
      exploreAria: 'Εξερεύνηση συνεδρίας: {title}',
      saveWishlist: 'Προσθήκη στις αποθηκευμένες',
      removeWishlist: 'Αφαίρεση από τις αποθηκευμένες',
      saveSession: 'Αποθήκευση συνεδρίας',
      removeSaved: 'Αφαίρεση από τις αποθηκευμένες',
      allLevelsCard: 'Όλα τα επίπεδα',
      languageNA: 'Γλώσσα μη διαθέσιμη',
      speakingClub: 'Λέσχη συνομιλίας',
      loading: 'Φόρτωση καταλόγου συνεδριών… ◷',
      loadErrorTitle: 'Δεν ήταν δυνατή η φόρτωση των συνεδριών',
      loadErrorBody: 'Ελέγξτε τη σύνδεση δικτύου ή επαναφορτώστε τη σελίδα.'
    }
  };

  const FAMILY_LABELS = {
    fr: {
      'speaking-clubs': 'Clubs de conversation',
      'cinema-nights': 'Soirées cinéma',
      'karaoke-nights': 'Soirées karaoké',
      'game-evenings': 'Soirées jeux',
      'special-nights': 'Soirées spéciales'
    },
    it: {
      'speaking-clubs': 'Club di conversazione',
      'cinema-nights': 'Serate Cinema',
      'karaoke-nights': 'Serate Karaoke',
      'game-evenings': 'Serate Giochi',
      'special-nights': 'Serate speciali'
    },
    ru: {
      'speaking-clubs': 'Клубы разговорного языка',
      'cinema-nights': 'Киновечера',
      'karaoke-nights': 'Караоке-вечера',
      'game-evenings': 'Игровые вечера',
      'special-nights': 'Особые вечера'
    },
    el: {
      'speaking-clubs': 'Λέσχες συνομιλίας',
      'cinema-nights': 'Βραδιές κινηματογράφου',
      'karaoke-nights': 'Βραδιές καραόκε',
      'game-evenings': 'Βραδιές παιχνιδιών',
      'special-nights': 'Ειδικές βραδιές'
    }
  };

  const FORMAT_LABELS = {
    fr: { 'Speaking Club': 'Conversation', 'Cinema Club': 'Film', 'Karaoke Club': 'Karaoké', 'Long Read': 'Lecture', 'Games': 'Jeux', 'Special Event': 'Spécial' },
    it: { 'Speaking Club': 'Conversazione', 'Cinema Club': 'Film', 'Karaoke Club': 'Karaoke', 'Long Read': 'Lettura', 'Games': 'Giochi', 'Special Event': 'Speciale' },
    ru: { 'Speaking Club': 'Разговор', 'Cinema Club': 'Фильм', 'Karaoke Club': 'Караоке', 'Long Read': 'Чтение', 'Games': 'Игры', 'Special Event': 'Особый' },
    el: { 'Speaking Club': 'Συνομιλία', 'Cinema Club': 'Ταινία', 'Karaoke Club': 'Καραόκε', 'Long Read': 'Ανάγνωση', 'Games': 'Παιχνίδια', 'Special Event': 'Ειδική' }
  };

  const LANGUAGE_LABELS = {
    fr: { English: 'Anglais', French: 'Français', Italian: 'Italien', Russian: 'Russe', Greek: 'Grec', Spanish: 'Espagnol' },
    it: { English: 'Inglese', French: 'Francese', Italian: 'Italiano', Russian: 'Russo', Greek: 'Greco', Spanish: 'Spagnolo' },
    ru: { English: 'Английский', French: 'Французский', Italian: 'Итальянский', Russian: 'Русский', Greek: 'Греческий', Spanish: 'Испанский' },
    el: { English: 'Αγγλικά', French: 'Γαλλικά', Italian: 'Ιταλικά', Russian: 'Ρωσικά', Greek: 'Ελληνικά', Spanish: 'Ισπανικά' }
  };

  class SessionDirectory {
    constructor(containerId = 'session-directory-root', options = {}) {
      if (typeof options === 'string') {
        // Backwards-compatible signature: new SessionDirectory(id, dataPath)
        options = { dataPath: options };
      }

      this.container = document.getElementById(containerId);
      if (!this.container) {
        console.error(`SessionDirectory: Element #${containerId} not found.`);
        return;
      }

      const el = this.container;
      // Prefix used to resolve data + session hrefs from the host page ('' at root, '../' in a subfolder).
      this.basePath = options.basePath || el.getAttribute('data-base-path') || '';
      this.dataPath = this.basePath + (options.dataPath || el.getAttribute('data-data-path') || 'data/sessions.json');
      this.configPath = this.basePath + (options.configPath || el.getAttribute('data-config-path') || 'data/product-families.json');
      // When a scope format is set the directory only ever shows that event type
      // (e.g. only songs on the karaoke page) and the type filter is hidden.
      this.scopedFormat = options.format || el.getAttribute('data-format') || '';
      // A family scope is wider than a format: the Speaking Clubs schedule
      // must include its Long Reads reading strand.
      this.scopedFamily = options.family || el.getAttribute('data-scope-family') || '';

      this.sessions = [];
      this.filteredSessions = [];
      this.productConfig = null;
      this.familyByFormat = new Map();
      this.seriesByClub = new Map();
      this.familyById = new Map();
      this.strandById = new Map();
      this.pageSize = 48;
      this.visibleCount = 0;
      this.renderToken = 0;
      this.autoLoadObserver = null;
      this.loadingAll = false;
      this.searchTimer = null;
      this.lang = this.detectLang();
      this.labels = DIRECTORY_LABELS[this.lang] || DIRECTORY_LABELS.en;

      // Wishlist State (stored by href)
      this.savedHrefs = new Set();
      this.loadSavedHrefs();

      // Filter State
      this.state = {
        searchQuery: '',
        selectedLang: 'ALL',
        selectedType: this.scopedFamily ? 'ALL' : (this.scopedFormat || 'ALL'),
        selectedFamily: this.scopedFamily || 'ALL',
        selectedSeries: 'ALL',
        selectedLevel: null, // null means 'All Levels', string or Array for level filter
        wishlistOnly: false
      };

      this.readUrlParams();

      this.init();
    }

    detectLang() {
      const lang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
      return DIRECTORY_LABELS[lang] ? lang : 'en';
    }

    label(key, vars) {
      const dict = this.labels || DIRECTORY_LABELS.en;
      let text = dict[key] || DIRECTORY_LABELS.en[key] || key;
      if (vars) {
        Object.keys(vars).forEach(name => {
          text = text.replace(new RegExp('\\{' + name + '\\}', 'g'), String(vars[name]));
        });
      }
      return text;
    }

    familyLabel(family) {
      if (!family) return this.label('speakingClub');
      return (FAMILY_LABELS[this.lang] && FAMILY_LABELS[this.lang][family.id]) || family.label;
    }

    languageLabel(language) {
      if (!language) return this.label('languageNA');
      return (LANGUAGE_LABELS[this.lang] && LANGUAGE_LABELS[this.lang][language]) || language;
    }

    formatLabel(format) {
      return (FORMAT_LABELS[this.lang] && FORMAT_LABELS[this.lang][format]) || format;
    }

    showingText(count, shown) {
      if (count === 1 && (shown === undefined || shown === 1)) return this.label('showingOne');
      if (shown === undefined || shown >= count) return this.label('showingInitial', { total: count });
      return this.label('showing', { shown, total: count });
    }

    loadSavedHrefs() {
      try {
        const raw = localStorage.getItem('ce_wishlist');
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            this.savedHrefs = new Set(list);
          }
        }
      } catch (e) {}
    }

    saveSavedHrefs() {
      try {
        localStorage.setItem('ce_wishlist', JSON.stringify([...this.savedHrefs]));
      } catch (e) {}
    }

    readUrlParams() {
      if (typeof window === 'undefined' || !window.location) return;
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.has('q')) this.state.searchQuery = params.get('q').trim().toLowerCase();
        // A scoped directory is pinned to its format, so the URL cannot widen it.
        if (params.has('format') && !this.scopedFormat) this.state.selectedType = params.get('format');
        if (params.has('family') && !this.scopedFamily) this.state.selectedFamily = params.get('family') || 'ALL';
        if (params.has('series')) this.state.selectedSeries = params.get('series') || 'ALL';
        // Legacy deep links used the catalog club label rather than the series id.
        if (params.has('club') && !params.has('series')) this.state.selectedSeries = params.get('club');
        if (params.has('lang')) this.state.selectedLang = params.get('lang');
        if (params.has('level')) {
          const lvl = params.get('level');
          this.state.selectedLevel = lvl === 'ALL' ? null : lvl;
        }
        if (params.has('saved') && params.get('saved') === 'true') {
          this.state.wishlistOnly = true;
        }
      } catch (e) {}
    }

    updateUrlParams() {
      if (typeof window === 'undefined' || !window.history || !window.location) return;
      try {
        // Start from the current query so other features keep their deep-link
        // parameters (the daily wheel uses band, date and prompt).
        const params = new URLSearchParams(window.location.search);
        params.delete('q');
        params.delete('format');
        params.delete('family');
        params.delete('series');
        params.delete('club');
        params.delete('lang');
        params.delete('level');
        params.delete('saved');
        if (this.state.searchQuery) params.set('q', this.state.searchQuery);
        if (this.state.selectedType !== 'ALL') params.set('format', this.state.selectedType);
        if (!this.scopedFamily && this.state.selectedFamily !== 'ALL') params.set('family', this.state.selectedFamily);
        if (this.state.selectedSeries !== 'ALL') params.set('series', this.state.selectedSeries);
        if (this.state.selectedLang !== 'ALL') params.set('lang', this.state.selectedLang);
        if (this.state.selectedLevel) {
          params.set('level', Array.isArray(this.state.selectedLevel) ? this.state.selectedLevel.join('-') : this.state.selectedLevel);
        }
        if (this.state.wishlistOnly) params.set('saved', 'true');

        const newSearch = params.toString();
        const newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash;
        window.history.replaceState(null, '', newUrl);
      } catch (e) {}
    }

    async init() {
      this.renderSkeleton();
      await this.loadData();
      this.renderUI();
      this.bindEvents();
      this.bindBackToTopEvents();
      this.bindScrollspyEvents();
      this.bindQuickStartLinks();
      this.syncControlsWithState();
      this.applyFilters();
    }

    renderSkeleton() {
      this.container.innerHTML = `
        <div class="sd-container">
          <div class="sd-filter-bar" style="opacity: 0.6;">
            <div style="padding: 1rem; text-align: center; font-weight: 600; color: var(--ink-muted);">
              ${this.label('loading')}
            </div>
          </div>
        </div>
      `;
    }

    async loadData() {
      try {
        let response = await fetch(this.dataPath);
        if (!response.ok) {
          // Fallback path attempt if relative path differs
          response = await fetch('events/' + this.dataPath);
        }
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        this.sessions = await response.json();
      } catch (err) {
        console.error('SessionDirectory: Error loading sessions data:', err);
        this.container.innerHTML = `
          <div class="sd-container">
            <div class="sd-empty-state">
              <span class="sd-empty-icon"></span>
              <h3 class="sd-empty-title">${this.label('loadErrorTitle')}</h3>
              <p class="sd-empty-msg">${this.label('loadErrorBody')}</p>
            </div>
          </div>
        `;
        return;
      }

      // The product config is small and optional: if it is unavailable the
      // directory still works with its legacy format/language/level filters.
      try {
        const configResponse = await fetch(this.configPath);
        if (configResponse.ok) {
          this.productConfig = await configResponse.json();
        }
      } catch (err) {
        console.warn('SessionDirectory: product config unavailable:', err);
      }
      this.buildProductMaps();
    }

    buildProductMaps() {
      this.familyByFormat = new Map();
      this.seriesByClub = new Map();
      this.familyById = new Map();
      this.strandById = new Map();

      const families = this.productConfig && Array.isArray(this.productConfig.families)
        ? this.productConfig.families
        : [];
      for (const family of families) {
        this.familyById.set(family.id, family);
        for (const format of family.formats || []) {
          this.familyByFormat.set(format, family.id);
        }
        for (const strand of family.strands || []) {
          this.strandById.set(strand.id, Object.assign({ familyId: family.id }, strand));
          this.seriesByClub.set(strand.catalog_club, strand.id);
        }
        if (family.catalog_club) {
          this.seriesByClub.set(family.catalog_club, family.series_id || family.id);
        }
      }

      // Legacy ?club= values use the catalog label; normalise them to a strand id.
      if (this.state.selectedSeries !== 'ALL' && !this.strandById.has(this.state.selectedSeries)) {
        for (const [club, seriesId] of this.seriesByClub.entries()) {
          if (club === this.state.selectedSeries) {
            this.state.selectedSeries = seriesId;
            break;
          }
        }
      }
    }

    familyIdFor(session) {
      return this.familyByFormat.get(session.format) || null;
    }

    seriesIdFor(session) {
      return this.seriesByClub.get(session.club) || null;
    }

    shouldShowSeries() {
      if (!this.strandById.size) return false;
      if (this.scopedFamily === 'speaking-clubs' || this.scopedFormat === 'Speaking Club') return true;
      return !this.scopedFormat && !this.scopedFamily && this.state.selectedFamily === 'speaking-clubs';
    }

    renderUI() {
      const languageCounts = new Map();
      const familyCounts = new Map();
      const seriesCounts = new Map();
      for (const session of this.sessions) {
        if (session.lang) languageCounts.set(session.lang, (languageCounts.get(session.lang) || 0) + 1);
        const familyId = this.familyIdFor(session);
        if (familyId) familyCounts.set(familyId, (familyCounts.get(familyId) || 0) + 1);
        const seriesId = this.seriesIdFor(session);
        if (seriesId) seriesCounts.set(seriesId, (seriesCounts.get(seriesId) || 0) + 1);
      }

      const configuredLanguageLabels = this.productConfig && Array.isArray(this.productConfig.languages)
        ? this.productConfig.languages.map(language => language.label).filter(label => languageCounts.has(label))
        : [];
      const languageLabels = [...new Set([...configuredLanguageLabels, ...languageCounts.keys()])];

      const configuredFamilies = this.productConfig && Array.isArray(this.productConfig.families)
        ? this.productConfig.families
        : [];
      const familyOptions = configuredFamilies.map(family => {
        const count = familyCounts.get(family.id) || 0;
        return `<option value="${this.escapeAttr(family.id)}"${count === 0 ? ' disabled' : ''}>${this.escapeText(this.familyLabel(family))} (${count})</option>`;
      }).join('');

      const speakingFamily = this.familyById.get('speaking-clubs');
      const speakingStrands = speakingFamily && Array.isArray(speakingFamily.strands) ? speakingFamily.strands : [];
      const speakingCount = familyCounts.get('speaking-clubs') || 0;
      const strandOptions = speakingStrands.map(strand => {
        const count = seriesCounts.get(strand.id) || 0;
        return `<option value="${this.escapeAttr(strand.id)}"${count === 0 ? ' disabled' : ''}>${this.escapeText(strand.label)} (${count})</option>`;
      }).join('');
      const seriesVisible = this.shouldShowSeries();

      const levelGroups = [
        { label: 'A1', value: 'A1' },
        { label: 'A2', value: 'A2' },
        { label: 'B1', value: 'B1' },
        { label: 'B2', value: 'B2' },
        { label: 'C1–C2', value: 'C1-C2' }
      ];

      this.container.innerHTML = `
        <div class="sd-container">
          <section class="sd-filter-bar" aria-label="${this.label('filterAria')}">
            <div class="sd-filter-top-row">
              <div class="sd-controls-group">
                <!-- Search Input -->
                <div class="sd-search-wrapper">
                  <span class="sd-search-icon" aria-hidden="true"></span>
                  <input
                    type="text"
                    id="sd-search"
                    class="sd-search-input"
                    placeholder="${this.label('searchPlaceholder')}"
                    aria-label="${this.label('searchAria')}"
                    autocomplete="off"
                  />
                </div>

                <!-- Product family. A family is the five-product layer; a speaking
                     club's level or theme is a strand inside Speaking Clubs. -->
                ${this.scopedFormat || this.scopedFamily ? '' : `
                <div class="sd-select-wrapper sd-family-wrapper">
                  <select id="sd-family-select" class="sd-select" aria-label="${this.label('familyAria')}">
                    <option value="ALL">${this.label('allProducts')} (${this.sessions.length})</option>
                    ${familyOptions}
                  </select>
                </div>`}

                <!-- Strand selector: only Speaking Clubs has strands. -->
                ${speakingStrands.length ? `
                <div id="sd-series-wrapper" class="sd-select-wrapper sd-speaking-clubs-wrapper${seriesVisible ? ' visible' : ' hidden'}" aria-hidden="${seriesVisible ? 'false' : 'true'}">
                  <select id="sd-series-select" class="sd-select" aria-label="${this.label('strandAria')}">
                    <option value="ALL">${this.label('allStrands')} (${speakingCount})</option>
                    ${strandOptions}
                  </select>
                </div>` : ''}

                <!-- Language Select -->
                <div class="sd-select-wrapper">
                  <select id="sd-lang-select" class="sd-select" aria-label="${this.label('languageAria')}">
                    <option value="ALL">${this.label('allLanguages')} (${this.sessions.length})</option>
                    ${languageLabels.map(lang => `<option value="${this.escapeAttr(lang)}">${this.escapeText(this.languageLabel(lang))} (${languageCounts.get(lang)})</option>`).join('')}
                  </select>
                </div>
              </div>

              <!-- Result Count and Reset Button -->
              <div class="sd-results-wrapper" style="display: flex; align-items: center; gap: 0.75rem;">
                <div id="sd-results-count" class="sd-results-count" aria-live="polite">
                  ${this.showingText(this.sessions.length)}
                </div>
                <button
                  type="button"
                  id="sd-active-reset-btn"
                  class="sd-active-reset-btn hidden"
                  aria-label="${this.label('resetAria')}"
                  title="${this.label('resetTitle')}"
                >
                  ${this.label('reset')}
                </button>
              </div>
            </div>

            <!-- Level Pills Row -->
            <div class="sd-pills-row" role="group" aria-label="${this.label('levelAria')}">
              <span class="sd-pills-label">${this.label('levelLabel')}</span>
              <button
                type="button"
                class="sd-pill active"
                data-level="ALL"
                aria-pressed="true"
              >
                ${this.label('allLevels')}
              </button>
              ${levelGroups.map(lg => `
                <button
                  type="button"
                  class="sd-pill"
                  data-level="${lg.value}"
                  aria-pressed="false"
                >
                  ${lg.label}
                </button>
              `).join('')}
              <button
                type="button"
                class="sd-pill"
                data-level="UNSPECIFIED"
                aria-pressed="false"
              >
                ${this.label('notSpecified')}
              </button>
              <button
                type="button"
                class="sd-pill sd-pill-wishlist"
                data-level="WISHLIST"
                aria-pressed="false"
                style="margin-left: auto; background: var(--honey-pale, #fff8e7); border-color: rgba(148, 94, 5, 0.25); color: var(--honey-dark, #7d4d03);"
              >
                ${this.label('saved')} (<span id="sd-wishlist-count">${this.savedHrefs.size}</span>)
              </button>
            </div>
          </section>

          <!-- Cards Grid Container -->
          <div id="sd-cards-grid" class="sd-cards-grid" role="region" aria-label="${this.label('resultsAria')}"></div>
        </div>
      `;

      // Cache DOM references
      this.searchInput = this.container.querySelector('#sd-search');
      this.familySelect = this.container.querySelector('#sd-family-select');
      this.seriesWrapper = this.container.querySelector('#sd-series-wrapper');
      this.seriesSelect = this.container.querySelector('#sd-series-select');
      this.langSelect = this.container.querySelector('#sd-lang-select');
      this.resultsCount = this.container.querySelector('#sd-results-count');
      this.activeResetBtn = this.container.querySelector('#sd-active-reset-btn');
      this.cardsGrid = this.container.querySelector('#sd-cards-grid');
      this.pillButtons = this.container.querySelectorAll('.sd-pill');
    }

    syncControlsWithState() {
      if (this.searchInput && this.state.searchQuery) {
        this.searchInput.value = this.state.searchQuery;
      }
      if (this.familySelect && this.state.selectedFamily !== 'ALL') {
        this.familySelect.value = this.state.selectedFamily;
      }
      if (this.seriesSelect && this.state.selectedSeries !== 'ALL') {
        this.seriesSelect.value = this.state.selectedSeries;
      }
      this.updateSeriesVisibility();
      if (this.langSelect && this.state.selectedLang !== 'ALL') {
        this.langSelect.value = this.state.selectedLang;
      }
      this.updatePillsUI();
    }

    updateSeriesVisibility() {
      if (!this.seriesWrapper) return;
      const show = this.shouldShowSeries();
      this.seriesWrapper.classList.toggle('hidden', !show);
      this.seriesWrapper.classList.toggle('visible', show);
      this.seriesWrapper.setAttribute('aria-hidden', show ? 'false' : 'true');
      if (!show && this.seriesSelect) {
        this.seriesSelect.value = 'ALL';
      }
    }

    updateFacetCounts() {
      const { selectedType, selectedFamily, selectedSeries, selectedLang } = this.state;
      const base = session => (selectedType === 'ALL' || session.format === selectedType);

      if (this.familySelect) {
        const familyBase = this.sessions.filter(s => base(s) && (selectedLang === 'ALL' || s.lang === selectedLang));
        const allOption = this.familySelect.querySelector('option[value="ALL"]');
        if (allOption) allOption.textContent = `${this.label('allProducts')} (${familyBase.length})`;
        for (const option of this.familySelect.options) {
          if (option.value === 'ALL') continue;
          const count = familyBase.filter(s => this.familyIdFor(s) === option.value).length;
          const label = this.familyLabel(this.familyById.get(option.value)) || option.textContent.replace(/ \(\d+\)$/, '');
          option.textContent = `${label} (${count})`;
          option.disabled = count === 0;
        }
      }

      if (this.seriesSelect) {
        const seriesFamily = selectedFamily === 'ALL' ? 'speaking-clubs' : selectedFamily;
        const seriesBase = this.sessions.filter(s =>
          base(s) &&
          this.familyIdFor(s) === seriesFamily &&
          (selectedLang === 'ALL' || s.lang === selectedLang)
        );
        const allOption = this.seriesSelect.querySelector('option[value="ALL"]');
        if (allOption) allOption.textContent = `${this.label('allStrands')} (${seriesBase.length})`;
        for (const option of this.seriesSelect.options) {
          if (option.value === 'ALL') continue;
          const count = seriesBase.filter(s => this.seriesIdFor(s) === option.value).length;
          const label = this.strandById.get(option.value)?.label || option.textContent.replace(/ \(\d+\)$/, '');
          option.textContent = `${label} (${count})`;
          option.disabled = count === 0;
        }
      }

      if (this.langSelect) {
        const langBase = this.sessions.filter(s =>
          base(s) &&
          (selectedFamily === 'ALL' || this.familyIdFor(s) === selectedFamily) &&
          (selectedSeries === 'ALL' || this.seriesIdFor(s) === selectedSeries)
        );
        const allOption = this.langSelect.querySelector('option[value="ALL"]');
        if (allOption) allOption.textContent = `${this.label('allLanguages')} (${langBase.length})`;
        for (const option of this.langSelect.options) {
          if (option.value === 'ALL') continue;
          const count = langBase.filter(s => s.lang === option.value).length;
          option.textContent = `${this.languageLabel(option.value)} (${count})`;
        }
      }
    }

    bindEvents() {
      // Active reset button
      if (this.activeResetBtn) {
        this.activeResetBtn.addEventListener('click', () => {
          this.resetFilters();
        });
      }

      // Live search input. 705 sessions are cheap to filter but re-rendering
      // on every keystroke makes the directory feel jumpy on slow phones.
      if (this.searchInput) {
        this.searchInput.addEventListener('input', (e) => {
          const value = e.target.value.trim().toLowerCase();
          window.clearTimeout(this.searchTimer);
          this.searchTimer = window.setTimeout(() => {
            this.state.searchQuery = value;
            this.applyFilters();
          }, 140);
        });
      }

      // Product family selection
      if (this.familySelect) {
        this.familySelect.addEventListener('change', (e) => {
          this.state.selectedFamily = e.target.value;
          this.state.selectedSeries = 'ALL';
          if (this.seriesSelect) this.seriesSelect.value = 'ALL';
          this.updateSeriesVisibility();
          this.applyFilters();
        });
      }

      // Speaking Clubs strand selection
      if (this.seriesSelect) {
        this.seriesSelect.addEventListener('change', (e) => {
          this.state.selectedSeries = e.target.value;
          this.applyFilters();
        });
      }

      // Language selection
      if (this.langSelect) {
        this.langSelect.addEventListener('change', (e) => {
          this.state.selectedLang = e.target.value;
          this.applyFilters();
        });
      }

      // Card actions are delegated because the result list is paginated.
      if (this.cardsGrid) {
        this.cardsGrid.addEventListener('click', (e) => {
          const bookmark = e.target.closest('.sd-bookmark-btn');
          if (bookmark) {
            e.preventDefault();
            e.stopPropagation();
            const href = bookmark.getAttribute('data-href');
            if (!href) return;
            const nowSaved = !this.savedHrefs.has(href);
            if (nowSaved) this.savedHrefs.add(href);
            else this.savedHrefs.delete(href);
            this.saveSavedHrefs();
            this.updatePillsUI();
            if (this.state.wishlistOnly) {
              this.applyFilters();
              return;
            }
            bookmark.classList.toggle('saved', nowSaved);
            bookmark.textContent = nowSaved ? '★' : '☆';
            bookmark.setAttribute('aria-pressed', nowSaved ? 'true' : 'false');
            bookmark.setAttribute('aria-label', nowSaved ? this.label('removeWishlist') : this.label('saveWishlist'));
            bookmark.setAttribute('title', nowSaved ? this.label('removeSaved') : this.label('saveSession'));
            return;
          }

          if (e.target.closest('.sd-load-all')) {
            this.showAll();
            return;
          }

          if (e.target.closest('.sd-load-more')) {
            this.showMore();
            return;
          }

          if (e.target.closest('#sd-clear-filters')) {
            this.resetFilters();
          }
        });
      }

      // Level Pills toggle logic
      if (this.pillButtons) {
        this.pillButtons.forEach(btn => {
          btn.addEventListener('click', () => {
            const targetLevel = btn.getAttribute('data-level');

            if (targetLevel === 'WISHLIST') {
              this.state.wishlistOnly = !this.state.wishlistOnly;
              this.state.selectedLevel = null;
            } else if (targetLevel === 'ALL') {
              this.state.selectedLevel = null;
              this.state.wishlistOnly = false;
            } else if (this.state.selectedLevel === targetLevel) {
              // Toggle off if already selected
              this.state.selectedLevel = null;
            } else {
              this.state.selectedLevel = targetLevel;
              this.state.wishlistOnly = false;
            }

            this.updatePillsUI();
            this.applyFilters();
          });
        });
      }
    }

    bindQuickStartLinks() {
      const qsLinks = document.querySelectorAll('.qs-level-link');
      qsLinks.forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const group = link.getAttribute('data-level-group');
          if (group === 'A1-A2') {
            this.state.selectedLevel = ['A1', 'A2'];
          } else if (group === 'B1-B2') {
            this.state.selectedLevel = ['B1', 'B2'];
          } else if (group === 'B2-C2') {
            this.state.selectedLevel = ['B2', 'C1', 'C2'];
          }
          this.updatePillsUI();
          this.applyFilters();
          const browseSection = document.getElementById('browse') || document.getElementById('browse-section');
          if (browseSection) {
            browseSection.scrollIntoView({ behavior: 'smooth' });
          }
        });
      });
    }

    bindBackToTopEvents() {
      const backToTopBtn = document.getElementById('sd-back-to-top');
      if (!backToTopBtn) return;

      window.addEventListener('scroll', () => {
        if (window.scrollY > 500) {
          backToTopBtn.classList.add('visible');
        } else {
          backToTopBtn.classList.remove('visible');
        }
      });

      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    bindScrollspyEvents() {
      const jumpLinks = document.querySelectorAll('.sd-jump-link');
      const sections = [
        document.getElementById('onboarding-guide'),
        document.getElementById('upcoming'),
        document.getElementById('types'),
        document.getElementById('browse'),
        document.getElementById('browse-section'),
        document.getElementById('join')
      ].filter(Boolean);

      // Smooth scroll on jump link click
      jumpLinks.forEach(link => {
        link.addEventListener('click', (e) => {
          const href = link.getAttribute('href');
          if (href && href.startsWith('#')) {
            e.preventDefault();
            const targetEl = document.querySelector(href);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth' });
            }
          }
        });
      });

      // Scrollspy highlight on scroll
      window.addEventListener('scroll', () => {
        let currentSectionId = '';
        const scrollPosition = window.scrollY + 180;

        sections.forEach(sec => {
          const top = sec.offsetTop;
          const height = sec.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            currentSectionId = sec.id;
          }
        });

        jumpLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href === '#' + currentSectionId) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      });
    }

    updatePillsUI() {
      this.pillButtons.forEach(btn => {
        const lvl = btn.getAttribute('data-level');
        let isActive = false;

        if (lvl === 'WISHLIST') {
          isActive = this.state.wishlistOnly;
        } else if (this.state.wishlistOnly) {
          isActive = false;
        } else if (this.state.selectedLevel === null) {
          isActive = (lvl === 'ALL');
        } else if (Array.isArray(this.state.selectedLevel)) {
          const serialized = this.state.selectedLevel.join('-');
          isActive = (lvl === serialized || (lvl === 'A1' && serialized === 'A1') || (lvl === 'C1-C2' && serialized === 'C1-C2'));
        } else {
          isActive = (lvl === this.state.selectedLevel);
        }

        if (isActive) {
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
        } else {
          btn.classList.remove('active');
          btn.setAttribute('aria-pressed', 'false');
        }
      });

      const countEl = document.getElementById('sd-wishlist-count');
      if (countEl) {
        countEl.textContent = this.savedHrefs.size;
      }
    }

    isAnyFilterActive() {
      return (
        !!this.state.searchQuery ||
        this.state.selectedLang !== 'ALL' ||
        // A scoped format is the page's default, not a user filter.
        (!this.scopedFormat && !this.scopedFamily && this.state.selectedType !== 'ALL') ||
        (!this.scopedFamily && this.state.selectedFamily !== 'ALL') ||
        this.state.selectedSeries !== 'ALL' ||
        this.state.selectedLevel !== null ||
        this.state.wishlistOnly
      );
    }

    applyFilters() {
      this.updateUrlParams();

      if (this.activeResetBtn) {
        if (this.isAnyFilterActive()) {
          this.activeResetBtn.classList.remove('hidden');
          this.activeResetBtn.classList.add('visible');
        } else {
          this.activeResetBtn.classList.remove('visible');
          this.activeResetBtn.classList.add('hidden');
        }
      }

      const { searchQuery, selectedLang, selectedType, selectedFamily, selectedSeries, selectedLevel, wishlistOnly } = this.state;

      this.filteredSessions = this.sessions.filter(session => {
        if (wishlistOnly && !this.savedHrefs.has(session.href)) {
          return false;
        }

        // Search query filter (title, club, theme_area, or sub_topic)
        if (searchQuery) {
          const matchTitle = session.title && session.title.toLowerCase().includes(searchQuery);
          const matchClub = session.club && session.club.toLowerCase().includes(searchQuery);
          const matchTheme = session.theme_area && session.theme_area.toLowerCase().includes(searchQuery);
          const matchSub = session.sub_topic && session.sub_topic.toLowerCase().includes(searchQuery);
          if (!matchTitle && !matchClub && !matchTheme && !matchSub) return false;
        }

        // Product family filter
        if (selectedFamily !== 'ALL' && this.familyIdFor(session) !== selectedFamily) {
          return false;
        }

        // Speaking Clubs strand filter
        if (selectedSeries !== 'ALL') {
          const seriesId = this.seriesIdFor(session);
          if (seriesId !== selectedSeries && session.club !== selectedSeries) return false;
        }

        // Legacy ?format= deep links still scope by event format.
        if (selectedType !== 'ALL' && session.format !== selectedType) {
          return false;
        }

        // Language filter
        if (selectedLang !== 'ALL') {
          if (session.lang !== selectedLang) return false;
        }

        // Level filter
        if (selectedLevel !== null) {
          const sessionLevels = session.level
            ? String(session.level).match(/\b(A1|A1|A2|B1|B2|C1|C2)\b/g) || []
            : [];
          if (selectedLevel === 'UNSPECIFIED') {
            if (sessionLevels.length > 0) return false;
          } else if (selectedLevel === 'A1') {
            if (!sessionLevels.some(l => l === 'A1' || l === 'A1')) return false;
          } else if (selectedLevel === 'C1-C2') {
            if (!sessionLevels.some(l => l === 'C1' || l === 'C2')) return false;
          } else if (Array.isArray(selectedLevel)) {
            if (!sessionLevels.some(level => selectedLevel.includes(level))) return false;
          } else {
            if (!sessionLevels.includes(selectedLevel)) return false;
          }
        }

        return true;
      });

      this.updateFacetCounts();
      this.renderResults();
    }

    renderResults() {
      this.renderToken++;
      this.loadingAll = false;
      this.disconnectAutoLoad();
      const count = this.filteredSessions.length;
      if (!this.cardsGrid) {
        this.updateResultsCount();
        return;
      }

      if (count === 0) {
        this.visibleCount = 0;
        this.updateResultsCount();
        this.cardsGrid.style.display = 'block';
        this.cardsGrid.innerHTML = `
          <div class="sd-empty-state">
            <span class="sd-empty-icon"></span>
            <h3 class="sd-empty-title">${this.label('noResultsTitle')}</h3>
            <p class="sd-empty-msg">
              ${this.label('noResultsBody')}
            </p>
            <button type="button" id="sd-clear-filters" class="sd-empty-clear-btn">
              ${this.label('clearFilters')}
            </button>
          </div>
        `;
        return;
      }

      this.cardsGrid.style.display = 'grid';
      this.visibleCount = Math.min(this.pageSize, count);
      this.cardsGrid.innerHTML = this.cardsHtml(0, this.visibleCount) + this.loadMoreHtml(count);
      this.updateResultsCount();
      this.setupAutoLoad();
    }

    disconnectAutoLoad() {
      if (this.autoLoadObserver) {
        this.autoLoadObserver.disconnect();
        this.autoLoadObserver = null;
      }
    }

    // Loading the next page as the reader approaches the end keeps the
    // directory scrollable without forcing a click for every 48 cards.
    setupAutoLoad() {
      this.disconnectAutoLoad();
      if (this.loadingAll || typeof window.IntersectionObserver !== 'function' || !this.cardsGrid) return;
      const wrap = this.cardsGrid.querySelector('.sd-load-more-wrap');
      if (!wrap) return;
      this.autoLoadObserver = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        this.disconnectAutoLoad();
        if (this.visibleCount < this.filteredSessions.length) this.showMore();
      }, { rootMargin: '800px 0px' });
      this.autoLoadObserver.observe(wrap);
    }

    updateResultsCount() {
      if (!this.resultsCount) return;
      const count = this.filteredSessions.length;
      const shown = Math.min(this.visibleCount, count);
      this.resultsCount.textContent = count === 1 && shown === 1
        ? this.label('showingOne')
        : this.label('showing', { shown, total: count });
    }

    cardsHtml(start, end) {
      return this.filteredSessions.slice(start, end).map(session => this.renderCardHTML(session)).join('');
    }

    loadMoreHtml(count) {
      const remaining = count - this.visibleCount;
      if (remaining <= 0) return '';
      const next = Math.min(this.pageSize, remaining);
      return `
        <div class="sd-load-more-wrap">
          <div class="sd-load-more-actions">
            <button type="button" class="sd-load-more">
              ${this.label('showMore', { next })}
            </button>
            <button type="button" class="sd-load-more sd-load-all">
              ${this.label('showAll', { total: count })}
            </button>
          </div>
          <p class="sd-load-more-note" aria-live="polite">${this.label('showingOf', { shown: this.visibleCount, total: count })}</p>
        </div>
      `;
    }

    showMore() {
      if (!this.cardsGrid || this.loadingAll) return;
      this.disconnectAutoLoad();
      const token = this.renderToken;
      const count = this.filteredSessions.length;
      const start = this.visibleCount;
      const end = Math.min(start + this.pageSize, count);
      if (start >= end) return;

      const wrap = this.cardsGrid.querySelector('.sd-load-more-wrap');
      if (wrap) wrap.remove();
      this.visibleCount = end;
      this.cardsGrid.insertAdjacentHTML('beforeend', this.cardsHtml(start, end) + this.loadMoreHtml(count));
      this.updateResultsCount();
      if (token === this.renderToken) this.setupAutoLoad();
    }

    // "Show all" appends in frames so a 705-card catalogue does not freeze
    // the main thread while the reader is still looking at the page.
    showAll() {
      if (!this.cardsGrid || this.loadingAll) return;
      const token = this.renderToken;
      const count = this.filteredSessions.length;
      if (this.visibleCount >= count) {
        const stale = this.cardsGrid.querySelector('.sd-load-more-wrap');
        if (stale) stale.remove();
        return;
      }

      this.loadingAll = true;
      this.disconnectAutoLoad();
      const wrap = this.cardsGrid.querySelector('.sd-load-more-wrap');
      if (wrap) wrap.remove();

      const chunk = 96;
      const step = () => {
        if (token !== this.renderToken) { this.loadingAll = false; return; }
        const start = this.visibleCount;
        const end = Math.min(start + chunk, count);
        if (start < end) {
          this.cardsGrid.insertAdjacentHTML('beforeend', this.cardsHtml(start, end));
          this.visibleCount = end;
          this.updateResultsCount();
        }
        if (end < count) {
          window.requestAnimationFrame(step);
        } else {
          this.loadingAll = false;
          this.setupAutoLoad();
        }
      };
      window.requestAnimationFrame(step);
    }

    getStructureSignature(session) {
      const club = session.club || '';
      const format = session.format || '';

      if (format === 'Cinema Club' || club === 'Cinema Club') {
        return { icon: '', label: 'Scene Screening & Cultural Analysis' };
      }
      if (format === 'Karaoke Club' || club === 'Karaoke Club') {
        return { icon: '', label: 'Lyric Deconstruction & Rhythm Practice' };
      }
      if (format === 'Long Read' || club === 'Long Reads') {
        return { icon: '', label: 'Literary Parlor Ledger & Extended Text' };
      }
      if (format === 'Games' || club === 'Game Evenings') {
        return { icon: '', label: 'Parlor Play & Boardgame Immersion' };
      }
      if (club === 'Keeping Up with Science') {
        return { icon: '', label: 'Peer-Reviewed Research & Future Speculation' };
      }
      if (club === "I Couldn't Help But Wonder") {
        return { icon: '', label: 'Philosophical Dilemmas & Introspection' };
      }
      if (club === 'Debatable & Relatable') {
        return { icon: '', label: 'Structured Debates & Flash Voting' };
      }
      if (club === 'Mind Matters') {
        return { icon: '', label: 'Subconscious Profiles & Behavioral Prompts' };
      }
      if (club === 'The Greatest Quotes') {
        return { icon: '', label: "Café Debates & Philosophers' Ledger" };
      }
      if (club === "Let's Celebrate") {
        return { icon: '', label: 'Festivity Traditions & Cultural Customs' };
      }
      if (club === 'My Life With & Without') {
        return { icon: '', label: 'Life Ledger & Counterfactual Reflections' };
      }
      if (club === 'If You Were') {
        return { icon: '', label: 'Perspective Mirror & Role Immersions' };
      }
      return { icon: '', label: 'Warm-up · Theoretical Rounds · Fluency Outro' };
    }

    renderCardHTML(session) {
      const levelLabel = session.level ? session.level : this.label('allLevelsCard');
      const langLabel = session.lang ? this.languageLabel(session.lang) : this.label('languageNA');
      const formatLabel = session.format ? this.formatLabel(session.format) : this.label('speakingClub');
      const familyId = this.familyIdFor(session);
      const family = familyId ? this.familyById.get(familyId) : null;
      const familyLabel = family ? this.familyLabel(family) : formatLabel;
      const seriesId = this.seriesIdFor(session);
      const isBookmarked = this.savedHrefs.has(session.href);
      const signature = this.getStructureSignature(session);
      const href = this.basePath + session.href;

      return `
        <article class="sd-card" data-club="${this.escapeAttr(session.club || '')}" data-format="${this.escapeAttr(session.format || '')}" data-family="${this.escapeAttr(familyId || '')}" data-series="${this.escapeAttr(seriesId || '')}">
          <button
            type="button"
            class="sd-bookmark-btn ${isBookmarked ? 'saved' : ''}"
            data-href="${this.escapeAttr(session.href)}"
            aria-pressed="${isBookmarked ? 'true' : 'false'}"
            aria-label="${isBookmarked ? this.label('removeWishlist') : this.label('saveWishlist')}"
            title="${isBookmarked ? this.label('removeSaved') : this.label('saveSession')}"
            style="position: absolute; top: 1rem; right: 1rem; width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: none; font-size: 1.25rem; cursor: pointer; transition: transform 0.2s ease; z-index: 2;"
          >
            ${isBookmarked ? '★' : '☆'}
          </button>

          <div class="sd-card-badges" style="padding-right: 3rem; display: flex; flex-wrap: wrap; gap: 4px;">
            <span class="sd-badge sd-badge-family">${this.escapeText(familyLabel)}</span>
            <span class="sd-badge sd-badge-level">${this.escapeText(levelLabel)}</span>
            <span class="sd-badge sd-badge-format">${this.escapeText(formatLabel)}</span>
            <span class="sd-badge sd-badge-lang">${this.escapeText(langLabel)}</span>
            ${session.theme_area ? `<span class="sd-badge sd-badge-theme" style="background: rgba(15, 110, 86, 0.1); color: #0F6E56; font-weight: 600;">${this.escapeText(session.theme_area)}</span>` : ""}
            ${session.sub_topic ? `<span class="sd-badge sd-badge-subtopic" style="background: rgba(0, 0, 0, 0.05); color: var(--ink-soft); font-size: 0.75rem;">${this.escapeText(session.sub_topic)}</span>` : ""}
          </div>

          <p class="sd-card-club">${signature.icon} ${this.escapeText(session.club)}</p>

          <h3 class="sd-card-title">
            <a href="${this.escapeAttr(href)}">${this.escapeText(session.title)}</a>
          </h3>

          <div class="sd-structure-tag">
            <span>${signature.icon}</span>
            <span>${this.escapeText(signature.label)}</span>
          </div>

          <div class="sd-card-footer">
            <a href="${this.escapeAttr(href)}" class="sd-card-link-btn" aria-label="${this.label('exploreAria', { title: this.escapeAttr(session.title) })}">
              ${this.label('explore')}
            </a>
          </div>
        </article>
      `;
    }

    resetFilters() {
      this.state = {
        searchQuery: '',
        selectedLang: 'ALL',
        selectedType: this.scopedFamily ? 'ALL' : (this.scopedFormat || 'ALL'),
        selectedFamily: this.scopedFamily || 'ALL',
        selectedSeries: 'ALL',
        selectedLevel: null,
        wishlistOnly: false
      };

      if (this.searchInput) this.searchInput.value = '';
      if (this.familySelect) this.familySelect.value = 'ALL';
      if (this.seriesSelect) this.seriesSelect.value = 'ALL';
      this.updateSeriesVisibility();
      if (this.langSelect) this.langSelect.value = 'ALL';

      this.updatePillsUI();
      this.applyFilters();
    }

    escapeText(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    escapeAttr(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
  }

  // Auto-initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.sessionDirectory = new SessionDirectory();
    });
  } else {
    window.sessionDirectory = new SessionDirectory();
  }
})();
