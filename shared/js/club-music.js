/**
 * COSYevents club background music.
 *
 * Plays a low-volume, shuffled playlist (shared/audio/music/background1-9.mp3) while a visitor is
 * inside a speaking club. Migrated from the legacy COSYlanguages ui.js (setupWonderMusic).
 *
 * - Starts automatically on club pages. If the browser blocks autoplay, it starts on the first
 *   click, key press or touch.
 * - Shuffled queue, position and the on/off choice are kept in sessionStorage so the music carries
 *   from page to page inside one visit, and stays off once the visitor turns it off.
 * - Once playback starts the visitor moves into player-shell.html, which owns the top-level audio
 *   and loads the real page in an iframe; in-shell navigation is therefore gapless.
 * - Hub pages get a toggle button in their hero; every other club page gets a small floating
 *   toggle so the music can always be paused.
 * - Voiceovers lower the music via COSYClubMusic.duck() / unduck(); inside the shell this is a
 *   proxy to COSYPlayerShell.
 *
 * Loaded by shared/js/cosyevents-session.js on club paths, or directly with a <script> tag.
 */
(function () {
  'use strict';
  if (window.COSYClubMusic) return;

  var CLUB_PATH = /speaking-clubs|i-couldnt-help-but-wonder|keeping-up-with-science|lets-celebrate|the-greatest-quotes|mind-matters|my-life-with-without|debatable-relatable|if-you-were|long-reads|premium-events\/clubs\//;
  var TRACKS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  var VOLUME = 0.15;
  var DUCKED_VOLUME = 0.03;
  var K_QUEUE = 'cosy_bg_music_queue';
  var K_INDEX = 'cosy_bg_music_index';
  var K_TIME = 'cosy_wonder_music_time';
  var K_PLAYING = 'cosy_wonder_music_playing';

  var pathname = window.location.pathname;
  var clubPage = CLUB_PATH.test(pathname);

  function ss(method, key, value) {
    try {
      if (method === 'get') return window.sessionStorage.getItem(key);
      if (method === 'set') window.sessionStorage.setItem(key, value);
    } catch (e) {}
    return null;
  }

  // A visitor who started the music in a club keeps it on the next page, even
  // when that page is not a club page. A first visit to a non-club page stays
  // silent until the visitor asks for music there.
  var sessionPlaying = ss('get', K_PLAYING) === 'true';

  function rootPrefix() {
    var me = document.currentScript;
    var src = me && me.getAttribute('src');
    if (!src) {
      var scripts = document.scripts || [];
      for (var i = scripts.length - 1; i >= 0; i--) {
        var s = scripts[i].getAttribute('src') || '';
        if (s.indexOf('club-music.js') !== -1) { src = s; break; }
      }
    }
    if (!src) return '../../';
    src = src.split('?')[0].split('#')[0];
    return src.replace('shared/js/club-music.js', '');
  }
  var root = rootPrefix();

  // Inside the persistent shell the top-level player owns the audio. Expose
  // the same small API so voiceovers can still duck/restore the shared track.
  var shellHost = null;
  try {
    if (window.parent !== window) shellHost = window.parent.COSYPlayerShell || null;
  } catch (e) {}
  if (shellHost) {
    window.COSYClubMusic = {
      duck: function () { if (shellHost.duck) shellHost.duck(); },
      unduck: function () { if (shellHost.unduck) shellHost.unduck(); },
      isDucked: function () { return !!(shellHost.isDucked && shellHost.isDucked()); },
      toggle: function () { if (shellHost.toggle) shellHost.toggle(); },
      audio: shellHost.audio
    };
    window.cosyWonderAudio = shellHost.audio;
    return;
  }

  if (!clubPage && !sessionPlaying) return;

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function playlist() {
    var queue = null;
    try { queue = JSON.parse(ss('get', K_QUEUE) || 'null'); } catch (e) {}
    if (!Array.isArray(queue) || queue.length !== TRACKS.length) {
      queue = shuffle(TRACKS);
      ss('set', K_QUEUE, JSON.stringify(queue));
    }
    var index = parseInt(ss('get', K_INDEX) || '0', 10);
    if (isNaN(index) || index < 0 || index >= queue.length) {
      index = 0;
      ss('set', K_INDEX, '0');
    }
    return { queue: queue, index: index };
  }

  function trackUrl(n) { return root + 'shared/audio/music/background' + n + '.mp3'; }

  var state = playlist();
  // Keep the 2-3 MB track off the first paint; play() fetches it on demand.
  var audio = new Audio();
  audio.preload = 'none';
  audio.src = trackUrl(state.queue[state.index] || 1);
  audio.loop = false;
  audio.volume = VOLUME;
  window.cosyWonderAudio = audio; // legacy name, kept for compatibility

  var saved = parseFloat(ss('get', K_TIME) || '');
  if (!isNaN(saved) && saved > 0) {
    try { audio.currentTime = saved; } catch (e) {}
    audio.addEventListener('loadedmetadata', function () {
      if (audio.currentTime < 0.5) {
        try { audio.currentTime = saved; } catch (e) {}
      }
    }, { once: true });
  }

  var ducked = false;
  var failures = 0;
  var enteringShell = false;

  function enterShell() {
    if (enteringShell || shellHost) return;
    enteringShell = true;
    var target = window.location.pathname + window.location.search + window.location.hash;
    var time = (!isNaN(saved) && saved > 0) ? String(saved) : (ss('get', K_TIME) || '0');
    // A fresh Audio object often reports 0 before metadata arrives; prefer a
    // non-zero saved position so the shell resumes where the visitor stopped.
    if (!audio.paused && audio.currentTime > 0.5) time = String(audio.currentTime);
    var url = root + 'player-shell.html?url=' + encodeURIComponent(target) +
      '&track=' + encodeURIComponent(String(state.index)) +
      '&time=' + encodeURIComponent(time);
    ss('set', K_PLAYING, 'true');
    window.location.href = url;
  }

  function muted() { return ss('get', K_PLAYING) === 'false'; }

  function nextTrack() {
    var s = playlist();
    var next = s.index + 1;
    var queue = s.queue;
    if (next >= queue.length) { queue = shuffle(TRACKS); next = 0; }
    ss('set', K_QUEUE, JSON.stringify(queue));
    ss('set', K_INDEX, String(next));
    ss('set', K_TIME, '0');
    audio.src = trackUrl(queue[next]);
    audio.currentTime = 0;
    if (!muted()) audio.play().catch(function () {});
  }

  audio.addEventListener('ended', function () { failures = 0; nextTrack(); });
  audio.addEventListener('error', function () {
    // A missing/broken track should not stall the playlist; give up after one full lap.
    failures++;
    if (failures < TRACKS.length) nextTrack();
  });
  audio.addEventListener('timeupdate', function () {
    if (!audio.paused) ss('set', K_TIME, String(audio.currentTime));
  });
  function saveState() {
    if (!audio.paused) ss('set', K_TIME, String(audio.currentTime));
  }
  window.addEventListener('pagehide', saveState);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') saveState();
  });

  // Toggle button -------------------------------------------------------------------------------
  var lang = /\/fr\//.test(pathname) ? 'fr'
    : /\/it\//.test(pathname) ? 'it'
    : /\/ru\//.test(pathname) ? 'ru'
    : /\/el\//.test(pathname) ? 'el'
    : /\/es\//.test(pathname) ? 'es'
    : 'en';
  var LABELS = {
    en: { play: 'Play Background Music', pause: 'Pause Background Music' },
    fr: { play: '\uD83C\uDFB5 Jouer la musique d\u2019ambiance', pause: '\uD83C\uDFB5 Suspendre la musique d\u2019ambiance' },
    it: { play: 'Riproduci musica di sottofondo', pause: 'Metti in pausa la musica di sottofondo' },
    ru: { play: '\uD83C\uDFB5 \u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0444\u043E\u043D\u043E\u0432\u043E\u0435 \u0441\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0435\u043D\u0438\u0435', pause: '\uD83C\uDFB5 \u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0444\u043E\u043D\u043E\u0432\u043E\u0435 \u0441\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0435\u043D\u0438\u0435' },
    el: { play: '\u0391\u03BD\u03B1\u03C0\u03B1\u03C1\u03B1\u03B3\u03C9\u03B3\u03AE \u03BC\u03BF\u03C5\u03C3\u03B9\u03BA\u03AE\u03C2 \u03C5\u03C0\u03BF\u03B2\u03AC\u03B8\u03C1\u03BF\u03C5', pause: '\u03A0\u03B1\u03CD\u03C3\u03B7 \u03BC\u03BF\u03C5\u03C3\u03B9\u03BA\u03AE\u03C2 \u03C5\u03C0\u03BF\u03B2\u03AC\u03B8\u03C1\u03BF\u03C5' },
    es: { play: 'Reproducir m\u00FAsica de fondo', pause: 'Pausar la m\u00FAsica de fondo' }
  }[lang];

  var buttons = [];
  function paint() {
    var on = !audio.paused && !muted();
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].textContent = on ? LABELS.pause : LABELS.play;
      if (buttons[i].classList) {
        if (on) buttons[i].classList.add('is-playing');
        else buttons[i].classList.remove('is-playing');
      }
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function toggle() {
    if (audio.paused) {
      ss('set', K_PLAYING, 'true');
      audio.play().then(function () { paint(); enterShell(); }).catch(function () { paint(); });
    } else {
      audio.pause();
      ss('set', K_PLAYING, 'false');
      paint();
    }
  }

  function addStyles() {
    if (document.getElementById('cosy-club-music-styles')) return;
    var st = document.createElement('style');
    st.id = 'cosy-club-music-styles';
    st.textContent =
      '.cosy-club-music-btn{font:600 0.9rem/1.2 system-ui,sans-serif;padding:.6rem 1.1rem;border-radius:999px;border:1px solid #087A80;background:#087A80;color:#fff;cursor:pointer}' +
      '.cosy-club-music-btn:hover{background:#2e1f70}' +
      '.cosy-club-music-btn:focus-visible{outline:3px solid #FFC857;outline-offset:2px}' +
      '.cosy-club-music-float{position:fixed;right:16px;bottom:74px;z-index:9000;box-shadow:0 4px 14px rgba(0,0,0,.25);font-size:.8rem;padding:.5rem .9rem}' +
      '@media (max-width:1100px){.cosy-club-music-float{width:44px;height:44px;padding:0;border-radius:50%;font-size:0;display:inline-flex;align-items:center;justify-content:center}.cosy-club-music-float::before{content:"\\266B";font-size:1.15rem;line-height:1}.cosy-club-music-float.is-playing::before{content:"\\275A\\275A";font-size:.72rem;letter-spacing:.05em}}';
    document.head.appendChild(st);
  }

  function makeButton(floating) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cosy-club-music-btn' + (floating ? ' cosy-club-music-float' : '');
    if (floating && document.body) document.body.classList.add('ce-has-float-controls');
    b.addEventListener('click', toggle);
    buttons.push(b);
    return b;
  }


  function syncFloatControls() {
    var body = document.body;
    if (!body || !body.classList || typeof body.classList.toggle !== 'function') return;
    body.classList.add('ce-dock-ready');
    body.classList.toggle('ce-scrolled', window.scrollY > 240);
  }
  window.addEventListener('scroll', syncFloatControls, { passive: true });
  syncFloatControls();

  function mountButton() {
    if (document.getElementById('cosy-club-music-toggle')) return;
    addStyles();
    var isSession = /\/sessions\//.test(pathname);
    var hero = !isSession && (document.querySelector('.club-hero .club-hero-copy') || document.querySelector('.club-hero') || document.querySelector('.hero-left') || document.querySelector('.hero'));
    var wrap = document.createElement('div');
    wrap.id = 'cosy-club-music-toggle';
    if (hero) {
      wrap.style.marginTop = '1.5rem';
      wrap.appendChild(makeButton(false));
      hero.appendChild(wrap);
    } else {
      wrap.appendChild(makeButton(true));
      document.body.appendChild(wrap);
    }
    paint();
  }

  // Autoplay -------------------------------------------------------------------------------------
  function start() {
    if (muted()) { audio.pause(); paint(); return; }
    audio.play().then(function () {
      ss('set', K_PLAYING, 'true');
      paint();
      enterShell();
    }).catch(function () {
      var kick = function (event) {
        // Autoplay unlocks on a page gesture, not on a control. Without this,
        // the first calculator or section-rail click moved the visitor into
        // the player shell before the control could do its job.
        if (event && event.target && event.target.closest &&
            event.target.closest('a, button, select, input, textarea, summary, label, [onclick], [role="button"], .rank-card, .edv-poll-card, .cosy-side-dots')) {
          return;
        }
        if (muted()) return release();
        audio.play().then(function () { ss('set', K_PLAYING, 'true'); paint(); release(); enterShell(); }).catch(function () {});
      };
      var release = function () {
        document.removeEventListener('click', kick);
        document.removeEventListener('keydown', kick);
        document.removeEventListener('touchstart', kick);
      };
      document.addEventListener('click', kick);
      document.addEventListener('keydown', kick);
      document.addEventListener('touchstart', kick);
    });
  }

  window.addEventListener('pageshow', function (event) {
    if (event.persisted && !muted() && audio.paused) start();
  });

  function init() { mountButton(); start(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.COSYClubMusic = {
    duck: function () {
      ducked = true;
      audio.volume = DUCKED_VOLUME;
      if (!muted() && audio.paused) audio.play().catch(function () {});
    },
    unduck: function () { ducked = false; audio.volume = VOLUME; },
    isDucked: function () { return ducked; },
    toggle: toggle,
    audio: audio
  };
})();
