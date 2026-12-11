/**
 * COSYevents Shared Language Module (window.CosyLang)
 * Handles "Practise in" language switcher, My Languages storage,
 * cross-language page mapping, "Also available in" banners,
 * and "Not available in <Lang>" notices.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { module.exports.init(); });
      } else {
        module.exports.init();
      }
    }
  } else {
    root.CosyLang = factory();
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { root.CosyLang.init(); });
      } else {
        root.CosyLang.init();
      }
    }
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANG_CONFIG = {
    en: { code: 'en', name: 'English', nativeName: 'English' },
    fr: { code: 'fr', name: 'French', nativeName: 'Français' },
    it: { code: 'it', name: 'Italian', nativeName: 'Italiano' },
    ru: { code: 'ru', name: 'Russian', nativeName: 'Русский' },
    el: { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' }
  };

  var LANG_ORDER = ['en', 'fr', 'it', 'ru', 'el'];

  var UI_STRINGS = {
    en: {
      practise_label: "Practise in:",
      menu_header: "Practise Languages",
      trigger_aria: "All languages menu",
      remove_btn: "Remove",
      remove_aria: "Remove {name} from My Languages",
      also_available: "Also available in:",
      in_your_langs: "In your languages",
      resume_text: "Continue in {lang} →",
      dismiss_aria: "Dismiss",
      english_page: "(in English)",
      english_page_badge: "EN"
    },
    fr: {
      practise_label: "Je pratique :",
      menu_header: "Langues pratiquées",
      trigger_aria: "Menu de toutes les langues",
      remove_btn: "Retirer",
      remove_aria: "Retirer {name} de Mes langues",
      also_available: "Aussi disponible en :",
      in_your_langs: "Dans vos langues",
      resume_text: "Continuer en {lang} →",
      dismiss_aria: "Masquer",
      english_page: "(en anglais)",
      english_page_badge: "EN"
    },
    it: {
      practise_label: "Pratico :",
      menu_header: "Lingue praticate",
      trigger_aria: "Menu di tutte le lingue",
      remove_btn: "Rimuovi",
      remove_aria: "Rimuovi {name} dalle Mie lingue",
      also_available: "Disponibile anche in:",
      in_your_langs: "Nelle tue lingue",
      resume_text: "Continua in {lang} →",
      dismiss_aria: "Ignora",
      english_page: "(in inglese)",
      english_page_badge: "EN"
    },
    ru: {
      practise_label: "Я практикую:",
      menu_header: "Языки практики",
      trigger_aria: "Меню всех языков",
      remove_btn: "Удалить",
      remove_aria: "Удалить {name} из Моих языков",
      also_available: "Также доступно на:",
      in_your_langs: "В ваших языках",
      resume_text: "Продолжить на {lang} →",
      dismiss_aria: "Скрыть",
      english_page: "(на английском)",
      english_page_badge: "EN"
    },
    el: {
      practise_label: "Εξασκούμαι σε:",
      menu_header: "Γλώσσες εξάσκησης",
      trigger_aria: "Μενού όλων των γλωσσών",
      remove_btn: "Αφαίρεση",
      remove_aria: "Αφαίρεση {name} από τις Γλώσσες μου",
      also_available: "Διαθέσιμο επίσης σε:",
      in_your_langs: "Στις γλώσσες σας",
      resume_text: "Συνέχεια στα {lang} →",
      dismiss_aria: "Απόκρυψη",
      english_page: "(στα αγγλικά)",
      english_page_badge: "EN"
    }
  };

  function getUiString(key, pageLang, vars) {
    var dict = UI_STRINGS[pageLang] || UI_STRINGS.en;
    var str = dict[key] || UI_STRINGS.en[key] || key;
    if (vars && typeof vars === 'object') {
      for (var v in vars) {
        if (vars.hasOwnProperty(v)) {
          str = str.replace(new RegExp('\\{' + v + '\\}', 'g'), vars[v]);
        }
      }
    }
    return str;
  }

  function getScriptRoot() {
    if (typeof document === 'undefined') return './';
    var src = null;
    if (document.currentScript) {
      src = document.currentScript.getAttribute('src');
    }
    if (!src) {
      var scripts = document.scripts;
      for (var i = scripts.length - 1; i >= 0; i--) {
        var s = scripts[i].getAttribute('src') || '';
        if (s.indexOf('cosyevents-lang.js') !== -1) {
          src = s;
          break;
        }
      }
    }
    if (!src) return './';
    var idx = src.indexOf('shared/js/cosyevents-lang.js');
    if (idx !== -1) {
      return src.substring(0, idx);
    }
    return './';
  }

  var scriptRoot = getScriptRoot();

  // Storage Helpers
  function safeGetStorage(key, isSession) {
    try {
      var storage = isSession ? sessionStorage : localStorage;
      return storage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, val, isSession) {
    try {
      var storage = isSession ? sessionStorage : localStorage;
      storage.setItem(key, val);
    } catch (e) {}
  }

  function getMyLangs(defaultLang) {
    defaultLang = defaultLang || 'en';
    var raw = safeGetStorage('ce-langs', false);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          var valid = [];
          for (var i = 0; i < parsed.length; i++) {
            if (LANG_CONFIG[parsed[i]] && valid.indexOf(parsed[i]) === -1) {
              valid.push(parsed[i]);
            }
          }
          if (valid.length > 0) return valid;
        }
      } catch (e) {}
    }
    return [defaultLang];
  }

  function dispatchMyLangsEvent(langs) {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('cosylang:mylangs', { detail: { langs: langs } }));
      } catch (e) {}
    }
  }

  function setMyLangs(langs) {
    safeSetStorage('ce-langs', JSON.stringify(langs), false);
    dispatchMyLangsEvent(langs);
  }

  function addMyLang(langKey) {
    if (!LANG_CONFIG[langKey]) return;
    var current = getMyLangs('en');
    if (current.indexOf(langKey) === -1) {
      current.push(langKey);
      setMyLangs(current);
    } else {
      dispatchMyLangsEvent(current);
    }
    safeSetStorage('ce-lang', langKey, false);
  }

  function removeMyLang(langKey) {
    var current = getMyLangs('en');
    if (current.length <= 1) return current;
    var idx = current.indexOf(langKey);
    if (idx !== -1) {
      current.splice(idx, 1);
      setMyLangs(current);
    }
    var lastUsed = safeGetStorage('ce-lang', false);
    if (lastUsed === langKey) {
      safeSetStorage('ce-lang', current[0], false);
    }
    return current;
  }

  // Pure Helper Functions
  function detectPageLang(pathname) {
    if (!pathname) return 'en';
    var clean = decodeURIComponent(pathname.split('?')[0].split('#')[0]);

    if (clean.charAt(0) === '/') clean = clean.substring(1);

    if (clean.indexOf('COSYevents/') === 0) {
      clean = clean.substring('COSYevents/'.length);
    }

    var segments = clean.split('/');

    if (clean.indexOf('sessions/karaoke-club/') !== -1) {
      var kIdx = clean.indexOf('sessions/karaoke-club/');
      var kSub = clean.substring(kIdx + 'sessions/karaoke-club/'.length);
      if (kSub.indexOf('challenges/') === 0) {
        kSub = kSub.substring('challenges/'.length);
      }
      var kLang = kSub.split('/')[0];
      if (['fr', 'it', 'ru', 'el'].indexOf(kLang) !== -1) {
        return kLang;
      }
    }

    var first = segments[0];
    if (['fr', 'it', 'ru', 'el'].indexOf(first) !== -1) {
      return first;
    }

    return 'en';
  }

  function stripLangFolder(pathStr) {
    if (!pathStr) return '';
    var clean = pathStr.replace(/\\/g, '/');
    if (clean.charAt(0) === '/') clean = clean.substring(1);

    var langPrefixes = ['fr/', 'it/', 'ru/', 'el/'];
    for (var i = 0; i < langPrefixes.length; i++) {
      if (clean.indexOf(langPrefixes[i]) === 0) {
        return clean.substring(langPrefixes[i].length);
      }
    }
    return clean;
  }

  function hubFor(langKey) {
    if (langKey === 'en') return 'index.html';
    if (LANG_CONFIG[langKey]) return langKey + '/index.html';
    return 'index.html';
  }

  function normalizeRelPath(p) {
    if (!p) return '';
    var clean = p.replace(/\\/g, '/');
    if (clean.charAt(0) === '/') clean = clean.substring(1);
    return clean;
  }

  function equivalentPath(targetLang, currentPath, manifest, aliases) {
    var normCurrent = normalizeRelPath(currentPath);

    if (normCurrent.indexOf('sessions/karaoke-club/') !== -1 || normCurrent.indexOf('karaoke-club/challenges/') !== -1) {
      var strippedK = stripLangFolder(normCurrent);
      if (strippedK !== 'karaoke-club.html') {
        return hubFor(targetLang);
      }
    }

    if (aliases && Array.isArray(aliases.groups)) {
      for (var i = 0; i < aliases.groups.length; i++) {
        var group = aliases.groups[i];
        var matchesGroup = false;
        for (var k in group) {
          if (group.hasOwnProperty(k) && normalizeRelPath(group[k]) === normCurrent) {
            matchesGroup = true;
            break;
          }
        }
        if (matchesGroup) {
          if (group[targetLang]) {
            return normalizeRelPath(group[targetLang]);
          }
        }
      }
    }

    var enRel = stripLangFolder(normCurrent);
    if (!enRel) enRel = 'index.html';

    var candidate = (targetLang === 'en') ? enRel : (targetLang + '/' + enRel);

    if (candidate === 'index.html' || candidate === targetLang + '/index.html') {
      return hubFor(targetLang);
    }

    if (manifest && Array.isArray(manifest.pages)) {
      if (targetLang === 'en') {
        if (manifest.pages.indexOf(candidate) !== -1 || normCurrent === candidate || manifest.pages.indexOf('fr/' + candidate) !== -1) {
          return candidate;
        }
      } else {
        if (manifest.pages.indexOf(candidate) !== -1) {
          return candidate;
        }
      }
    } else {
      return candidate;
    }

    return hubFor(targetLang);
  }

  function relativeUrl(fromPath, toPath) {
    if (!fromPath || !toPath) return toPath || '';
    if (toPath.indexOf('http://') === 0 || toPath.indexOf('https://') === 0 || toPath.indexOf('//') === 0 || toPath.indexOf('mailto:') === 0 || toPath.indexOf('tel:') === 0) {
      return toPath;
    }

    var fromClean = normalizeRelPath(fromPath);
    var toClean = normalizeRelPath(toPath);

    var fromParts = fromClean.split('/');
    fromParts.pop();

    var toParts = toClean.split('/');

    var i = 0;
    while (i < fromParts.length && i < toParts.length && fromParts[i] === toParts[i]) {
      i++;
    }

    var upCount = fromParts.length - i;
    var relParts = [];
    for (var u = 0; u < upCount; u++) {
      relParts.push('..');
    }
    for (var d = i; d < toParts.length; d++) {
      relParts.push(toParts[d]);
    }

    var result = relParts.join('/');
    return result || './';
  }

  /**
   * Resolves a same-site href against the current page, so a runtime check can
   * ask "where does this link actually land". Mirrors the path maths in
   * localizeTarget, kept separate so the link marker does not repeat it.
   */
  function resolveHref(currentPath, linkHref) {
    if (!linkHref) return null;
    var trimmed = String(linkHref).trim();
    if (trimmed.charAt(0) === '#' || /^(?:https?:|\/\/|mailto:|tel:|data:|javascript:)/i.test(trimmed)) {
      return { external: true, path: '', query: '', hash: '' };
    }
    var hashParts = trimmed.split('#');
    var hash = hashParts.length > 1 ? '#' + hashParts[1] : '';
    var queryParts = hashParts[0].split('?');
    var cleanPath = queryParts[0];
    var query = queryParts.length > 1 ? queryParts[1] : '';
    if (!cleanPath) return { external: false, path: normalizeRelPath(currentPath), query: query, hash: hash };

    var stack = normalizeRelPath(currentPath).split('/');
    stack.pop();
    var parts = cleanPath.split('/');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (part === '' || part === '.') continue;
      if (part === '..') {
        if (stack.length > 0) stack.pop();
      } else {
        stack.push(part);
      }
    }
    var path = stack.join('/');
    if (!path || path.charAt(path.length - 1) === '/') path += 'index.html';
    return { external: false, path: path, query: query, hash: hash };
  }

  /** True when a same-site href lands on an English page. */
  function isEnglishTarget(currentPath, linkHref) {
    var resolved = resolveHref(currentPath, linkHref);
    if (!resolved || resolved.external) return false;
    if (!/\.html$/.test(resolved.path)) return false;
    return detectPageLang(resolved.path) === 'en';
  }

  function localizeTarget(targetLang, linkHref, currentPath, manifest, aliases) {
    if (!linkHref) return linkHref;
    var trimmed = linkHref.trim();

    if (trimmed.charAt(0) === '#' ||
        trimmed.indexOf('http://') === 0 ||
        trimmed.indexOf('https://') === 0 ||
        trimmed.indexOf('//') === 0 ||
        trimmed.indexOf('mailto:') === 0 ||
        trimmed.indexOf('tel:') === 0 ||
        trimmed.indexOf('data:') === 0 ||
        trimmed.indexOf('javascript:') === 0) {
      return linkHref;
    }

    var parts = trimmed.split('#');
    var hash = parts.length > 1 ? '#' + parts[1] : '';
    var pathAndQuery = parts[0].split('?');
    var cleanPath = pathAndQuery[0];
    var query = pathAndQuery.length > 1 ? pathAndQuery[1] : '';

    if (!cleanPath && hash) return linkHref;

    var fromDir = normalizeRelPath(currentPath).split('/');
    fromDir.pop();

    var targetParts = cleanPath.split('/');
    var resolvedStack = [].concat(fromDir);

    for (var t = 0; t < targetParts.length; t++) {
      var part = targetParts[t];
      if (part === '' || part === '.') continue;
      if (part === '..') {
        if (resolvedStack.length > 0) resolvedStack.pop();
      } else {
        resolvedStack.push(part);
      }
    }

    var absTargetPath = resolvedStack.join('/');
    var targetPageLang = detectPageLang(absTargetPath);

    if (targetPageLang === 'en') {
      var eq = equivalentPath(targetLang, absTargetPath, manifest, aliases);
      var hub = hubFor(targetLang);

      if (eq && eq !== hub) {
        var relEq = relativeUrl(currentPath, eq);
        return relEq + (query ? '?' + query : '') + hash;
      } else {
        // Do not send learners to an untranslated English page when the target-language
        // equivalent is unavailable. Return to that language's hub instead.
        var qParams = query ? query.split('&') : [];
        var hasUi = false;
        for (var q = 0; q < qParams.length; q++) {
          if (qParams[q].indexOf('ui=') === 0) {
            qParams[q] = 'ui=' + targetLang;
            hasUi = true;
            break;
          }
        }
        if (!hasUi) {
          qParams.push('ui=' + targetLang);
        }
        var newQuery = qParams.join('&');
        var relHub = relativeUrl(currentPath, hub);
        var hubResolved = resolveHref(currentPath, relHub);
        if (hubResolved && !hubResolved.external &&
            normalizeRelPath(hubResolved.path) === normalizeRelPath(currentPath)) {
          // The hub is this very page, so bouncing would look like a dead chip.
          // Hand over the English page instead and let the notice explain why.
          var relTarget = relativeUrl(currentPath, absTargetPath);
          return relTarget + (newQuery ? '?' + newQuery : '') + hash;
        }
        return relHub + (newQuery ? '?' + newQuery : '') + hash;
      }
    }

    return linkHref;
  }

  // UI State & Runtime Context
  var state = {
    rootUrl: scriptRoot,
    manifest: null,
    aliases: null,
    currentRelPath: '',
    pageLang: 'en'
  };

  function getRelPathFromLoc() {
    if (typeof window === 'undefined') return '';
    var path = decodeURIComponent(window.location.pathname);
    var idx = path.indexOf('/COSYevents/');
    if (idx !== -1) {
      path = path.substring(idx + '/COSYevents/'.length);
    } else {
      if (path.charAt(0) === '/') path = path.substring(1);
    }
    if (!path || path.charAt(path.length - 1) === '/') {
      path += 'index.html';
    }
    return path;
  }

  function injectStylesheet() {
    if (typeof document === 'undefined') return;
    if (document.querySelector('link[href*="shared/css/lang.css"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = state.rootUrl + 'shared/css/lang.css?v=20261211-4';
    document.head.appendChild(link);
  }

  function loadData(callback) {
    var manifestUrl = state.rootUrl + 'shared/i18n/localized-pages.json';
    var aliasesUrl = state.rootUrl + 'shared/i18n/aliases.json';

    var cachedM = safeGetStorage('ce-i18n-manifest', true);
    var cachedA = safeGetStorage('ce-i18n-aliases', true);

    if (cachedM && cachedA) {
      try {
        state.manifest = JSON.parse(cachedM);
        state.aliases = JSON.parse(cachedA);
        callback();
        return;
      } catch (e) {}
    }

    Promise.all([
      fetch(manifestUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch(aliasesUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      state.manifest = res[0];
      state.aliases = res[1];
      if (res[0]) safeSetStorage('ce-i18n-manifest', JSON.stringify(res[0]), true);
      if (res[1]) safeSetStorage('ce-i18n-aliases', JSON.stringify(res[1]), true);
      callback();
    }).catch(function () {
      callback();
    });
  }

  // UI Component Renderers
  function renderSwitcherInto(container) {
    if (!container) return;

    var currentLang = state.pageLang;
    var myLangs = getMyLangs(currentLang);

    var displayChips = [].concat(myLangs);

    var html = '<div class="ce-lang-switcher" aria-label="Language">';
    html += '<span class="ce-lang-label">' + getUiString('practise_label', currentLang) + '</span>';

    // Quick-switch Chips
    html += '<div class="ce-lang-chips">';
    for (var i = 0; i < displayChips.length; i++) {
      var lCode = displayChips[i];
      var cfg = LANG_CONFIG[lCode];
      if (!cfg) continue;

      var targetRelPath = equivalentPath(lCode, state.currentRelPath, state.manifest, state.aliases);
      var targetHref = relativeUrl(state.currentRelPath, targetRelPath);
      var isCurrent = (lCode === currentLang);

      html += '<a href="' + targetHref + '" class="ce-lang-chip' + (isCurrent ? ' active' : '') + '"' +
              (isCurrent ? ' aria-current="page"' : '') +
              ' data-lang="' + lCode + '">' +
              '<span class="ce-chip-code">' + lCode.toUpperCase() + '</span>' +
              '</a>';
    }
    html += '</div>';

    // Dropdown Menu Trigger
    html += '<div class="ce-lang-menu-wrapper">';
    html += '<button type="button" class="ce-lang-trigger" aria-expanded="false" aria-controls="ce-lang-menu" aria-label="' + getUiString('trigger_aria', currentLang) + '"><span class="cosy-icon icon-globe" aria-hidden="true"></span></button>';

    // Dropdown Menu Content
    html += '<div class="ce-lang-menu" id="ce-lang-menu" hidden>';
    html += '<div class="ce-menu-header">' + getUiString('menu_header', currentLang) + '</div>';

    for (var j = 0; j < LANG_ORDER.length; j++) {
      var code = LANG_ORDER[j];
      var lCfg = LANG_CONFIG[code];
      var tRelPath = equivalentPath(code, state.currentRelPath, state.manifest, state.aliases);
      var tHref = relativeUrl(state.currentRelPath, tRelPath);
      var inMyLangs = (myLangs.indexOf(code) !== -1);
      var isCur = (code === currentLang);
      var showCheckBadge = (inMyLangs && myLangs.length >= 2);

      html += '<div class="ce-menu-item' + (isCur ? ' is-current' : '') + '">';
      html += '<a href="' + tHref + '" class="ce-menu-link" data-lang="' + code + '">' +
              '<span class="ce-menu-name">' + lCfg.nativeName + '</span>' +
              (showCheckBadge ? ' <span class="ce-menu-badge" aria-label="' + getUiString('in_your_langs', currentLang) + '">✓</span>' : '') +
              '</a>';

      if (inMyLangs && myLangs.length > 1) {
        var removeAria = getUiString('remove_aria', currentLang, { name: lCfg.name });
        html += '<button type="button" class="ce-lang-remove-btn" data-remove-lang="' + code + '" aria-label="' + removeAria + '">' + getUiString('remove_btn', currentLang) + '</button>';
      }
      html += '</div>';
    }

    html += '</div>';
    html += '</div>';
    html += '</div>';

    container.innerHTML = html;

    var trigger = container.querySelector('.ce-lang-trigger');
    var menu = container.querySelector('.ce-lang-menu');

    if (trigger && menu) {
      function toggleMenu(show) {
        var open = (typeof show === 'boolean') ? show : menu.hasAttribute('hidden');
        if (open) {
          menu.removeAttribute('hidden');
          trigger.setAttribute('aria-expanded', 'true');
          var firstLink = menu.querySelector('.ce-menu-link');
          if (firstLink) firstLink.focus();
        } else {
          menu.setAttribute('hidden', '');
          trigger.setAttribute('aria-expanded', 'false');
        }
      }

      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMenu();
      });

      document.addEventListener('click', function (e) {
        if (!container.contains(e.target)) {
          toggleMenu(false);
        }
      });

      container.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          toggleMenu(false);
          trigger.focus();
        }
      });
    }

    var langLinks = container.querySelectorAll('a[data-lang]');
    langLinks.forEach(function (a) {
      a.addEventListener('click', function () {
        var code = a.getAttribute('data-lang');
        if (code) addMyLang(code);
      });
    });

    var removeBtns = container.querySelectorAll('button[data-remove-lang]');
    removeBtns.forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var code = b.getAttribute('data-remove-lang');
        if (code) {
          removeMyLang(code);
          renderAllSwitchers();
        }
      });
    });
  }

  function renderAllSwitchers() {
    var targets = document.querySelectorAll('[data-ce-lang-switcher], .ce-nav-right-switcher');
    targets.forEach(function (elem) {
      renderSwitcherInto(elem);
    });
  }

  function renderAlsoAvailableLine() {
    var breadcrumbs = document.querySelector('.cosy-breadcrumbs, .sd-breadcrumbs');
    var main = document.querySelector('main, .page, .container');

    var existing = document.querySelector('.ce-also-available');
    if (existing) existing.remove();

    var currentPath = state.currentRelPath;
    var currentLang = state.pageLang;
    var myLangs = getMyLangs(currentLang);

    var available = [];

    var orderedLangs = [].concat(myLangs);
    for (var i = 0; i < LANG_ORDER.length; i++) {
      if (orderedLangs.indexOf(LANG_ORDER[i]) === -1) {
        orderedLangs.push(LANG_ORDER[i]);
      }
    }

    for (var j = 0; j < orderedLangs.length; j++) {
      var lCode = orderedLangs[j];
      if (lCode === currentLang) continue;

      var eq = equivalentPath(lCode, currentPath, state.manifest, state.aliases);
      var hub = hubFor(lCode);

      if (eq && eq !== hub) {
        available.push({
          code: lCode,
          config: LANG_CONFIG[lCode],
          href: relativeUrl(currentPath, eq)
        });
      }
    }

    if (available.length === 0) return;

    var line = document.createElement('div');
    line.className = 'ce-also-available';
    var innerHtml = '<span class="ce-aa-label">' + getUiString('also_available', currentLang) + '</span> ';
    innerHtml += available.map(function (item) {
      return '<a href="' + item.href + '" class="ce-aa-link" data-lang="' + item.code + '">' +
               item.config.nativeName +
             '</a>';
    }).join(' <span class="ce-aa-sep">·</span> ');

    line.innerHTML = innerHtml;

    line.querySelectorAll('a[data-lang]').forEach(function (a) {
      a.addEventListener('click', function () {
        var code = a.getAttribute('data-lang');
        if (code) addMyLang(code);
      });
    });

    if (breadcrumbs && breadcrumbs.parentNode) {
      var jumpLinks = breadcrumbs.parentNode.querySelector('.sd-jump-links');
      if (jumpLinks) jumpLinks.parentNode.insertBefore(line, jumpLinks.nextSibling);
      else breadcrumbs.parentNode.insertBefore(line, breadcrumbs.nextSibling);
    } else if (main && main.firstChild) {
      main.insertBefore(line, main.firstChild);
    }
  }

  function renderNotAvailableNotice() {
    if (typeof window === 'undefined') return;
    var params = new URLSearchParams(window.location.search);
    var requestedUi = params.get('ui');

    if (!requestedUi || !LANG_CONFIG[requestedUi] || state.pageLang !== 'en') return;

    if (safeGetStorage('ce-notice-dismissed-' + requestedUi, true)) return;

    var reqCfg = LANG_CONFIG[requestedUi];
    var hubRel = hubFor(requestedUi);
    var hubHref = relativeUrl(state.currentRelPath, hubRel);

    var notice = document.createElement('div');
    notice.className = 'ce-not-available-notice';
    notice.setAttribute('role', 'status');
    notice.innerHTML =
      '<div class="ce-notice-content">' +
        '<span>This page isn\'t available in ' + reqCfg.name + ' yet.</span> ' +
        '<a href="' + hubHref + '" class="ce-notice-hub-link">Go to the ' + reqCfg.nativeName + ' hub →</a>' +
      '</div>' +
      '<button type="button" class="ce-notice-dismiss-btn">Stay in English</button>';

    var dismissBtn = notice.querySelector('.ce-notice-dismiss-btn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        safeSetStorage('ce-notice-dismissed-' + requestedUi, 'true', true);
        notice.remove();
      });
    }

    document.body.insertBefore(notice, document.body.firstChild);
  }

  function renderResumeLine() {
    var resumeElem = document.querySelector('[data-ce-lang-resume]');
    if (!resumeElem || state.pageLang !== 'en') return;

    var lastLang = safeGetStorage('ce-lang', false);
    if (!lastLang || lastLang === 'en' || !LANG_CONFIG[lastLang]) {
      resumeElem.innerHTML = '';
      return;
    }

    if (safeGetStorage('ce-resume-dismissed', true)) {
      resumeElem.innerHTML = '';
      return;
    }

    var cfg = LANG_CONFIG[lastLang];
    var hubHref = relativeUrl(state.currentRelPath, hubFor(lastLang));
    var resumeText = getUiString('resume_text', state.pageLang, { lang: cfg.nativeName });
    var dismissAria = getUiString('dismiss_aria', state.pageLang);

    resumeElem.innerHTML =
      '<div class="ce-resume-line">' +
        '<a href="' + hubHref + '" class="ce-resume-link">' + resumeText + '</a>' +
        '<button type="button" class="ce-resume-dismiss-btn" aria-label="' + dismissAria + '">×</button>' +
      '</div>';

    var dismissBtn = resumeElem.querySelector('.ce-resume-dismiss-btn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        safeSetStorage('ce-resume-dismissed', 'true', true);
        resumeElem.innerHTML = '';
      });
    }
  }

  function rewriteSameSiteLinks() {
    if (state.pageLang === 'en') return;

    var links = document.querySelectorAll('a[href]');
    links.forEach(function (a) {
      if (a.hasAttribute('data-no-localize') || a.closest('[data-ce-lang-switcher]')) return;
      var rawHref = a.getAttribute('href');
      var newHref = localizeTarget(state.pageLang, rawHref, state.currentRelPath, state.manifest, state.aliases);
      if (newHref && newHref !== rawHref) {
        a.setAttribute('href', newHref);
      }
    });
  }

  /**
   * A localized page can only reach some destinations in English. Mark those
   * links so nobody changes language by accident: a visible EN chip for sighted
   * readers, "(in English)" for screen readers, hreflang for crawlers. Links
   * that resolve inside the current locale are left alone, as are icon-only
   * links and the home page, where the "not available" notice already explains.
   */
  function markEnglishLinks() {
    if (state.pageLang === 'en' || typeof document === 'undefined') return;
    var links = document.querySelectorAll('a[href]');
    links.forEach(function (a) {
      if (a.hasAttribute('data-no-localize') || a.closest('[data-ce-lang-switcher]')) return;
      if (a.querySelector('.ce-lang-badge')) return;
      if (!a.textContent.trim() && !a.querySelector('img[alt]')) return;
      var resolved = resolveHref(state.currentRelPath, a.getAttribute('href'));
      if (!resolved || resolved.external) return;
      if (resolved.path === 'index.html') return;
      if (!isEnglishTarget(state.currentRelPath, a.getAttribute('href'))) return;

      a.setAttribute('hreflang', 'en');
      a.classList.add('ce-en-link');

      var badge = document.createElement('span');
      badge.className = 'ce-lang-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = getUiString('english_page_badge', state.pageLang);

      var spoken = document.createElement('span');
      spoken.className = 'ce-sr-only';
      spoken.textContent = ' ' + getUiString('english_page', state.pageLang);

      a.appendChild(badge);
      a.appendChild(spoken);
    });
  }

  /**
   * The pinned ecosystem strip prefixes its panel eyebrow with a globe emoji.
   * Remove it after the strip renders; the product chrome uses the shared icon
   * set instead. The strip re-renders the eyebrow after an auth refresh.
   */
  function cleanEcosystemBrand() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    document.querySelectorAll('.cosy-strip-brand').forEach(function (el) {
      var text = el.textContent || '';
      var cleaned = text.replace(/^\s*🌐\uFE0F?\s*/, '');
      if (cleaned !== text) el.textContent = cleaned;
    });

    // A locked card's vendor label omits the visible title and promise, which
    // makes the accessible name disagree with what sighted users read.
    document.querySelectorAll('.cosy-eco-card.is-locked[aria-label]').forEach(function (card) {
      var title = card.querySelector('.cosy-eco-card-title');
      var promise = card.querySelector('.cosy-eco-card-promise');
      var parts = [title && title.textContent, promise && promise.textContent]
        .map(function (part) { return part ? part.replace(/\s+/g, ' ').trim() : ''; })
        .filter(Boolean);
      if (parts.length) card.setAttribute('aria-label', 'Sign in — ' + parts.join('. '));
    });
  }

  /**
   * Keep the ecosystem panel aligned with its actual brand trigger. The strip
   * positions the panel from the trigger's top edge but not its left edge.
   */
  function bindEcosystemAnchors() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    document.querySelectorAll('[data-ecosystem-trigger]').forEach(function (el) {
      if (el.dataset.cosyEcoAnchorBound === 'true') return;
      el.dataset.cosyEcoAnchorBound = 'true';
      var setAnchor = function () {
        var rect = el.getBoundingClientRect();
        if (rect && rect.left >= 0) {
          document.documentElement.style.setProperty('--cosy-eco-left', Math.round(rect.left) + 'px');
        }
      };
      el.addEventListener('mouseenter', setAnchor);
      el.addEventListener('focus', setAnchor);
      el.addEventListener('click', setAnchor);
    });
  }

  function init(options) {
    if (options && options.rootUrl) {
      state.rootUrl = options.rootUrl;
    }

    state.currentRelPath = getRelPathFromLoc();
    state.pageLang = detectPageLang(state.currentRelPath);

    injectStylesheet();
    cleanEcosystemBrand();
    bindEcosystemAnchors();
    setTimeout(function () {
      cleanEcosystemBrand();
      bindEcosystemAnchors();
    }, 350);
    document.addEventListener('cosy:auth', function () {
      setTimeout(cleanEcosystemBrand, 0);
    });

    loadData(function () {
      renderAllSwitchers();
      renderAlsoAvailableLine();
      renderNotAvailableNotice();
      renderResumeLine();
      rewriteSameSiteLinks();
      markEnglishLinks();
    });
  }

  return {
    init: init,
    LANG_CONFIG: LANG_CONFIG,
    LANG_ORDER: LANG_ORDER,
    UI_STRINGS: UI_STRINGS,
    getUiString: getUiString,
    getMyLangs: getMyLangs,
    setMyLangs: setMyLangs,
    addMyLang: addMyLang,
    removeMyLang: removeMyLang,
    detectPageLang: detectPageLang,
    stripLangFolder: stripLangFolder,
    hubFor: hubFor,
    equivalentPath: equivalentPath,
    relativeUrl: relativeUrl,
    localizeTarget: localizeTarget,
    resolveHref: resolveHref,
    isEnglishTarget: isEnglishTarget,
    state: state
  };
}));
