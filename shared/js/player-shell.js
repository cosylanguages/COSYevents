/**
 * Persistent COSYevents player shell.
 *
 * A static site normally destroys the <audio> element when the document
 * changes. This page keeps the player in the top-level document and loads the
 * real page in a same-origin iframe, so in-shell navigation never unloads the
 * audio. `club-music.js` sends visitors here once music starts.
 */
(function () {
  'use strict';
  if (window.COSYPlayerShell) return;

  var TRACKS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  var VOLUME = 0.15;
  var DUCKED_VOLUME = 0.03;
  var K_QUEUE = 'cosy_bg_music_queue';
  var K_INDEX = 'cosy_bg_music_index';
  var K_TIME = 'cosy_wonder_music_time';
  var K_PLAYING = 'cosy_wonder_music_playing';
  var CROSSFADE_MS = 650;
  var PRELOAD_LEAD = 1.6;

  var LABELS = {
    en: {
      player: 'Background music', track: 'Track', play: 'Play background music',
      pause: 'Pause background music', prev: 'Previous track', next: 'Next track',
      close: 'Open the page without the player', frame: 'COSYevents page',
      progress: 'Track progress', controls: 'Player controls'
    },
    fr: {
      player: 'Musique d\u2019ambiance', track: 'Piste', play: 'Lire la musique d\u2019ambiance',
      pause: 'Mettre la musique d\u2019ambiance en pause', prev: 'Piste pr\u00e9c\u00e9dente',
      next: 'Piste suivante', close: 'Ouvrir la page sans le lecteur', frame: 'Page COSYevents',
      progress: 'Progression de la piste', controls: 'Commandes du lecteur'
    },
    it: {
      player: 'Musica di sottofondo', track: 'Brano', play: 'Riproduci la musica di sottofondo',
      pause: 'Metti in pausa la musica di sottofondo', prev: 'Brano precedente',
      next: 'Brano successivo', close: 'Apri la pagina senza il lettore', frame: 'Pagina COSYevents',
      progress: 'Avanzamento del brano', controls: 'Controlli del lettore'
    },
    ru: {
      player: '\u0424\u043E\u043D\u043E\u0432\u0430\u044F \u043C\u0443\u0437\u044B\u043A\u0430',
      track: '\u0422\u0440\u0435\u043A',
      play: '\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0444\u043E\u043D\u043E\u0432\u0443\u044E \u043C\u0443\u0437\u044B\u043A\u0443',
      pause: '\u041F\u0430\u0443\u0437\u0430 \u0444\u043E\u043D\u043E\u0432\u043E\u0439 \u043C\u0443\u0437\u044B\u043A\u0438',
      prev: '\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \u0442\u0440\u0435\u043A',
      next: '\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u0442\u0440\u0435\u043A',
      close: '\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0431\u0435\u0437 \u043F\u043B\u0435\u0435\u0440\u0430',
      frame: '\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430 COSYevents',
      progress: '\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441 \u0442\u0440\u0435\u043A\u0430', controls: '\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u043B\u0435\u0435\u0440\u043E\u043C'
    },
    el: {
      player: '\u039C\u03BF\u03C5\u03C3\u03B9\u03BA\u03AE \u03C5\u03C0\u03BF\u03B2\u03AC\u03B8\u03C1\u03BF\u03C5',
      track: '\u039A\u03BF\u03BC\u03BC\u03AC\u03C4\u03B9',
      play: '\u0391\u03BD\u03B1\u03C0\u03B1\u03C1\u03B1\u03B3\u03C9\u03B3\u03AE \u03BC\u03BF\u03C5\u03C3\u03B9\u03BA\u03AE\u03C2 \u03C5\u03C0\u03BF\u03B2\u03AC\u03B8\u03C1\u03BF\u03C5',
      pause: '\u03A0\u03B1\u03CD\u03C3\u03B7 \u03BC\u03BF\u03C5\u03C3\u03B9\u03BA\u03AE\u03C2 \u03C5\u03C0\u03BF\u03B2\u03AC\u03B8\u03C1\u03BF\u03C5',
      prev: '\u03A0\u03C1\u03BF\u03B7\u03B3\u03BF\u03CD\u03BC\u03B5\u03BD\u03BF \u03BA\u03BF\u03BC\u03BC\u03AC\u03C4\u03B9',
      next: '\u0395\u03C0\u03CC\u03BC\u03B5\u03BD\u03BF \u03BA\u03BF\u03BC\u03BC\u03AC\u03C4\u03B9',
      close: '\u0386\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1 \u03C3\u03B5\u03BB\u03AF\u03B4\u03B1\u03C2 \u03C7\u03C9\u03C1\u03AF\u03C2 \u03C4\u03BF \u03C0\u03C1\u03CC\u03B3\u03C1\u03B1\u03BC\u03BC\u03B1 \u03B1\u03BD\u03B1\u03C0\u03B1\u03C1\u03B1\u03B3\u03C9\u03B3\u03AE\u03C2',
      frame: '\u03A3\u03B5\u03BB\u03AF\u03B4\u03B1 COSYevents',
      progress: '\u03A0\u03C1\u03CC\u03BF\u03B4\u03BF\u03C2 \u03BA\u03BF\u03BC\u03BC\u03B1\u03C4\u03B9\u03BF\u03CD', controls: '\u0395\u03BB\u03B5\u03B3\u03C7\u03BF\u03C2 \u03B1\u03BD\u03B1\u03C0\u03B1\u03C1\u03B1\u03B3\u03C9\u03B3\u03AE\u03C2'
    },
    es: {
      player: 'M\u00FAsica de fondo', track: 'Pista', play: 'Reproducir m\u00FAsica de fondo',
      pause: 'Pausar m\u00FAsica de fondo', prev: 'Pista anterior', next: 'Pista siguiente',
      close: 'Abrir la p\u00E1gina sin el reproductor', frame: 'P\u00E1gina COSYevents',
      progress: 'Progreso de la pista', controls: 'Controles del reproductor'
    }
  };

  var frame = document.getElementById('cosy-player-frame');
  var toggleBtn = document.getElementById('player-toggle');
  var prevBtn = document.getElementById('player-prev');
  var nextBtn = document.getElementById('player-next');
  var closeBtn = document.getElementById('player-close');
  var kickerEl = document.getElementById('player-kicker');
  var trackEl = document.getElementById('player-track-label');
  var timeEl = document.getElementById('player-time');
  var progressEl = document.getElementById('player-progress');
  var progressFill = document.getElementById('player-progress-fill');
  var barEl = document.getElementById('player-bar');
  var controlsEl = document.getElementById('player-controls');

  function rootPrefix() {
    var me = document.currentScript;
    var src = me && me.getAttribute('src');
    if (!src) {
      var scripts = document.scripts || [];
      for (var i = scripts.length - 1; i >= 0; i--) {
        var s = scripts[i].getAttribute('src') || '';
        if (s.indexOf('player-shell.js') !== -1) { src = s; break; }
      }
    }
    src = (src || 'shared/js/player-shell.js').split('?')[0].split('#')[0];
    // The visible URL is replaced with the iframe path, so relative asset
    // requests would resolve under /fr/ (or another locale). Resolve the
    // player root against the script's own URL once, then keep it absolute.
    try {
      return new URL(src, window.location.href).href.replace('shared/js/player-shell.js', '');
    } catch (e) {
      return '';
    }
  }
  var root = rootPrefix();

  function ss(method, key, value) {
    try {
      if (method === 'get') return window.sessionStorage.getItem(key);
      if (method === 'set') window.sessionStorage.setItem(key, value);
    } catch (e) {}
    return null;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function trackUrl(n) { return root + 'shared/audio/music/background' + n + '.mp3'; }

  function playlist() {
    var queue = null;
    try { queue = JSON.parse(ss('get', K_QUEUE) || 'null'); } catch (e) {}
    if (!Array.isArray(queue) || queue.length !== TRACKS.length) {
      queue = shuffle(TRACKS);
      ss('set', K_QUEUE, JSON.stringify(queue));
    }
    var index = parseInt(ss('get', K_INDEX) || '0', 10);
    if (isNaN(index) || index < 0 || index >= queue.length) index = 0;
    return { queue: queue, index: index };
  }

  var params = new URLSearchParams(window.location.search);
  var requestedTrack = parseInt(params.get('track') || '', 10);
  var state = playlist();
  if (!isNaN(requestedTrack) && requestedTrack >= 0 && requestedTrack < state.queue.length) {
    state.index = requestedTrack;
    ss('set', K_INDEX, String(requestedTrack));
  }

  var audio = new Audio();
  var standby = new Audio();
  audio.preload = 'auto';
  standby.preload = 'auto';
  audio.loop = false;
  standby.loop = false;
  audio.volume = VOLUME;
  standby.volume = 0;

  function loadSource(el, number) {
    el.src = trackUrl(number);
    try { el.load(); } catch (e) {}
  }
  loadSource(audio, state.queue[state.index] || 1);
  window.cosyWonderAudio = audio;

  var savedTime = parseFloat(params.get('time') || ss('get', K_TIME) || '');
  if (!isNaN(savedTime) && savedTime > 0) {
    try { audio.currentTime = savedTime; } catch (e) {}
  }
  audio.addEventListener('loadedmetadata', function () {
    if (!isNaN(savedTime) && savedTime > 0) {
      try { audio.currentTime = savedTime; } catch (e) {}
    }
  }, { once: true });

  var ducked = false;
  var failures = 0;
  var lang = 'en';
  var crossfadeTimer = null;
  var crossfadeState = null;

  function muted() { return ss('get', K_PLAYING) === 'false'; }

  function targetVolume() { return ducked ? DUCKED_VOLUME : VOLUME; }

  function formatTime(value) {
    if (!isFinite(value) || value < 0) value = 0;
    var minutes = Math.floor(value / 60);
    var seconds = Math.floor(value % 60);
    return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
  }

  function updateProgress() {
    var duration = audio.duration;
    var ratio = isFinite(duration) && duration > 0 ? Math.min(1, audio.currentTime / duration) : 0;
    var value = Math.round(ratio * 100);
    var text = formatTime(audio.currentTime) + ' / ' + formatTime(isFinite(duration) ? duration : 0);
    if (progressFill) progressFill.style.width = (ratio * 100).toFixed(1) + '%';
    if (progressEl) {
      progressEl.setAttribute('aria-valuenow', String(value));
      progressEl.setAttribute('aria-valuetext', text);
    }
    if (timeEl) timeEl.textContent = text;
    updateMediaPosition();
  }

  function updateMediaPosition() {
    if (typeof navigator === 'undefined' || !navigator.mediaSession ||
        typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: 1,
        position: Math.min(audio.currentTime, audio.duration)
      });
    } catch (e) {}
  }

  function updateMediaSession() {
    if (typeof navigator === 'undefined' || !navigator.mediaSession) return;
    var t = LABELS[lang];
    try {
      if (typeof MediaMetadata === 'function') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.track + ' ' + (state.queue[state.index] || 1),
          artist: 'COSYevents',
          album: t.player,
          artwork: [{ src: root + 'shared/images/logo-96.png', sizes: '96x96', type: 'image/png' }]
        });
      }
      navigator.mediaSession.playbackState = (audio.paused || muted()) ? 'paused' : 'playing';
    } catch (e) {}
  }

  function setupMediaSession() {
    if (typeof navigator === 'undefined' || !navigator.mediaSession ||
        typeof navigator.mediaSession.setActionHandler !== 'function') return;
    var handlers = {
      play: function () { if (audio.paused) toggle(); },
      pause: function () { if (!audio.paused) toggle(); },
      previoustrack: function () { nextTrack(-1); },
      nexttrack: function () { nextTrack(1); }
    };
    for (var name in handlers) {
      if (!Object.prototype.hasOwnProperty.call(handlers, name)) continue;
      try { navigator.mediaSession.setActionHandler(name, handlers[name]); } catch (e) {}
    }
  }

  function pathLang(path) {
    if (/\/fr(\/|$)/.test(path)) return 'fr';
    if (/\/it(\/|$)/.test(path)) return 'it';
    if (/\/ru(\/|$)/.test(path)) return 'ru';
    if (/\/el(\/|$)/.test(path)) return 'el';
    if (/\/es(\/|$)/.test(path)) return 'es';
    return 'en';
  }

  function setLang(next) {
    lang = LABELS[next] ? next : 'en';
    var t = LABELS[lang];
    document.documentElement.lang = lang;
    if (kickerEl) kickerEl.textContent = t.player;
    if (toggleBtn) toggleBtn.setAttribute('aria-label', audio.paused || muted() ? t.play : t.pause);
    if (prevBtn) prevBtn.setAttribute('aria-label', t.prev);
    if (nextBtn) nextBtn.setAttribute('aria-label', t.next);
    if (closeBtn) closeBtn.setAttribute('aria-label', t.close);
    if (progressEl) progressEl.setAttribute('aria-label', t.progress);
    if (barEl) barEl.setAttribute('aria-label', t.player);
    if (controlsEl) controlsEl.setAttribute('aria-label', t.controls);
  }

  function paint() {
    var t = LABELS[lang];
    var on = !audio.paused && !muted();
    if (toggleBtn) {
      toggleBtn.textContent = on ? '❚❚' : '▶';
      toggleBtn.setAttribute('aria-label', on ? t.pause : t.play);
      toggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (trackEl) trackEl.textContent = t.track + ' ' + (state.queue[state.index] || 1);
    updateProgress();
    updateMediaSession();
  }

  function saveState() {
    if (!audio.paused) ss('set', K_TIME, String(audio.currentTime));
  }

  function nextState(direction) {
    var queue = state.queue.slice();
    var next = state.index + (direction || 1);
    if (next >= queue.length) { queue = shuffle(TRACKS); next = 0; }
    if (next < 0) next = queue.length - 1;
    return { queue: queue, index: next };
  }

  function commitState(next) {
    state = next;
    ss('set', K_QUEUE, JSON.stringify(next.queue));
    ss('set', K_INDEX, String(next.index));
    ss('set', K_TIME, '0');
  }

  function preloadNext() {
    if (muted() || !standby) return;
    var next = nextState(1);
    var number = next.queue[next.index] || 1;
    var url = trackUrl(number);
    standby._cosyState = next;
    if (standby.src !== url) loadSource(standby, number);
  }

  function clearCrossfade(resetStandby) {
    if (crossfadeTimer) {
      clearInterval(crossfadeTimer);
      crossfadeTimer = null;
    }
    crossfadeState = null;
    if (resetStandby) {
      try { standby.pause(); standby.currentTime = 0; } catch (e) {}
      standby.volume = 0;
    }
    audio.volume = targetVolume();
  }

  function finishCrossfade() {
    if (!crossfadeState) return;
    var next = crossfadeState;
    clearCrossfade(false);
    var old = audio;
    old.pause();
    try { old.currentTime = 0; } catch (e) {}
    old.volume = VOLUME;
    audio = standby;
    standby = old;
    commitState(next);
    audio.volume = targetVolume();
    window.cosyWonderAudio = audio;
    if (!muted()) audio.play().catch(function () {});
    paint();
    preloadNext();
  }

  function startCrossfade() {
    if (crossfadeTimer || muted() || audio.paused) return;
    if (!standby._cosyState || !standby.src) return;
    if (!isFinite(standby.duration) || standby.readyState < 2) return;
    var next = standby._cosyState;
    try {
      standby.currentTime = 0;
      standby.volume = 0;
    } catch (e) {}
    standby.play().then(function () {
      crossfadeState = next;
      var started = Date.now();
      crossfadeTimer = setInterval(function () {
        var progress = Math.min(1, (Date.now() - started) / CROSSFADE_MS);
        var volume = targetVolume();
        audio.volume = volume * (1 - progress);
        standby.volume = volume * progress;
        if (progress >= 1) finishCrossfade();
      }, 40);
    }).catch(function () {
      try { standby.pause(); standby.currentTime = 0; } catch (e) {}
    });
  }

  function nextTrack(direction) {
    clearCrossfade(true);
    var next = nextState(direction);
    commitState(next);
    loadSource(audio, next.queue[next.index] || 1);
    audio.currentTime = 0;
    audio.volume = targetVolume();
    if (!muted()) audio.play().catch(function () {});
    paint();
    preloadNext();
  }

  function wireAudio(el) {
    el.addEventListener('ended', function () {
      if (el !== audio) return;
      failures = 0;
      if (crossfadeState) finishCrossfade();
      else nextTrack(1);
    });
    el.addEventListener('error', function () {
      if (el !== audio) return;
      failures++;
      if (failures < TRACKS.length) nextTrack(1);
    });
    el.addEventListener('timeupdate', function () {
      if (el !== audio) return;
      saveState();
      updateProgress();
      if (audio.duration && audio.duration - audio.currentTime <= PRELOAD_LEAD) startCrossfade();
    });
    el.addEventListener('loadedmetadata', function () {
      if (el !== audio) return;
      updateProgress();
      preloadNext();
    });
    el.addEventListener('play', function () { if (el === audio) paint(); });
    el.addEventListener('pause', function () { if (el === audio) paint(); });
  }
  wireAudio(audio);
  wireAudio(standby);

  window.addEventListener('pagehide', saveState);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') saveState();
  });

  function start() {
    if (muted()) { audio.pause(); paint(); return; }
    audio.play().then(function () {
      ss('set', K_PLAYING, 'true');
      preloadNext();
      paint();
    }).catch(function () { paint(); });
  }

  function toggle() {
    if (audio.paused) {
      ss('set', K_PLAYING, 'true');
      audio.volume = targetVolume();
      audio.play().then(function () { preloadNext(); paint(); }).catch(function () { paint(); });
    } else {
      clearCrossfade(true);
      audio.pause();
      ss('set', K_PLAYING, 'false');
      paint();
    }
  }

  function duck() {
    ducked = true;
    audio.volume = targetVolume();
    if (!muted() && audio.paused) audio.play().catch(function () {});
  }

  function unduck() {
    ducked = false;
    audio.volume = targetVolume();
  }

  function targetFromParam() {
    var raw = params.get('url') || 'index.html';
    var fallback = new URL('index.html', window.location.href).pathname;
    try {
      var u = new URL(raw, window.location.href);
      if (u.origin !== window.location.origin) return fallback;
      if (/\/player-shell\.html$/.test(u.pathname)) return fallback;
      return u.pathname + u.search + u.hash;
    } catch (e) {
      return fallback;
    }
  }

  var initialTarget = targetFromParam();

  function setFrame(path) {
    try {
      if (frame.contentWindow) frame.contentWindow.location.replace(path);
      else frame.src = path;
    } catch (e) {
      frame.src = path;
    }
  }

  function navigate(path) {
    try { window.history.pushState({ cosyPlayer: path }, '', path); } catch (e) {}
    setFrame(path);
  }

  function topPath() {
    return window.location.pathname + window.location.search + window.location.hash;
  }

  function framePath(win) {
    try { return win.location.pathname + win.location.search + win.location.hash; } catch (e) { return ''; }
  }

  function bindLinks(doc, win) {
    if (!doc || doc.__cosyPlayerLinksBound) return;
    doc.__cosyPlayerLinksBound = true;
    doc.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var a = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!a || a.hasAttribute('download') || a.hasAttribute('data-no-pjax')) return;
      var target = (a.getAttribute('target') || '').toLowerCase();
      if (target && target !== '_self' && target !== '_top' && target !== '_parent') return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:|data:)/i.test(href)) return;
      var url;
      try { url = new URL(a.href, win.location.href); } catch (e) { return; }
      if (url.origin !== window.location.origin || /\/player-shell\.html$/.test(url.pathname)) return;
      var path = url.pathname + url.search + url.hash;
      if (path === framePath(win)) return;
      event.preventDefault();
      navigate(path);
    }, false);
  }

  function onFrameLoad() {
    var doc = frame.contentDocument;
    var win = frame.contentWindow;
    if (!doc || !win) return;
    bindLinks(doc, win);
    var path = framePath(win);
    if (path && path !== topPath()) {
      try { window.history.replaceState({ cosyPlayer: path }, '', path); } catch (e) {}
    }
    var pageTitle = doc.title || 'COSYevents';
    var heading = doc.querySelector('h1');
    document.title = pageTitle;
    frame.title = (heading && heading.textContent.trim()) || pageTitle;
    setLang((doc.documentElement && doc.documentElement.lang) || pathLang(path));
    if (!win.location.hash) {
      try { win.scrollTo(0, 0); } catch (e) {}
    }
    paint();
  }

  frame.addEventListener('load', onFrameLoad);
  window.addEventListener('popstate', function (event) {
    var path = event.state && event.state.cosyPlayer;
    if (!path) path = framePath(frame.contentWindow);
    if (path) setFrame(path);
  });

  try { window.history.replaceState({ cosyPlayer: initialTarget }, '', initialTarget); } catch (e) {}
  frame.src = initialTarget;
  setLang(pathLang(initialTarget));
  paint();
  setupMediaSession();
  start();

  toggleBtn.addEventListener('click', toggle);
  prevBtn.addEventListener('click', function () { nextTrack(-1); });
  nextBtn.addEventListener('click', function () { nextTrack(1); });
  closeBtn.addEventListener('click', function () {
    ss('set', K_PLAYING, 'false');
    clearCrossfade(true);
    audio.pause();
    var path = framePath(frame.contentWindow);
    window.location.replace(path || '/');
  });

  window.COSYPlayerShell = {
    get audio() { return audio; },
    toggle: toggle,
    play: function () { ss('set', K_PLAYING, 'true'); audio.volume = targetVolume(); audio.play().then(function () { preloadNext(); paint(); }).catch(function () { paint(); }); },
    pause: function () { clearCrossfade(true); audio.pause(); ss('set', K_PLAYING, 'false'); paint(); },
    duck: duck,
    unduck: unduck,
    isDucked: function () { return ducked; },
    label: function () { return LABELS[lang]; }
  };
})();
