/**
 * COSYevents glue for the shared founder editor (shared/js/cms-editor.js, from COSYstudio).
 * Everything site-specific lives here: Supabase config, SDK loading, the client. The editor itself is
 * identical on every COSY site.
 */
(function () {
  'use strict';
  if (window.__cosyCmsBoot) return;
  window.__cosyCmsBoot = true;


  function root() {
    var cs = document.currentScript && document.currentScript.getAttribute('src');
    if (!cs) {
      var all = document.scripts;
      for (var i = all.length - 1; i >= 0; i--) {
        var s = all[i].getAttribute('src') || '';
        if (s.indexOf('cms-boot.js') !== -1) { cs = s; break; }
      }
    }
    return cs ? cs.replace(/shared\/js\/cms-boot\.js.*$/, '') : '';
  }
  var ROOT = root();

  function loadScript(src, cb) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = function () { cb(true); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }

  function loadConfig(cb) {
    if (window.COSY_EVENTS_CONFIG && window.COSY_EVENTS_CONFIG.SUPABASE_URL) {
      cb({ enabled: true, url: window.COSY_EVENTS_CONFIG.SUPABASE_URL, anonKey: window.COSY_EVENTS_CONFIG.SUPABASE_ANON_KEY, storageKey: 'cosy-auth' });
      return;
    }
    fetch(ROOT + 'shared/config/supabase.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) { cb(c || { enabled: false }); })
      .catch(function () { cb({ enabled: false }); });
  }

  function loadSdk(cb) {
    if (window.supabase && window.supabase.createClient) return cb(window.supabase);
    var existing = document.querySelector('script[src*="vendor/supabase.js"]');
    if (existing) { existing.addEventListener('load', function () { cb(window.supabase); }); return; }
    loadScript(ROOT + 'shared/vendor/supabase.js', function (ok) { cb(ok ? window.supabase : null); });
  }

  // A signed-in founder needs the SDK straight away to render the toolbar.
  function hasStoredSession() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (key && key.indexOf('cosy-auth') === 0 && (localStorage.getItem(key) || '').length > 20) return true;
      }
    } catch (e) { /* storage blocked: treat as anonymous */ }
    return false;
  }

  // Readers only need the SDK when this page actually carries stored edits. Ask the
  // REST endpoint directly (the anon key is already public) and skip the 110 KB
  // vendor bundle when the answer is "no edits", which is every page today.
  function probeOverrides(cfg, cb) {
    var url = String(cfg.url).replace(/\/+$/, '') + '/rest/v1/cms_page_overrides?select=content&page_path=eq.'
      + encodeURIComponent(window.location.pathname);
    fetch(url, { headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        var content = rows && rows[0] && rows[0].content;
        cb(content && typeof content === 'object' && Object.keys(content).length > 0);
      })
      .catch(function () { cb(false); });
  }

  var booted = false;
  function boot(cfg) {
    if (booted) return;
    booted = true;
    window.COSY_CMS_NO_AUTOINIT = true; // we start it ourselves, with this site's client
    loadScript(ROOT + 'shared/js/cms-editor.js', function (ok) {
      if (!ok || !window.CosyCms) return;
      loadSdk(function (lib) {
        if (!lib) return;
        var client = (window.CosyAuth && window.CosyAuth.getClient && window.CosyAuth.getClient())
          || (window.AuthSSO && window.AuthSSO.getState && window.AuthSSO.getState().client)
          || lib.createClient(cfg.url, cfg.anonKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce', storageKey: cfg.storageKey || 'cosy-auth' }
          });
        var Cms = window.CosyCms;
        Cms.init({ getClient: function () { return client; } });
        // Show the toolbar after a login on this page, without re-applying overrides over any edits.
        window.addEventListener('cosy:auth', function () {
          if (document.getElementById('cosy-founder-cms-toolbar')) return;
          Cms.resolveVerifiedUser(client).then(function (u) {
            if (u && Cms.isFounderRole(u.role)) Cms.renderToolbar(client, u, window.location.pathname);
          });
        });
      });
    });
  }

  loadConfig(function (cfg) {
    if (!cfg || !cfg.enabled) return;
    if (hasStoredSession()) return boot(cfg);
    probeOverrides(cfg, function (hasEdits) {
      if (hasEdits) return boot(cfg);
      // Logging in on this page must still reveal the toolbar, so boot on demand.
      window.addEventListener('cosy:auth', function () { boot(cfg); }, { once: true });
    });
  });
})();
