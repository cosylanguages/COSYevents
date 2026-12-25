/**
 * COSYlanguages Ecosystem Dock (shared)
 * File: js/ecosystem-strip.js
 *
 * A compact, hover-or-tap ecosystem launcher for every COSYlanguages site except the hub.
 * It replaces the old always-open link bar with a small dock in the bottom-right corner.
 * The dock is always present, but it only takes space when the visitor opens it.
 *
 * Hosts mount it with:
 *   <link rel="stylesheet" href="https://cosylanguages.github.io/COSYlanguages/css/ecosystem-strip.css">
 *   <div data-ecosystem-strip data-self="events"></div>
 *   <script src="https://cosylanguages.github.io/COSYlanguages/js/ecosystem-strip.js" defer></script>
 *
 * `data-self` (languages|events|data|tools|practice|games|magazine|manuals|platform|world)
 * removes the host's own link. COSYplatform is gated; the session is read from the shared
 * Supabase storage key "cosy-auth" (same key every COSYlanguages site writes), and the dock
 * updates live when the visitor signs in or out in another tab.
 *
 * Add `data-theme-toggle` to the mount to opt into the shared theme engine (dark mode): the
 * saved or system theme is applied on load and, when the page has no theme control of its own,
 * a toggle is added to the dock's trailing slot. Pages without the attribute are not touched.
 */

(function () {
    'use strict';

    var BASE = 'https://cosylanguages.github.io/';

    // Free / open sites every visitor sees, in canonical order. The host's own entry is
    // dropped via data-self.
    var PUBLIC_DESTINATIONS = [
        { key: 'languages', label: 'COSYlanguages', icon: '⌂', url: BASE + 'COSYlanguages/', promise: 'Lessons, teachers and the whole map', group: 'learn' },
        { key: 'data',      label: 'COSYdictionary',      icon: '▥', url: BASE + 'COSYdictionary/',      promise: 'Vocabulary, dictionaries and open data', group: 'learn' },
        { key: 'tools',     label: 'COSYtools',     icon: '⌕', url: BASE + 'COSYtools/',     promise: 'Conjugation, grammar and reference tools', group: 'learn' },
        { key: 'practice',  label: 'COSYpractice',  icon: '❝', url: BASE + 'COSYpractice/',  promise: 'Daily drills and speaking prompts', group: 'learn' },
        { key: 'manuals',   label: 'COSYmanuals',   icon: '▤', url: BASE + 'COSYmanuals/',   promise: 'Grammar manuals and textbooks', group: 'learn' },
        { key: 'events',    label: 'COSYevents',    icon: '✧', url: BASE + 'COSYevents/',    promise: 'Speaking clubs and live workshops', group: 'live' },
        { key: 'games',     label: 'COSYgames',     icon: '⚄', url: BASE + 'COSYgames/',     promise: 'Games that make practice feel like play', group: 'live' },
        { key: 'magazine',  label: 'COSYmagazine',  icon: '▤', url: BASE + 'COSYmagazine/',  promise: 'Articles, guides and podcasts', group: 'live' },
        { key: 'world',     label: 'COSYworld',     icon: '➤', url: BASE + 'COSYworld/',     promise: 'An open world for language adventures', group: 'live' }
    ];

    // The reserved tier. These stay visible to everyone so the two ecosystems are legible;
    // signed-out visitors get a locked card that leads to sign-in, signed-in visitors get
    // the live link. Role checks remain on COSYplatform and the live room, not here.
    var MEMBER_DESTINATIONS = [
        { key: 'platform', label: 'COSYplatform', icon: '⌂', url: BASE + 'COSYplatform/hub.html', promise: 'Your courses, progress and class space', group: 'space', isGated: true },
        { key: 'live-classroom', label: 'Live classroom', icon: '▷', url: BASE + 'COSYevents/live-classroom.html', promise: 'Join a booked speaking-club room', group: 'space', isGated: true }
    ];

    var GROUPS = [
        { key: 'learn',  label: 'Learn & explore', tier: 'free' },
        { key: 'live',   label: 'Live & play',     tier: 'free' },
        { key: 'space',  label: 'Your space',      tier: 'member' }
    ];

    var AUTH_STORAGE_KEY = 'cosy-auth';

    // UI chrome translated for the languages the ecosystem ships. Destination promises stay
    // in English because the product names and the ecosystem vocabulary are English.
    var STRINGS = {
        en: {
            brand: '⊕ COSYlanguages Ecosystem:',
            label: 'COSYlanguages Ecosystem products',
            trigger: 'Ecosystem',
            menuLabel: 'COSYlanguages ecosystem navigation',
            panelTitle: 'Ecosystem',
            close: 'Close ecosystem menu',
            here: 'You are here',
            intro: 'A quiet map of the COSYlanguages ecosystem.',
            note: 'Every site stays independent. Your data stays where it belongs.',
            tiers: { free: 'Free & open', member: 'Students & teachers' },
            memberNote: 'Students and teachers: sign in to open your workspace.',
            memberCta: 'Sign in',
            signedInNote: 'Signed in. Your workspace is unlocked.',
            openSpace: 'Open your space',
            nav: { label: 'COSYlanguages ecosystem', languages: 'Languages', events: 'Clubs & events', magazine: 'Magazine', practice: 'Practice', login: 'Log in', contact: 'Contact us' },
            groups: { learn: 'Learn & explore', live: 'Live & play', space: 'Your space' }
        },
        fr: {
            brand: '⊕ Écosystème COSYlanguages :',
            label: 'Produits de l’écosystème COSYlanguages',
            trigger: 'Écosystème',
            menuLabel: 'Navigation de l’écosystème COSYlanguages',
            panelTitle: 'Écosystème',
            close: 'Fermer le menu de l’écosystème',
            here: 'Vous êtes ici',
            intro: 'Une carte tranquille de tous les sites COSYlanguages.',
            note: 'Chaque site reste indépendant. Vos données restent là où elles doivent être.',
            tiers: { free: 'Gratuit et ouvert', member: 'Élèves et enseignants' },
            memberNote: 'Élèves et enseignants : connectez-vous pour ouvrir votre espace.',
            memberCta: 'Connexion',
            signedInNote: 'Vous êtes connecté. Votre espace est déverrouillé.',
            openSpace: 'Ouvrir votre espace',
            nav: { label: 'Écosystème COSYlanguages', languages: 'Langues', events: 'Clubs et événements', magazine: 'Magazine', practice: 'Pratique', login: 'Connexion', contact: 'Nous contacter' },
            groups: { learn: 'Apprendre et explorer', live: 'Vivre et jouer', space: 'Votre espace' }
        },
        it: {
            brand: '⊕ Ecosistema COSYlanguages:',
            label: 'Prodotti dell’ecosistema COSYlanguages',
            trigger: 'Ecosistema',
            menuLabel: 'Navigazione dell’ecosistema COSYlanguages',
            panelTitle: 'Ecosistema',
            close: 'Chiudi il menu dell’ecosistema',
            here: 'Sei qui',
            intro: 'Una mappa tranquilla di tutti i siti COSYlanguages.',
            note: 'Ogni sito resta indipendente. I tuoi dati restano dove devono stare.',
            tiers: { free: 'Gratuito e aperto', member: 'Studenti e insegnanti' },
            memberNote: 'Studenti e insegnanti: accedi per aprire il tuo spazio.',
            memberCta: 'Accedi',
            signedInNote: 'Hai effettuato l’accesso. Il tuo spazio è sbloccato.',
            openSpace: 'Apri il tuo spazio',
            nav: { label: 'Ecosistema COSYlanguages', languages: 'Lingue', events: 'Club ed eventi', magazine: 'Rivista', practice: 'Pratica', login: 'Accedi', contact: 'Contattaci' },
            groups: { learn: 'Impara ed esplora', live: 'Vivi e gioca', space: 'Il tuo spazio' }
        },
        ru: {
            brand: '⊕ Экосистема COSYlanguages:',
            label: 'Продукты экосистемы COSYlanguages',
            trigger: 'Экосистема',
            menuLabel: 'Навигация по экосистеме COSYlanguages',
            panelTitle: 'Экосистема',
            close: 'Закрыть меню экосистемы',
            here: 'Вы здесь',
            intro: 'Тихая карта всех сайтов COSYlanguages.',
            note: 'Каждый сайт остаётся независимым. Ваши данные остаются там, где им место.',
            tiers: { free: 'Бесплатно и открыто', member: 'Ученики и преподаватели' },
            memberNote: 'Ученики и преподаватели: войдите, чтобы открыть своё пространство.',
            memberCta: 'Войти',
            signedInNote: 'Вы вошли. Ваше пространство открыто.',
            openSpace: 'Открыть пространство',
            nav: { label: 'Экосистема COSYlanguages', languages: 'Языки', events: 'Клубы и события', magazine: 'Журнал', practice: 'Практика', login: 'Войти', contact: 'Связаться' },
            groups: { learn: 'Учиться и исследовать', live: 'Жить и играть', space: 'Ваше пространство' }
        },
        el: {
            brand: '⊕ Οικοσύστημα COSYlanguages:',
            label: 'Προϊόντα οικοσυστήματος COSYlanguages',
            trigger: 'Οικοσύστημα',
            menuLabel: 'Πλοήγηση στο οικοσύστημα COSYlanguages',
            panelTitle: 'Οικοσύστημα',
            close: 'Κλείσιμο μενού οικοσυστήματος',
            here: 'Είστε εδώ',
            intro: 'Ένας ήρεμος χάρτης όλων των ιστότοπων COSYlanguages.',
            note: 'Κάθε ιστότοπος παραμένει ανεξάρτητος. Τα δεδομένα σας μένουν εκεί που ανήκουν.',
            tiers: { free: 'Δωρεάν και ανοιχτό', member: 'Μαθητές και εκπαιδευτικοί' },
            memberNote: 'Μαθητές και εκπαιδευτικοί: συνδεθείτε για να ανοίξετε τον χώρο σας.',
            memberCta: 'Σύνδεση',
            signedInNote: 'Είστε συνδεδεμένοι. Ο χώρος σας είναι ξεκλείδωτος.',
            openSpace: 'Άνοιγμα χώρου',
            nav: { label: 'Οικοσύστημα COSYlanguages', languages: 'Γλώσσες', events: 'Λέσχες και εκδηλώσεις', magazine: 'Περιοδικό', practice: 'Εξάσκηση', login: 'Σύνδεση', contact: 'Επικοινωνία' },
            groups: { learn: 'Μάθετε και εξερευνήστε', live: 'Ζήστε και παίξτε', space: 'Ο χώρος σας' }
        }
    };

    function stringsFor(lang) {
        var code = String(lang || 'en').slice(0, 2).toLowerCase();
        return STRINGS[code] || STRINGS.en;
    }

    function escapeHTML(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function loginUrl(target) {
        var redirect = '';
        try {
            var destination = target || (window.location && window.location.href);
            if (destination) redirect = '?redirect=' + encodeURIComponent(destination);
        } catch (e) {}
        return BASE + 'COSYlanguages/login.html' + redirect;
    }

    // One top-bar entry point, not four duplicate quick links. The full map lives in the
    // shared panel, so the header stays quiet and the two tiers stay in one place.
    function globalTriggerHTML(t) {
        return '<button type="button" class="cosy-global-ecosystem" data-ecosystem-trigger aria-haspopup="dialog" aria-expanded="false">' +
                '<span class="cosy-global-link-icon" aria-hidden="true">⊕</span>' +
                '<span class="cosy-global-link-label">' + escapeHTML(t.trigger) + '</span>' +
            '</button>';
    }

    function globalToolsHTML(t) {
        var nav = t.nav || STRINGS.en.nav;
        return '<a class="cosy-global-login" href="' + escapeHTML(loginUrl()) + '">' +
                '<span aria-hidden="true">⚿</span><span class="cosy-global-link-label">' + escapeHTML(nav.login) + '</span>' +
            '</a>' +
            '<a class="cosy-global-contact" href="https://wa.me/330766784195?text=Hi!" target="_blank" rel="noopener noreferrer">' +
                '<span aria-hidden="true">❝</span><span class="cosy-global-link-label">' + escapeHTML(nav.contact) + '</span>' +
            '</a>';
    }

    // Fill the optional nav/tools placeholders a host puts in its own top bar. The
    // placeholders are outside [data-ecosystem-strip], so this runs independently.
    function hydrateGlobalChrome() {
        if (!document.querySelectorAll) return;
        var t = stringsFor((document.documentElement && document.documentElement.lang) || 'en');
        var links = document.querySelectorAll('[data-ecosystem-links]');
        Array.prototype.forEach.call(links || [], function (el) {
            if (!el || !el.hasAttribute || !el.hasAttribute('data-ecosystem-links')) return;
            if (el.getAttribute && el.getAttribute('data-filled') === 'true') return;
            el.innerHTML = globalTriggerHTML(t);
            if (el.setAttribute) el.setAttribute('data-filled', 'true');
        });
        var tools = document.querySelectorAll('[data-ecosystem-tools]');
        Array.prototype.forEach.call(tools || [], function (el) {
            if (!el || !el.hasAttribute || !el.hasAttribute('data-ecosystem-tools')) return;
            if (el.getAttribute && el.getAttribute('data-filled') === 'true') return;
            el.innerHTML = globalToolsHTML(t);
            if (el.setAttribute) el.setAttribute('data-filled', 'true');
        });
    }

    function hasTopbarTrigger() {
        return !!(document.querySelector && document.querySelector('[data-ecosystem-trigger]'));
    }

    // A stored Supabase session is a JSON object with access_token and a future expiry. Anything
    // missing, malformed or expired counts as signed out.
    function sessionIsLive(raw) {
        if (!raw) return false;
        var session;
        try { session = JSON.parse(raw); } catch (e) { return false; }
        if (!session || typeof session !== 'object') return false;
        if (!session.access_token && !session.refresh_token) return false;
        if (typeof session.expires_at === 'number' && session.expires_at * 1000 < Date.now()) return false;
        return true;
    }

    function isSignedIn() {
        try {
            return sessionIsLive(window.localStorage.getItem(AUTH_STORAGE_KEY));
        } catch (e) {
            return false;
        }
    }

    function labelFor(key) {
        var all = PUBLIC_DESTINATIONS.concat(MEMBER_DESTINATIONS);
        for (var i = 0; i < all.length; i++) {
            if (all[i].key === key) return all[i].label;
        }
        return key ? key.charAt(0).toUpperCase() + key.slice(1) : '';
    }

    function destinationsFor(selfKey) {
        return PUBLIC_DESTINATIONS.concat(MEMBER_DESTINATIONS).filter(function (dest) {
            return dest.key !== selfKey;
        });
    }

    function cardHTML(dest, signedIn, t) {
        var locked = Boolean(dest.isGated && !signedIn);
        var href = locked ? loginUrl(dest.url) : dest.url;
        var lock = locked ? ' <span class="cosy-eco-card-lock" aria-hidden="true">▣</span>' : '';
        var aria = locked ? ' aria-label="' + escapeHTML(t.memberCta + ' — ' + dest.label) + '"' : '';
        return '<a class="cosy-strip-link cosy-eco-card' + (locked ? ' is-locked' : '') + '" href="' + escapeHTML(href) + '" data-key="' + escapeHTML(dest.key) + '"' +
            (dest.isGated ? ' data-gated="true"' : '') + (locked ? ' data-locked="true"' : '') + aria + '>' +
            '<span class="cosy-eco-card-icon" aria-hidden="true">' + escapeHTML(dest.icon) + '</span>' +
            '<span class="cosy-eco-card-body">' +
                '<span class="cosy-eco-card-title">' + escapeHTML(dest.label) + lock + '</span>' +
                '<span class="cosy-eco-card-promise" lang="en">' + escapeHTML(dest.promise) + '</span>' +
            '</span>' +
            '<span class="cosy-eco-card-arrow" aria-hidden="true">↗</span>' +
            '</a>';
    }

    function groupsHTML(selfKey, t, signedIn) {
        var destinations = destinationsFor(selfKey);
        return GROUPS.map(function (group) {
            var items = destinations.filter(function (dest) { return dest.group === group.key; });
            if (!items.length) return '';
            var title = (t.groups && t.groups[group.key]) || group.label;
            var tier = (t.tiers && t.tiers[group.tier]) || (group.tier === 'member' ? 'Students & teachers' : 'Free & open');
            return '<section class="cosy-eco-group" data-accent="' + escapeHTML(group.key) + '" data-tier="' + escapeHTML(group.tier) + '">' +
                '<h3 class="cosy-eco-group-title"><span class="cosy-eco-tier-badge">' + escapeHTML(tier) + '</span><span>' + escapeHTML(title) + '</span></h3>' +
                '<div class="cosy-eco-grid">' + items.map(function (dest) { return cardHTML(dest, signedIn, t); }).join('') + '</div>' +
                '</section>';
        }).join('');
    }

    function memberCtaInnerHTML(t, signedIn) {
        var note = signedIn ? t.signedInNote : t.memberNote;
        var label = signedIn ? t.openSpace : t.memberCta;
        var href = signedIn ? MEMBER_DESTINATIONS[0].url : loginUrl(MEMBER_DESTINATIONS[0].url);
        return '<span class="cosy-eco-member-note">' + escapeHTML(note) + '</span>' +
            '<a class="cosy-eco-member-link" href="' + escapeHTML(href) + '">' + escapeHTML(label) + '</a>';
    }

    function memberCtaHTML(t, signedIn) {
        return '<div class="cosy-eco-member-cta">' + memberCtaInnerHTML(t, signedIn) + '</div>';
    }

    function introHTML(selfKey, t) {
        var selfLabel = labelFor(selfKey);
        if (!selfLabel) return escapeHTML(t.intro);
        return escapeHTML(t.intro) + ' <span class="cosy-eco-here-inline">' + escapeHTML(t.here) + ': <strong>' + escapeHTML(selfLabel) + '</strong></span>';
    }

    var uid = 0;
    function panelId(host) {
        if (!host.__cosyEcoPanelId) {
            uid += 1;
            host.__cosyEcoPanelId = 'cosy-eco-panel-' + uid;
        }
        return host.__cosyEcoPanelId;
    }

    function dockHTML(id, t) {
        return '<div class="cosy-eco-dock">' +
            '<button type="button" class="cosy-eco-trigger" aria-label="' + escapeHTML(t.trigger) + '" aria-expanded="false" aria-controls="' + escapeHTML(id) + '" aria-haspopup="dialog">' +
                '<span class="cosy-eco-trigger-icon" aria-hidden="true">⊕</span>' +
                '<span class="cosy-eco-trigger-label">' + escapeHTML(t.trigger) + '</span>' +
                '<span class="cosy-eco-trigger-chevron" aria-hidden="true">▾</span>' +
            '</button>' +
            '<span class="cosy-strip-extra"></span>' +
            '</div>';
    }

    function panelHTML(selfKey, id, t, signedIn) {
        return '<div class="cosy-eco-backdrop" hidden aria-hidden="true"></div>' +
            '<div class="cosy-eco-panel" id="' + escapeHTML(id) + '" role="dialog" aria-label="' + escapeHTML(t.menuLabel) + '" hidden>' +
                '<div class="cosy-eco-panel-head">' +
                    '<div class="cosy-eco-panel-heading">' +
                        '<span class="cosy-eco-eyebrow cosy-strip-brand">' + escapeHTML(t.brand) + '</span>' +
                        '<h2 class="cosy-eco-panel-title">' + escapeHTML(t.panelTitle) + '</h2>' +
                    '</div>' +
                    '<button type="button" class="cosy-eco-close" aria-label="' + escapeHTML(t.close) + '">✕</button>' +
                '</div>' +
                '<p class="cosy-eco-panel-intro">' + introHTML(selfKey, t) + '</p>' +
                '<div class="cosy-eco-panel-body">' + groupsHTML(selfKey, t, signedIn) + '</div>' +
                memberCtaHTML(t, signedIn) +
                '<div class="cosy-eco-panel-foot"><span class="cosy-eco-foot-note">' + escapeHTML(t.note) + '</span></div>' +
            '</div>';
    }

    // Hosts may keep their own trailing control (e.g. COSYtools' theme toggle) inside the dock:
    //   <div data-ecosystem-strip data-self="tools"><button id="cosy-theme-toggle">…</button></div>
    var EXTRA_SELECTOR = '[data-strip-extra], #cosy-theme-toggle';

    function render(host) {
        var selfKey = (host.getAttribute('data-self') || '').trim().toLowerCase();
        var lang = host.getAttribute('data-lang') ||
            (document.documentElement && document.documentElement.lang) || 'en';
        var t = stringsFor(lang);
        var id = panelId(host);

        var signedIn = isSignedIn();
        host.classList.add('cosy-ecosystem-strip');
        hydrateGlobalChrome();
        if (hasTopbarTrigger()) host.classList.add('has-topbar-trigger');
        host.setAttribute('role', 'navigation');
        host.setAttribute('aria-label', t.label);

        // On a later refresh, update the panel body in place so the dock, focus and any host
        // control already moved into it keep their listeners.
        var existingPanel = host.querySelector && host.querySelector('.cosy-eco-panel');
        if (existingPanel) {
            var body = existingPanel.querySelector && existingPanel.querySelector('.cosy-eco-panel-body');
            if (body) body.innerHTML = groupsHTML(selfKey, t, signedIn);
            var intro = existingPanel.querySelector && existingPanel.querySelector('.cosy-eco-panel-intro');
            if (intro) intro.innerHTML = introHTML(selfKey, t);
            var memberCta = existingPanel.querySelector && existingPanel.querySelector('.cosy-eco-member-cta');
            if (memberCta) memberCta.innerHTML = memberCtaInnerHTML(t, signedIn);
            var brand = existingPanel.querySelector && existingPanel.querySelector('.cosy-strip-brand');
            if (brand) brand.textContent = t.brand;
            var title = existingPanel.querySelector && existingPanel.querySelector('.cosy-eco-panel-title');
            if (title) title.textContent = t.panelTitle;
            return;
        }

        var extra = host.querySelector ? host.querySelector(EXTRA_SELECTOR) : null;
        host.innerHTML = dockHTML(id, t) + panelHTML(selfKey, id, t, signedIn);

        // Move the live node (not a copy) into the trailing slot so it keeps its listeners.
        var slot = host.querySelector && host.querySelector('.cosy-strip-extra');
        if (extra && slot && slot.appendChild) slot.appendChild(extra);

        bind(host);
    }

    function bind(host) {
        if (!host.addEventListener || host.__cosyEcoBound) return;
        host.__cosyEcoBound = true;

        var trigger = host.querySelector('.cosy-eco-trigger');
        var panel = host.querySelector('.cosy-eco-panel');
        var closeBtn = host.querySelector('.cosy-eco-close');
        var backdrop = host.querySelector('.cosy-eco-backdrop');
        if (!trigger || !panel) return;

        var hoverTimer = null;
        var closeTimer = null;
        var openedBy = null;

        function mobile() {
            try {
                return !!(window.matchMedia && window.matchMedia('(max-width: 767px)').matches);
            } catch (e) {
                return false;
            }
        }

        function isOpen() {
            return !panel.hasAttribute('hidden') && panel.classList.contains('open');
        }

        function setExpanded(value) {
            var state = value ? 'true' : 'false';
            if (trigger && trigger.setAttribute) trigger.setAttribute('aria-expanded', state);
            var external = document.querySelectorAll ? document.querySelectorAll('[data-ecosystem-trigger]') : [];
            Array.prototype.forEach.call(external || [], function (el) {
                if (el && el.setAttribute) el.setAttribute('aria-expanded', state);
            });
        }

        function showBackdrop() {
            if (backdrop && mobile()) backdrop.removeAttribute('hidden');
        }

        function hideBackdrop() {
            if (backdrop) backdrop.setAttribute('hidden', '');
        }

        function open(by, sourceEl) {
            if (isOpen()) return;
            clearTimeout(closeTimer);
            if (sourceEl && sourceEl.getBoundingClientRect) {
                try {
                    var rect = sourceEl.getBoundingClientRect();
                    document.documentElement.style.setProperty('--cosy-topbar-offset', Math.round(rect.bottom + 10) + 'px');
                } catch (e) {}
            }
            panel.removeAttribute('hidden');
            if (window.requestAnimationFrame) {
                window.requestAnimationFrame(function () { panel.classList.add('open'); });
            } else {
                panel.classList.add('open');
            }
            setExpanded(true);
            openedBy = by;
            showBackdrop();
            if (by !== 'hover') {
                var first = panel.querySelector('.cosy-eco-card, .cosy-eco-close');
                if (first && first.focus) {
                    try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
                }
            }
        }

        function close(returnFocus) {
            if (!isOpen()) return;
            clearTimeout(hoverTimer);
            panel.classList.remove('open');
            panel.setAttribute('hidden', '');
            setExpanded(false);
            hideBackdrop();
            var hadFocus = panel.contains && panel.contains(document.activeElement);
            openedBy = null;
            if (returnFocus && hadFocus && trigger.focus) trigger.focus();
        }

        function toggle() {
            if (isOpen()) close(true);
            else open('click');
        }

        trigger.addEventListener('click', function (e) {
            e.preventDefault();
            toggle();
        });

        trigger.addEventListener('mouseenter', function () {
            if (mobile()) return;
            clearTimeout(closeTimer);
            hoverTimer = setTimeout(function () { open('hover'); }, 140);
        });

        host.addEventListener('mouseenter', function () {
            clearTimeout(closeTimer);
        });

        host.addEventListener('mouseleave', function () {
            if (mobile()) return;
            clearTimeout(hoverTimer);
            closeTimer = setTimeout(function () { close(false); }, 240);
        });

        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                open('keyboard');
            }
        });

        // A host top bar can make its own brand or a dedicated button the trigger. On desktop
        // the panel opens on hover; buttons also toggle on click so keyboard and pointer users
        // get the same control. A brand link keeps its normal navigation on touch.
        var externalTriggers = document.querySelectorAll ? document.querySelectorAll('[data-ecosystem-trigger]') : [];
        Array.prototype.forEach.call(externalTriggers || [], function (ext) {
            if (!ext || ext.__cosyEcoTriggerBound) return;
            ext.__cosyEcoTriggerBound = true;
            var isButton = String(ext.tagName || '').toLowerCase() === 'button';
            if (ext.setAttribute) {
                ext.setAttribute('aria-haspopup', 'dialog');
                ext.setAttribute('aria-expanded', 'false');
                if (panel.id) ext.setAttribute('aria-controls', panel.id);
            }
            var extHoverTimer = null;
            ext.addEventListener('mouseenter', function () {
                if (mobile()) return;
                clearTimeout(closeTimer);
                clearTimeout(extHoverTimer);
                extHoverTimer = setTimeout(function () { open('hover', ext); }, 140);
            });
            ext.addEventListener('mouseleave', function () {
                if (mobile()) return;
                clearTimeout(extHoverTimer);
                closeTimer = setTimeout(function () { close(false); }, 420);
            });
            // A button toggles; a brand link keeps its normal home navigation on touch.
            ext.addEventListener('click', function (e) {
                if (isButton) {
                    e.preventDefault();
                    if (isOpen()) close(true);
                    else open('click', ext);
                    return;
                }
                if (mobile() && isOpen()) close(true);
            });
            ext.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (isOpen()) close(true);
                    else open('keyboard', ext);
                }
            });
        });

        panel.addEventListener('mouseenter', function () {
            clearTimeout(closeTimer);
        });
        panel.addEventListener('mouseleave', function () {
            if (mobile()) return;
            closeTimer = setTimeout(function () { close(false); }, 420);
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                close(true);
            });
        }

        if (backdrop) {
            backdrop.addEventListener('click', function () { close(true); });
        }

        panel.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab' || openedBy === 'hover') return;
            var focusables = Array.prototype.slice.call(
                panel.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')
            ).filter(function (el) { return el.offsetParent !== null; });
            if (!focusables.length) return;
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isOpen()) {
                e.preventDefault();
                close(true);
            }
        });

        document.addEventListener('click', function (e) {
            if (!isOpen()) return;
            if (host.contains && host.contains(e.target)) return;
            if (e.target && e.target.closest && e.target.closest('[data-ecosystem-trigger]')) return;
            close(false);
        });

        try {
            if (window.matchMedia) {
                var mq = window.matchMedia('(max-width: 767px)');
                if (mq.addEventListener) {
                    mq.addEventListener('change', function () {
                        if (isOpen()) {
                            if (mobile()) showBackdrop();
                            else hideBackdrop();
                        }
                    });
                }
            }
        } catch (e) {}
    }

    // ── Shared theme engine (opt-in via data-theme-toggle on the mount) ──────────────
    // Same storage contract as the per-site cosy-theme.js: primary key "cosy.theme", with the
    // older "cosy_theme" / "ce-theme" keys read and written so every COSYlanguages page agrees.
    var THEME_KEY = 'cosy.theme';
    var THEME_LEGACY = ['cosy_theme', 'ce-theme'];

    // Any control a page already ships. If one is present the dock never adds a second toggle.
    var THEME_CONTROL_SELECTOR = '[data-cosy-theme-toggle], #cosy-theme-toggle, #bn-theme, ' +
        '.theme-toggle-btn, .cosy-theme-btn, .cosy-theme-toggle-btn, .cg-theme-btn, .ev-theme-btn, .dh-theme-btn';

    function readTheme(key) {
        try {
            var v = window.localStorage.getItem(key);
            return v === 'dark' || v === 'light' ? v : null;
        } catch (e) {
            return null;
        }
    }

    function storedTheme() {
        var v = readTheme(THEME_KEY);
        for (var i = 0; !v && i < THEME_LEGACY.length; i++) v = readTheme(THEME_LEGACY[i]);
        return v;
    }

    function systemTheme() {
        try {
            return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        } catch (e) {
            return 'light';
        }
    }

    function currentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    // Some hosts (and the unit-test fakes) expose getAttribute but not hasAttribute.
    function hasAttr(el, name) {
        if (!el) return false;
        if (typeof el.hasAttribute === 'function') return el.hasAttribute(name);
        return el.getAttribute(name) != null;
    }

    function applyTheme(theme) {
        theme = 'light';
        var root = document.documentElement;
        root.setAttribute('data-theme', theme);
        root.style.colorScheme = theme;
        root.classList.toggle('theme-dark', theme === 'dark');
        if (document.body) document.body.classList.toggle('theme-dark', theme === 'dark');
        paintThemeToggles(theme);
    }

    function setTheme(theme) {
        if (theme !== 'dark' && theme !== 'light') return;
        [THEME_KEY].concat(THEME_LEGACY).forEach(function (k) {
            try { window.localStorage.setItem(k, theme); } catch (e) {}
        });
        applyTheme(theme);
    }

    function paintThemeToggles(theme) {
        var dark = theme === 'dark';
        var label = dark ? 'Switch to light theme' : 'Switch to dark theme';
        Array.prototype.forEach.call(document.querySelectorAll(THEME_CONTROL_SELECTOR), function (n) {
            n.setAttribute('aria-pressed', dark ? 'true' : 'false');
            n.setAttribute('aria-label', label);
            n.setAttribute('title', label);
            if (!n.hasAttribute('data-keep-label')) n.textContent = dark ? '☀' : '☾';
        });
    }

    // A page has "opted in" when any mounted strip carries data-theme-toggle.
    function themeOptedIn() {
        return !!document.querySelector('[data-ecosystem-strip][data-theme-toggle]');
    }

    function makeThemeToggle() {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'cosy-theme-toggle';
        btn.className = 'cosy-theme-toggle-btn';
        btn.setAttribute('data-cosy-theme-toggle', '');
        btn.textContent = currentTheme() === 'dark' ? '☀' : '☾';
        return btn;
    }

    function ensureThemeToggle(host) {
        if (!hasAttr(host, 'data-theme-toggle')) return;
        // A page that already ships its own control keeps it; we only drive it.
        var hasOwn = document.querySelector(THEME_CONTROL_SELECTOR);
        if (hasOwn) { paintThemeToggles(currentTheme()); return; }
        var slot = host.querySelector('.cosy-strip-extra');
        if (slot && slot.querySelector && !slot.querySelector('#cosy-theme-toggle')) slot.appendChild(makeThemeToggle());
    }

    function watchTheme() {
        document.addEventListener('click', function (e) {
            var t = e.target && e.target.closest ? e.target.closest('#cosy-theme-toggle') : null;
            if (!t) return;
            e.preventDefault();
            setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
        });
        window.addEventListener('storage', function (e) {
            if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) applyTheme(e.newValue);
        });
        try {
            if (window.matchMedia) {
                var mq = window.matchMedia('(prefers-color-scheme: dark)');
                if (mq.addEventListener) mq.addEventListener('change', function (e) {
                    if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light');
                });
            }
        } catch (e) {}
    }

    function initTheme() {
        if (!themeOptedIn()) return;
        // Apply before first paint (deferred scripts run before the page is painted).
        applyTheme(storedTheme() || systemTheme());
        watchTheme();
    }

    function initAll() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-ecosystem-strip]'), function (el) {
            if (!el.__ecosystemStripRendered) {
                render(el);
                ensureThemeToggle(el);
                el.__ecosystemStripRendered = true;
            }
        });
    }

    // Re-render every mounted dock when the session changes in this tab or another one.
    function refreshAll() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-ecosystem-strip]'), function (el) {
            render(el);
            ensureThemeToggle(el);
        });
    }

    function watchAuth() {
        window.addEventListener('storage', function (event) {
            if (event.key === AUTH_STORAGE_KEY) refreshAll();
        });
        // Supabase fires this within the same tab after sign-in/sign-out.
        document.addEventListener('cosy:auth', refreshAll);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { initTheme(); initAll(); watchAuth(); });
    } else {
        initTheme();
        initAll();
        watchAuth();
    }

    window.COSY_EcosystemStrip = {
        render: render,
        refresh: refreshAll,
        isSignedIn: isSignedIn,
        setTheme: setTheme,
        getTheme: currentTheme,
        toggleTheme: function () { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); },
        PUBLIC_DESTINATIONS: PUBLIC_DESTINATIONS,
        MEMBER_DESTINATIONS: MEMBER_DESTINATIONS
    };
})();
