/**
 * Event-pass price calculator for the COSYevents homepage and club hub.
 *
 * The component is deliberately small: it changes the quote, the per-session
 * estimate and the WhatsApp deep link, and nothing else. Pass prices stay in
 * euro; other currencies are display conversions with the rate date printed
 * beside them.
 */
(function () {
  'use strict';

  var LEVELS = {
    beginner: 'Beginner (A1)',
    a2: 'Elementary (A2)',
    intermediate: 'Intermediate (B1–B2)',
    advanced: 'Advanced (C1–C2)'
  };

  var PLANS = {
    single: { price: 8, period: 'first session free', label: 'Single Session Pass' },
    week: { price: 15, period: '/ week', label: '1-Week Pass' },
    month: { price: 45, period: '/ month', label: '1-Month Pass' }
  };

  var CURRENCIES = {
    EUR: { symbol: '€', rate: 1 },
    USD: { symbol: '$', rate: 1.08 },
    RUB: { symbol: '₽', rate: 98 }
  };

  var FX_AS_OF = '2026-12';

  function formatMoney(amount, currency, decimals) {
    var c = CURRENCIES[currency] || CURRENCIES.EUR;
    var value = amount * c.rate;
    var text = decimals
      ? value.toFixed(decimals)
      : String(Math.round(value));
    return c.symbol + text;
  }

  function fxLabel(currency) {
    if (currency === 'EUR') return '';
    var date = FX_AS_OF;
    try {
      date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
        year: 'numeric',
        month: 'short'
      }).format(new Date(FX_AS_OF + '-01T00:00:00'));
    } catch (e) {
      // Older engines keep the ISO month.
    }
    return ' Approximate conversion; rates as of ' + date + '.';
  }

  function init() {
    var root = document.querySelector('[data-event-calculator]');
    if (!root) return;

    var levelEl = root.querySelector('#calc-level-select');
    var planEl = root.querySelector('#calc-plan-select');
    var currencyEl = root.querySelector('#calc-currency-select');
    if (!levelEl || !planEl) return;

    var priceEl = root.querySelector('#calc-price-display');
    var periodEl = root.querySelector('#calc-billing-period');
    var titleEl = root.querySelector('#calc-plan-title');
    var descEl = root.querySelector('#calc-plan-desc');
    var unitEl = root.querySelector('#calc-unit-price');
    var noteEl = root.querySelector('#calc-note');
    var waBtn = root.querySelector('#calc-wa-btn');
    var tgBtn = root.querySelector('#calc-tg-btn');

    function update() {
      var level = levelEl.value;
      var plan = planEl.value;
      var currency = currencyEl ? currencyEl.value : 'EUR';
      var levelLabel = LEVELS[level] || LEVELS.intermediate;
      var data = PLANS[plan] || PLANS.month;
      var free = plan === 'single';
      var price = free ? 0 : data.price;
      var priceText = formatMoney(price, currency);
      var singlePrice = formatMoney(8, currency);
      var title = data.label + ' • ' + levelLabel;
      var description;
      var unit;
      var note;
      var sessions;

      if (free) {
        description = 'Join one live session of your choice. Your first session is free; single sessions after that are ' + singlePrice + '.';
        unit = 'First session free • ' + singlePrice + ' after';
        note = 'No commitment. Come and try a session.';
      } else if (plan === 'week') {
        description = 'Access to all live sessions at your level for 7 days, for example 2 Speaking Clubs and 1 Karaoke Night.';
        unit = '≈ ' + formatMoney(15 / 3, currency, 2) + ' per session if you attend 3';
        note = 'Save ≈ ' + formatMoney((3 * 8) - 15, currency) + ' compared with 3 single sessions.';
      } else {
        sessions = level === 'beginner'
          ? '8 Basic Speaking Clubs at 2 a week'
          : '8 Speaking Clubs at 2 a week';
        description = 'Access to all live sessions at your level for one month, up to 14 in a typical month (' + sessions + ', 4 Karaoke Nights, 1 Film Night and 1 Game Evening). Includes session decks and COSYlanguages Passport progress backup.';
        unit = '≈ ' + formatMoney(45 / 14, currency, 2) + ' per session if you attend all 14';
        note = 'Best value • save ≈ ' + formatMoney((14 * 8) - 45, currency) + ' compared with 14 single sessions.';
      }

      if (priceEl) priceEl.textContent = priceText;
      if (periodEl) periodEl.textContent = data.period;
      if (titleEl) titleEl.textContent = title;
      if (descEl) descEl.textContent = description;
      if (unitEl) unitEl.textContent = unit;
      if (noteEl) noteEl.textContent = note + fxLabel(currency);

      if (waBtn) {
        var message = free
          ? 'Hi! I’d like to claim my free first session (' + levelLabel + ').'
          : 'Hi! I’d like to reserve a ' + data.label + ' (' + levelLabel + ') for ' + priceText + ' ' + currency + '.';
        waBtn.href = 'https://wa.me/330766784195?text=' + encodeURIComponent(message);
      }
      if (tgBtn) tgBtn.setAttribute('aria-label', 'Ask about the ' + data.label + ' on Telegram');
    }

    [levelEl, planEl, currencyEl].forEach(function (el) {
      if (el) el.addEventListener('change', update);
    });
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.CosyEventCalculator = { refresh: init };
})();
