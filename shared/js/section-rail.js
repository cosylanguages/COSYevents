/**
 * Right-edge section navigation for long COSYevents pages.
 *
 * It follows the COSYlanguages rail: one dot per section, an active dot for
 * the section under the reading line, and a back-to-top chevron. Pages with
 * fewer than three sections get no rail, so short decks are left alone.
 */
(function () {
  'use strict';

  var TEXT = {
    en: { nav: 'Section navigation', top: 'Back to top' },
    fr: { nav: 'Navigation par section', top: 'Haut de page' },
    it: { nav: 'Navigazione sezioni', top: 'Torna su' },
    ru: { nav: 'Навигация по разделам', top: 'Наверх' },
    el: { nav: 'Πλοήγηση ενοτήτων', top: 'Επιστροφή στην αρχή' }
  };

  var cleanup = null;

  function pageText(key) {
    var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    var dict = TEXT[lang] || TEXT.en;
    return dict[key] || TEXT.en[key];
  }

  function cleanLabel(raw) {
    var text = String(raw || '')
      .replace(/[▲▼]/g, '')
      .replace(/\s*\d+\s*(games|sessions|words|items)\s*$/gi, '')
      .trim();
    if (text.length > 28) {
      var shortText = text.split(/\s*[\u2014\-–:]\s*/)[0].trim();
      if (shortText && shortText.length <= 28) return shortText;
      return text.substring(0, 25) + '...';
    }
    return text;
  }

  function navOffset() {
    var nav = document.querySelector('#cosy-nav, .sd-sticky-header, .cosy-navbar');
    return (nav ? nav.getBoundingClientRect().height : 0) + 16;
  }

  function scrollTo(top) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  function init() {
    if (cleanup) cleanup();
    cleanup = null;

    var oldRail = document.querySelector('.cosy-side-dots');
    if (oldRail) oldRail.remove();
    document.body.classList.remove('has-section-rail');

    var main = document.querySelector('main.page, main.content-container, main, article, #main-content');
    if (!main) return;

    var candidates = main.querySelectorAll('section[id], div[id].sec-block, [data-rail-section], #reviews');
    var sections = [];
    var seen = {};

    Array.prototype.forEach.call(candidates, function (el) {
      var id = el.id;
      if (!id || seen[id]) return;
      if (el.closest('#cosy-nav, #cosy-nav-drawer, footer, header, #pin-modal, #back-to-top, .cosy-side-dots')) return;
      if (el.tagName === 'DIV' && !el.textContent.trim() && el.parentElement && el.parentElement.tagName === 'SECTION') return;
      if (!el.getBoundingClientRect().height) return;

      var raw = el.getAttribute('data-rail-label') || '';
      if (!raw && id === 'reviews') raw = 'Reviews';
      if (!raw) {
        var heading = el.querySelector('.sec-h2, .section-title, .calc-title, .club-reviews-heading, h2, h3, .sec-tag');
        raw = heading ? heading.textContent.trim() : '';
      }
      if (!raw) {
        raw = id.replace(/^[smp]-/, '').replace(/-/g, ' ');
        raw = raw.charAt(0).toUpperCase() + raw.slice(1);
      }

      var label = cleanLabel(raw);
      if (!label) return;

      seen[id] = true;
      sections.push({ id: id, label: label, el: el });
    });

    if (sections.length < 3) return;

    var rail = document.createElement('nav');
    rail.className = 'cosy-side-dots';
    rail.setAttribute('aria-label', pageText('nav'));

    var topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'cosy-side-dot-top';
    topBtn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 9.5V2.5M2.5 6 6 2.5 9.5 6"></path></svg><span class="cosy-dot-tooltip" aria-hidden="true"></span>';
    topBtn.setAttribute('aria-label', pageText('top'));
    topBtn.querySelector('.cosy-dot-tooltip').textContent = pageText('top');
    topBtn.addEventListener('click', function () { scrollTo(0); });
    rail.appendChild(topBtn);

    var dots = sections.map(function (section) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cosy-side-dot';
      btn.setAttribute('aria-label', section.label);

      var tooltip = document.createElement('span');
      tooltip.className = 'cosy-dot-tooltip';
      tooltip.setAttribute('aria-hidden', 'true');
      tooltip.textContent = section.label;
      btn.appendChild(tooltip);

      btn.addEventListener('click', function () {
        var target = document.getElementById(section.id);
        if (target) scrollTo(target.getBoundingClientRect().top + window.scrollY - navOffset());
      });

      rail.appendChild(btn);
      return { id: section.id, btn: btn, el: section.el };
    });

    document.body.appendChild(rail);
    document.body.classList.add('has-section-rail');

    var queued = false;
    var updateActive = function () {
      queued = false;
      var line = window.innerHeight * 0.25;
      var current = null;
      dots.forEach(function (item) {
        var rect = item.el.getBoundingClientRect();
        if (rect.height && rect.top <= line) current = item;
      });
      if (!current && dots.length) current = dots[0];
      // At the bottom the last section may sit above the reading line because
      // the footer fills the rest of the viewport; keep its dot active anyway.
      if (dots.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = dots[dots.length - 1];
      }
      dots.forEach(function (item) {
        var on = item === current;
        item.btn.classList.toggle('active', on);
        if (on) item.btn.setAttribute('aria-current', 'true');
        else item.btn.removeAttribute('aria-current');
      });
    };
    var queueUpdate = function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(updateActive);
    };

    if (document.querySelector('.ev-brand[data-ecosystem-trigger], .ce-nav-brand[data-ecosystem-trigger], .cosy-global-ecosystem')) {
      var syncDock = function () {
        var body = document.body;
        if (!body || !body.classList) return;
        body.classList.add('ce-dock-ready');
        body.classList.toggle('ce-scrolled', window.scrollY > 240);
      };
      window.addEventListener('scroll', syncDock, { passive: true });
      syncDock();
    }

    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate, { passive: true });
    updateActive();

    cleanup = function () {
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', init, { once: true });
  document.addEventListener('cosy:content-rendered', init);

  window.CosySectionRail = { init: init };
})();
