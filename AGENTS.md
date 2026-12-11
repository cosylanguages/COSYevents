# AGENTS.md

Repository-specific notes for anyone (human or agent) working in COSYevents.

## Isolation rule

A page may load assets only from its own top-level folder or from `shared/`.
Nothing else. `shared/` is the single cross-cutting folder — there is no
`styles/`, `assets/` or `images/` at the repository root any more.

`node scripts/check_isolation.js` enforces this. It parses every HTML page for
asset references (`link`, `script`, `img`, `source`, `video`, `audio`,
`iframe`, `object`), ignores navigation `<a href>`, and also scans `.js` files
for cross-repo assets fetched at runtime. CI fails on any coupling not already
in `reports/isolation-baseline.json`. After intentionally removing coupling,
regenerate the baseline with `node scripts/check_isolation.js --update` and say
so in the PR.

`manifest.json` stays at the repository root and is allowlisted: its `scope`
and `start_url` resolve relative to the manifest's own location, so moving it
would silently break PWA install.

## Templates are not pages

Files in `templates/` are rendered into pages at a different depth, so their
relative paths must match the **output** depth, not the template's own
location. `sessions/<club>/` is two levels deep, hence `../../shared/...`.

If you move shared assets, update the templates and then **regenerate**, because
generators overwrite their output:

```bash
node scripts/build_basic_speaking_club.js          # then
node scripts/build_basic_speaking_club.js --check  # must be up to date
```

`npm test` runs that check, which is how a template depth mismatch surfaces.

`scripts/build_basic_speaking_club.js` holds the six-round structure for all
four speaking-club levels. Every round branches on `cfg.key`, so A1 gets
short concrete tasks while C1–C2 gets evaluative ones. Change a prompt template
there, then regenerate all levels.

A1 titles and hub card descriptions must stay concrete ("Phones and Help"),
not abstract ("Tech Dependence & Digital Habits"). The same session may carry an
abstract A2+ title; do not copy it down. The hub is hand-maintained, so update
`basic-speaking-club.html` and rerun `scripts/build_speaking_club_theme_bank.py`
when a title changes.

## Page head

Every page must open with `<!DOCTYPE html>`. Nothing but comments may precede
it: a `<script>` or `<link>` above the doctype — usually a theme-flash guard
pasted at the top of the file — puts the browser in quirks mode, which changes
box sizing, table metrics and line height for the whole document.

Generators that emit a whole document must put the doctype first and the theme
script plus stylesheets inside `<head>`. `node scripts/check_doctype.js` (part of
`npm test`) fails on any page that does not. It skips `templates/`, whose files
are fragments spliced into pages and therefore have no doctype of their own.

### Icons and Open Graph

`shared/images/logo.png` is the 1500×1500 brand master and must never be used
as an icon or a small brand mark: it is 334 KB for a 30 px slot. Use
`shared/assets/favicon-32.png` for `rel="icon"` and `shared/images/logo-96.png`
for the nav and footer mark. Templates and generators carry the same paths, so
regenerating a deck keeps them.

Session posters in `shared/images/wonder/` render at about 300 px inside the
polaroid frame, so they are capped at 768 px and re-encoded at quality 82; a
fresh poster straight out of the image generator is 100–150 KB and three times
the pixels anything on the page can use.

Indexable pages carry Open Graph and Twitter Card tags after their description:
title, description and URL are the page's own, `og:image` is
`shared/assets/og-image.png`, and `og:locale` follows `<html lang>`. Sessions
are shared mostly through WhatsApp and Telegram, so a page without them renders
as a bare URL.

### Untranslated sessions

`ru/sessions/i-couldnt-help-but-wonder/` still carries the English rounds and
grammar drill under a Russian hero and intro, on 20 pages. Translating those
decks is content work, not a mechanical rewrite: do not machine-translate them.

## Tooling with hardcoded paths

Several scripts list asset paths literally. If you move a shared file, grep for
it in `scripts/` before assuming the move is complete:

- `scripts/check_orphan_classes.js` — CSS files scanned for orphan classes
- `scripts/test_studio.js` — asserts `studio.html` links its stylesheet
- `scripts/categorize_broken.js`, `scripts/inspect_editable.js` — do-not-touch lists

## Brand

### Brand name

The product is **COSYlanguages**. Nothing is called plain "COSY": the bare word
is only the shared prefix of the sibling products (COSYevents, COSYgames,
COSYpractice, COSYplatform, COSYdata, COSYtools, COSYmanuals, COSYstudio) and it
survives in code identifiers — `window.COSY`, `cosy-*` class names, the
`cosy.theme` storage key. The family is referred to as the **COSYlanguages
ecosystem**, never "the COSY ecosystem".

`npm run check-brand-name` (part of `npm test`) fails on a bare "COSY" in
user-visible copy: page text, `alt`/`title`/`aria-label`/`placeholder`/`content`
attributes, JSON data and Markdown prose. Comments are ignored, and
`shared/js/cms-editor.js` is skipped because it must stay byte-identical to
COSYstudio's copy. Legacy naming is worth grepping for when a page looks off:
`COSY Facilitator`, `COSY Passport`, `COSY Editorial Team` all shipped once.

Titles take two shapes. A session deck is `Session 7: Switching Off After Work —
Basic Speaking Club (A1)`, because the club and level are what a search
result needs. Every other indexable page ends with ` : COSYlanguages`, the
convention 617 pages follow. Redirect stubs, `templates/`, the homepage and the
localized roots are exempt: a stub says what moved, and the product-first titles
read better than a suffix.

- `#0abbb5` — primary, from the COSYlanguages logo. Already canonical as
  `--cosy-signal`.
- `#0ca2b0` — secondary. Already canonical as `--cosy-signal-secondary`.
- Terracotta `#B84318` — the COSYevents product accent, canonical as
  `--cosy-events-accent`.

The teal ramp (`--cosy-signal-50` … `-900`) and the semantic aliases
(`--product-signal-*`) live in `shared/css/product-tokens.css`. Numeric steps are
decoration only: the ramp does not adapt to dark mode. Anything textual or a
surface must use the aliases, which resolve through canonical semantic tokens and
therefore follow the dark overrides.

`#0abbb5` is 2.39:1 on white and 2.24:1 on cream. Never set text on it, and never
put white text on it. Text starts at step 700.

`npm run check-contrast` parses the real CSS and asserts these pairs. Update it
when you add a colour, and keep the ratio table in `product-tokens.css` honest.
Visual reference: `docs/design/colors.html` (noindex, so not in the sitemap).

`shared/css/tokens.css` is an entry point that imports the vendored canonical
COSYlanguages tokens, then `shared/css/product-tokens.css`. Put COSYevents-only
tokens in the product layer; never edit `shared/vendor/` by hand (it is
sha256-pinned — `npm run check-vendor`).

## Fonts

`shared/css/tokens.css` imports the vendored `fonts.css`, so every page that
links tokens gets Fraunces (headings), Literata (Cyrillic/Greek headings) and
Commissioner (body). Do not add a second `fonts.css` link to a page.

Before this import existed, only the 5 homepage variants loaded fonts and the
other 706 pages silently fell back to Georgia and system-ui, because the
canonical stacks name fonts that were never actually fetched.

The same trap caught the inline styles: 397 pages declared
`font-family: 'Playfair Display', serif` in their own `<style>` blocks, a
family that stopped being fetched with the Google Fonts dependency. Every one
of them rendered Georgia, next to a hero set in Fraunces on the same page. The
declarations now name `'Fraunces', 'Literata', Georgia, serif` and
`'Commissioner', system-ui, …`. Never name a family that `fonts.css` does not
ship; if a page needs the display face, ask for that stack, not for a font that
used to exist.

Chrome fetches every subset of a family it uses, so a first visit costs about
360 KB of woff2 regardless of `unicode-range`. They are cached afterwards and
`font-display: swap` keeps text visible, so this is accepted rather than
worked around.

### Brand colour guard

`npm run check-brand-colours` fails if a legacy sage hex reappears in CSS, JS or
markup. The sage family is remapped to teal in `shared/css/product-tokens.css`,
and that remap only reaches code that asks for a token; a hard-coded `#416b49`
ignores it, which is exactly how half the site stayed green during the rebrand.

`shared/vendor/` is excluded because it is a sha-pinned copy that still defines
sage. Override it in the product layer, never in place. `shared/js/cms-editor.js`
is excluded too: it must stay byte-identical to COSYstudio's copy
(`cms-editor.lock.json`), so its colour changes upstream first.

Dark neutrals are overridden in the same file. The canonical dark palette is
green-tinted (`#181C18`, `#222B22`, `#E8F0E9`), so dark mode read as a green
site with teal accents; the overrides keep each vendor step's lightness and only
move the hue onto the signal teal. `--cosy-primary-fill` exists because
`--cosy-primary` is an ink in dark mode and cannot carry white text.

`npm run check-live` crawls the deployed site and fails on any page that does not
answer 200, which `check_links.js` cannot see because it reads the files on disk.
It needs network access and paces requests, since GitHub Pages answers 503 under
a fast crawl, so it is not in CI.

Landmarks: a page has one `<header>` banner. Page-level heroes that co-exist with
a site header are `<section aria-labelledby>` pointing at the hero `h1`, and the
injected session bar is a `<nav aria-label>` rather than a second `<header>`.
`studio.html` carries its `h1` as the brand wordmark, styled by `.studio-brand-title`
so the type does not move.

Heading order is a hard gate now: the migration finished, so
`reports/heading-order-baseline.json` is `{}` and `check_heading_order.js` fails on
any skip on any page. Re-levelling still means touching CSS that selects a heading
by tag (`.meta-item h4`, `.footer-links-col h5`), and `data-cms-id` must be carried
over so saved studio edits keep applying. When a page needs a heading that the
visual design does not want, use `.sr-only` or a non-heading element rather than
reintroducing a skip.

`npm run audit:contrast` renders real pages in both themes and measures text
against the element's own background. It needs a browser (set `CHROMIUM_PATH`
for a system Chromium) and a served copy of the site (`AUDIT_BASE`). CI runs it
in `.github/workflows/contrast-audit.yml` on any page or stylesheet change;
locally a full sweep is a couple of minutes with `--workers=8`. It is what
found the dark-mode fill/ink mismatches that token checks cannot see. It runs four pages in
parallel by default (`--workers=N` or `AUDIT_WORKERS`); a serial pass over the
whole tree used to take about a quarter of an hour, and eight workers cut that
to roughly two minutes on a laptop.

It waits for `document.getAnimations()` to drain before sampling. The switch
into dark mode starts the site's own 300 ms colour transitions, and a fixed
250 ms wait sometimes landed inside one: an unchanged A2 chip on
`debatable-relatable.html` measured 3.27:1, 4.3:1 and clean across three runs
of the same command. A gate that fails on timing is worse than no gate.

The audit walks every page in the tree, not just the root ones. It used to read
only root-level files, which is how `it/index.html` and `el/index.html` kept a
hard-coded `background: white` table under dark-mode ink: their rows measured
1.15:1. A fixed light surface in a page whose ink flips is a dark-mode bug by
construction, so ask for `var(--cosy-color-surface)` (or `-raised`) instead of
`white`, `#fff` or a sage tint.

The audit walks up to the first painted ancestor and composites translucent
layers, so it reads the colour that is actually behind the glyph, not the one the
rule declares. Two exemptions keep the report honest: inactive controls
(`[disabled]`, `[aria-disabled="true"]`) fade their label by design and are exempt
from WCAG 1.4.3, and punctuation-only crumbs (`/`, `·`) are separators rather
than content. When a finding appears, the printed `in=` value names the painted
ancestor to scope the fix to, which is how the dark club rows and the celebration
cards were fixed without touching the same hex on white cards.

`npm run report:css-drift` is the companion worklist. It renders nothing: it
compares each page's `<style>` blocks with the stylesheets that page actually
links, following `@import`, and skips `@keyframes` steps, which are not
selectors. `duplicate` means byte-identical to a shared rule and is always safe to
delete; `drift` means the same selector is declared inline with a different body,
so the inline block wins and shared fixes never reach it. Drift is legitimate
when the page really is a different component (the speaking-club deck's
`.vocab-item` card grid versus the session page's list row), so the report is a
review queue, not a gate. Twelve duplicates on `speaking-clubs.html` were what hid
the dark `.club-card-*` variants; deleting duplicates is the cheap half.

Inline inks are the recurring dark-mode trap. A page can carry
`style="color: #3F2B96"` on a card that turns dark, and no token remap reaches it.
Those are fixed per container in `shared/css/dark-fixes.css` (`.history-session`,
`.quotes-card`, `.parlor-ledger`, `.explore-card-footer`, …) rather than by hex,
because the same hex is correct on a white card elsewhere. The card variant rule
for `.club-card-*` gradients lives in `shared/css/sessions.css`; a page must not
re-declare the base `.club-card` inline or the gradient variants stop applying and
the white title lands on a white card.

Fills that carry white text start at step 800: `--cosy-event-accent` (#087A80) is
4.16:1 with white and was used for `.ce-slide-tab.active` and studio's save
button before this was checked.

Semantic greens are allowed and must stay: `#0f6b35`/`#25d366` for WhatsApp,
greens for success and correct-answer states.

### Image dimensions

Every local `<img>` carries `width` and `height` equal to the file's intrinsic
size, stamped by `node scripts/stamp_img_dimensions.js`; `--check` runs in
`npm test`. Without them the browser reserves no space and the page jumps when
the photo lands: on a Wonder session page the logo shifted everything below it
by 230px, which is exactly the box the attributes now reserve. CSS still decides
the rendered size, so the layout is unchanged once the file arrives.

The stamper skips SVG, remote URLs, `srcset` images (the chosen candidate has
its own size) and any `width`/`height` already declared, because those are a
design decision and are allowed to disagree with the file.

### YouTube embeds

All 119 embeds use `www.youtube.com/embed/...` with `loading="lazy"` and a
`sandbox` attribute, so an off-screen player is not requested until it nears the
viewport. Keep both attributes.

Do not switch them to `www.youtube-nocookie.com`. That looks like a free privacy
win, but a side-by-side test showed nocookie rendering "Video unavailable" for a
video that plays normally from `www.youtube.com/embed`. The change was reverted
after it would have broken every embed.

### Background music weight

The nine loopable club tracks in `shared/audio/music/` were 166 kb/s stereo with a
360x360 cover image in the ID3 tag: 46 MB in total, fetched by autoplay on every
club page. They are now mono, 44.1 kHz, 96 kb/s, no cover art, 24 MB in total,
with identical durations. The music plays quietly under speech, which is why the
drop is inaudible there; do not swap in a louder master without re-checking.

`scripts/optimize_music.sh [bitrate]` does the re-encode (needs ffmpeg, or
`pip install imageio-ffmpeg`). It is not part of `npm test`: CI has no ffmpeg,
and its output is committed binary data, so a bitrate change is a reviewed
commit, not a build step.

### No third-party font CDNs

643 pages used to load Playfair Display, DM Sans and Nunito from
fonts.googleapis.com. That was an external runtime dependency: it leaked
visitor IPs, broke rendering when the CDN was blocked, and meant the site
depended on a service it does not control.

Those pages now use the self-hosted families: Playfair Display maps to
Fraunces, and DM Sans and Nunito map to Commissioner. `npm run
check-external-assets` fails if a font CDN link, `@import`, or external
`<script src>` returns.

Third-party scripts are vendored too: `@supabase/supabase-js` lives in
`shared/vendor/supabase.js` with its version and SHA-256 in
`supabase.VERSION.txt`. After changing the dependency, run
`node scripts/vendor_supabase.js`. Never point a page at jsDelivr or unpkg, and
never use a floating range such as `@2` - `live-classroom.html` did, which
meant an arbitrary future release executed on the page. Keep the vendored SDK
at 2.110 or newer: older 2.x releases raise a Firefox-only Navigator LockManager
error during auth initialization, even when the page is anonymous.

The SDK is about 223 KB, so `shared/js/cms-boot.js` does not load it for readers. It
asks `cms_page_overrides` whether this path carries stored edits and only then
loads the SDK; a signed-in founder gets it immediately. Do not "simplify" that
into a session check alone: `Cms.init` applies stored overrides for every
visitor, so gating on a session would hide edited copy from readers.

`npm run check-external-assets` also scans `.js`, because a loader can pull a CDN
script by assigning `script.src` where no markup scan will see it.
`shared/js/cms-boot.js` and `auth-sso.js` both fetched Supabase from jsDelivr
that way for months after the vendoring, on every page that loads the founder
CMS or the cross-site SSO. If you add a loader, point it at
`shared/vendor/supabase.js`.

Italic cuts live in `shared/fonts/` and are declared in
`shared/css/product-fonts.css`, because the vendored `fonts.css` ships upright
faces only while 398 pages set italic. Commissioner has no true italic, so body
italics are synthesised; Fraunces and Literata italics are real.

Removing the CDN also invalidated the privacy pages, which disclosed the Google
Fonts request. `privacy.html` and `fr/privacy.html` now state that fonts are
self-hosted. Any future change to hosting or assets must be checked against
those pages.

## Product families and variants

COSYevents is a portfolio of **five event products** that share one goal —
live, communicative language practice — but use different approaches:

| Product family | Approach | Current route |
|---|---|---|
| **Speaking Clubs** | Structured conversation in six rounds: vocabulary, discussion, this-or-that, roleplay, future plans, reflection. | `speaking-clubs.html` (hub); `speaking-clubs/index.html` (schedule) |
| **Cinema Nights** | Film-based immersion: watch, analyse scenes, learn film vocabulary, discuss. | `cinema-club.html` (brand: Cinema Club) |
| **Karaoke Nights** | Song-based practice: sing, pronunciation, lyric analysis. | `karaoke-club.html` (brand: Karaoke Club) |
| **Game Evenings** | Game-led speaking under light pressure. | `game-evenings.html` |
| **Special Nights** | One-off workshops, celebrations and themed events. | Special Nights — `special-events/index.html` |

**Long Reads is a strand inside Speaking Clubs, not a sixth product.** The
Speaking Clubs hub already carries it as a reading strand; the homepage and
`Clubs` menu must not present it as a sibling product.

**Language and level are product variants, not mere tags.** The model
classifies every session and programme by:
- `product_family` — one of the five families above;
- `series` — for Speaking Clubs, the level/theme/reading strand; for the other
  families, the club brand;
- `language_code` — `en`, `fr`, `it`, `ru`, `el`, `es`;
- `level_code` — a stable CEFR code such as `A1`, `B1-B2`, `C1-C2`, `A2-C1`.

The 705 catalogued sessions are mapped today. `data/events/*.json` programme
files still need `language_code`/`level_code` before the programme layer can be
filtered the same way.

The taxonomy source of truth is `data/product-families.json`; the derived
session mapping is `data/session-taxonomy.json`, generated by:

```bash
node scripts/build_product_taxonomy.js
node scripts/build_product_taxonomy.js --check   # part of npm test
```

The full language/level matrix and the migration sequence live in
`docs/product-architecture.md`. The availability line on each homepage family
card is a hand-maintained summary; update it when `data/product-families.json`
changes.

Do not flatten the five families into a generic "clubs" list, and do not treat
a speaking-club theme or level as a sibling product. The `club` field stays a
display label; product decisions use `product_family` and `series`.

Existing `.html` routes remain until a deliberate move with a `noindex` redirect
stub and a sitemap refresh. The product label can differ from the page brand:
"Cinema Nights" is the family; "Cinema Club" remains the brand on the cinema
hub until the route is migrated. The same applies to "Karaoke Nights"/"Karaoke
Club".

## Speaking clubs

Only the A1 Basic Speaking Club runs without a teacher. Every other event —
A2, B1–B2 and C1–C2 decks, cinema, karaoke, games, long reads and special
events — is teacher-led. `scripts/build_basic_speaking_club.js` carries this as
`cfg.teacherLed`, which switches the run-sheet panel ("Run this session without
a teacher" vs "Session plan for the teacher"), the card label (Host vs Teacher),
and the `Format` line. `scripts/test_teacher_model.js` fails if a non-basic page
claims self-run delivery, so do not copy self-run copy into another club.

Every speaking-club session has six rounds: vocabulary, discussion, this-or-that,
roleplay, future plans, reflection. The hub says "6 rounds"; do not reintroduce
"2 discussion rounds".

`can_do` is the learner-facing task, and the self-check task line must mirror it,
not just its first clause. `grammar_example` is the model shown in Round 2 and
Round 6; keep it natural and tied to the session's words. Vocabulary cards render
`words[i][4]`, so Round 1 can ask learners to use the definition.

Quoted models and examples do not take an extra terminal period; the generator
strips it before wrapping the quote.

## Filtering cards on hub pages

`.history-session` is declared `display: flex !important` in `shared/css/sessions.css`,
so `element.style.display = 'none'` from a filter never hides a card. Toggle
`.is-filtered-out` instead: the matching `display: none !important` rule sits next to
`.history-session`. `.pinned-challenges-section` accepts the same class, which stops an
emptied pinned block from showing its dashed frame with no cards in it.

## Price calculator and section rail

`shared/js/event-calculator.js` drives the price calculator on the homepage and
the speaking-clubs hub. The markup is an empty `[data-event-calculator]`
container, so do not copy the old inline `.calc-*` markup back into a page: the
component owns the controls, the live quote and the WhatsApp handoff. The
calculator adapts COSYlanguages' pass configurator to events (single, week and
month passes), not to language lessons.

`shared/js/section-rail.js` adds the right-hand dot rail on long pages. It reads
every visible `[data-rail-section]`, `section[id]` or `div[id].sec-block` inside
`<main>`, skips empty and off-screen ones, and shows the rail only above
1240px. Pages that need a section in the rail without a semantic `<section>` can
add `data-rail-section` and an optional `data-rail-label`. The rail is hidden
when there are fewer than three usable sections, and it is not shown on the
short session decks.

The first-click music unlock in `shared/js/club-music.js` ignores clicks on
links, buttons, form controls, summaries and the rail. Without that guard the
first calculator or rail click moved the reader into the persistent player
instead of operating the control.

## Calendar feed

`shared/calendar-data/events.json` is the source of truth for the public
calendar. `python3 scripts/build_calendar_feed.py` writes six feeds —
`events.ics` plus `events-{en,fr,it,ru,el}.ics` — and the `ItemList` of `Event`
objects in the `<!-- cosy-calendar-schema:start -->` block of `index.html`. Run
it after editing events; `--check` runs in `npm test`.

A language feed is written even when that language has no events yet, so a
learner subscribes once and later sessions appear on their own. The Subscribe
control on `index.html` is a `<details>` menu over those six files; add a
language to `LANGUAGES` and to that menu together.

`events.json` holds upcoming sessions only. A finished event left in it keeps
being published as `EventScheduled` with its seat count intact, which is what
the schema block did for fifteen events from May 2025 to October 2026. Move
finished events to `past-events.json` with `python3 scripts/prune_past_events.py`
before regenerating; the archive keeps them for the record and nothing else
reads it.

Times in the data are Paris wall-clock, and `timezone` must match the date
(`CEST` from late March to late October, `CET` otherwise) because the hero card
and the event cards print that field verbatim. The feed does not trust it: it
converts from `Europe/Paris` and writes UTC. `DTSTAMP` is the latest event
start, not the build time, so an unchanged data file produces an unchanged feed.

`available_seats` and `max_capacity` are in the data but nothing renders them.
Showing "6 of 10 seats free" means keeping that number true after every session,
which is exactly how the old hand-written banner went stale; render them only
alongside a live source.

## Past events archive

`past-events/index.html` renders its cards from
`shared/calendar-data/past-events.json` between the `cosy-archive` markers:
`node scripts/build_past_events.js`, with `--check` in `npm test`. The page had
three hand-written cards against eighteen archived sessions, so the search box
searched almost nothing.

Cards take their `data-cms-id` from the event id (`h3-evt-2025-001`) instead of
the positional keys the stamper assigns, so adding a session never renumbers
the others. Ids must be unique; the build fails rather than emit two cards that
edit as one. Finished calendar events arrive here through
`scripts/prune_past_events.py`.

## Method page

`how-we-teach.html` states the pedagogy the decks already implement: one
language for the session, ten units per session explained in the target
language, six rounds in a fixed order, small teacher-led groups, levels that
describe the task. It is English-only and linked from the homepage chips, the
homepage footer and the thematic clubs hero.

Keep it true to `scripts/build_basic_speaking_club.js`: if a round name, a round
count or a level range changes there, this page is wrong and nothing fails to
tell you.

## Accessibility

`npm run check-a11y` parses every page and checks what markup alone can decide:
`lang`, one `<main>` per page, an accessible name on every link and button, a
label on every form field, duplicate ids and positive `tabindex`. CI runs it, and
the rules in its `GUARDED` list must stay at zero. Contrast is separate
(`check-contrast` plus the rendered audit); focus order and `aria-hidden` need
computed styles and are checked in the browser.

CEFR chips carry an accessible name. A `.club-tag` reading "B1" between a
title and a date is announced as a bare "B1", and the sensitive-topic chip puts
its meaning in an emoji. `node scripts/stamp_chip_labels.js` adds
`aria-label="CEFR level B1"` and `aria-label="Sensitive topics, adults 18 and
over"`; `--check` is part of `npm test`, so a new hub page must be stamped.
It is idempotent and skips any chip that already has a label.

Heading order is guarded by `check_heading_order.js`; see Headings below. Two
browser-only checks need a Chromium binary, so they are not in CI: `npm run
audit:contrast` for page text, and `scripts/check_hero_contrast.js` for the
session hero in both themes. Point `CHROMIUM_PATH` at a system Chromium for
both. The hero check accepts page paths, so a targeted run after a hero change
takes seconds instead of the quarter of an hour a full sweep needs:

```bash
CHROMIUM_PATH=/usr/bin/chromium node scripts/check_hero_contrast.js \
  sessions/cinema-club/the-regime.html
```

It walks up from each `h1` to the nearest ancestor that actually paints a
backdrop, because clubs name their hero differently (`.session-hero`,
`.club-hero`) and several are gradient-filled rather than tinted. A gradient is
measured at every colour stop and the worst one decides, so a light end cannot
hide behind a dark start. A hero painted with a background photo is skipped
rather than guessed at.

## Session access preview

The deck bar is both navigation and the free preview. `initSlideDeck()` marks the
overview and any slide containing `.vocab-grid` / `.vocab-grid-10` as free; every
other slide is locked until `CosyAuth` reports a session. The gate card links to
`login.html?next=...`, and the deck listens for `cosy:auth` so the page unlocks
without a reload. This is a reader-facing gate, not a security boundary: the
markup is still in the page. Use the token-gated template when the content must
actually be private.

Speaking-club decks use `.card-grid > .card` as their slides, so they get the
same Next/Previous navigation and the same vocabulary preview. The deck bar is
capped at 980px so it lines up with `.content-container`; tabs wrap on desktop
and scroll horizontally on phones.

`goToSlide()` must switch `isSlideMode` on. Next/Previous are visible in scroll
mode, and without that switch `updateSlideDisplay()` returned early and the
counter moved while the page did not. `hideDeadLedgerButton()` hides the
localized quote-deck button when no inline script attached a click handler,
because a visible control that cannot change the quote reads as broken.

## Inline CSS

Session pages are hand-authored, so a page-level `<style>` block wins over the
shared stylesheet and a colour written there never sees the dark-mode token
overrides. That is how three decks ended up at 1.1:1 with a near-white card on
a dark page.

`node scripts/report_inline_css_drift.js` lists every collision. Colour drift is
now a budget: `--check` (in `npm test`) fails when a page or selector starts
declaring a colour inline that was not already there, against
`reports/inline-css-colour-baseline.json`. Fold the rule into shared CSS, then
run `--update` and say in the PR that the baseline shrank. Layout-only drift is
reported but not gated.

`shared/css/sessions.css` used to repeat the vendored token table, and because
it loads after `tokens.css` it silently undid the product layer: session pages
had sage hairlines and green-tinted dark surfaces while the hubs were teal. The
neutral block is gone, so those tokens now come from `product-tokens.css` for
every page. When adding a token, define it there and not in `sessions.css`.

## Language switcher

`shared/js/cosyevents-lang.js` builds the switcher on every page. It shows
native names in the menu and two-letter codes in the compact chips, never
flags: a flag is a country rather than a language, and Windows, Linux and some
Android builds render regional-indicator pairs as empty boxes or bare letters,
so the control looked broken for a share of visitors.

Session pages still carry flag emoji in their "Languages" metadata because that
text comes from session data. Converting it means changing the data and the
generators together, so it is a separate job.

The switcher is built by script and its stylesheet is injected by the same
script, so a visitor without JavaScript saw an empty box and no way to change
language. The seventeen pages that carry `[data-ce-lang-switcher]` hold a
`<noscript>` sibling with plain links and their own inline `<style>`: the
stylesheet has to travel with the markup, because `lang.css` only arrives with
the script. Add the block when a new page gains a switcher, and keep the link
prefix right for the page's depth.

`npm run check-lang-fallback` enforces that: it finds every page that mounts the
switcher and fails unless the fallback links all five languages, resolves each
one to a real file, and brings its own styling. Depth is the trap it exists
for — a page that copies a root page's `href="ru/"` two folders down links to a
404 that nothing else catches, because the links are inside `<noscript>` where
the ordinary link checker does not look.

### Static chrome translation

Session pages, hubs and challenge pages tag footer and club-nav text with
`data-translate-key`. `shared/js/cosyevents-session.js` holds the `DICTIONARY`
and `translateStatic()`, which rewrites those elements into the page language.
The keys sat dead for a long time: 151 French, Russian, Italian, Spanish and
Greek pages showed an English footer, privacy link and copyright.

`getPageLang()` whitelists the languages the dictionary knows, so a new language
goes into that list, the dictionary and `scripts/check_i18n_keys.js` together.
A missing key falls back to English, which is why `npm run check-i18n-keys`
(part of `npm test`) requires every language block to define every key.

`shared/js/cosy-theme.js` is shared with COSYlanguages, COSYdata and COSYtools,
so its "Switch to dark theme" label stays English here. Change it in all four
copies or in none.

The floating speaking toolkit ("Phrases") is built by the same script and takes
its label, its three group headings and its nine sentence frames from the
dictionary, so it speaks the page language too. Any new frame goes into all six
dictionaries, or `npm run check-i18n-keys` fails.

Both floating controls (music and toolkit) sit against the viewport bottom, so
`cosyevents-session.js` and `club-music.js` add `ce-has-float-controls` to the
body and `sessions.css` reserves 7rem of footer padding. Without it the controls
covered the ecosystem note, the privacy link and the copyright, and those links
could not be clicked. Below 1100px the music pill also shrinks to the same
44px circle as the phrases control; its text stays in the accessibility tree.

The schedule is scoped to the Speaking Clubs family (`data-scope-family`), not
just the `Speaking Club` format, so its 477 sessions include the four Long
Reads. The top-level nav must not list Long Reads as a sibling family; it stays
a card on the Speaking Clubs hub and a strand in the series filter.

The `Clubs` panel built by `cosyevents-session.js` has two groups: Speaking
Clubs (levels, themes and Long Reads) and Nights & Games. The group captions are
full-width `div.ce-clubs-group` labels, not headings, so they do not create a
second outline. Keep the panel viewport-safe at 320-899px: it is anchored to the
viewport there, not to the moving Clubs button.

Family labels, the Long Reads link and the two group captions come from the
`DICTIONARY` (`group_speaking`, `all_speaking`, `long_reads_strand`,
`cinema_nights`, ...), so the panel follows the page language. Level and theme
club names stay English brand names. Long Reads content is English-only; mark
its links `hreflang="en"` and `data-no-localize` so `cosyevents-lang.js` does not
bounce them to the locale hub. The visible label already says English.

The four localized roots (`fr/index.html`, `it/index.html`, `ru/index.html`,
`el/index.html`) carry five family cards and a `p.explore-strand` line for Long
Reads. Long Reads must not return as a sixth card or chip; it is a strand of
Speaking Clubs and its content stays English. The Special Nights card points at
`special-events/index.html` (and its `fr/`, `it/`, `ru/` and `el/` copies), which
may legitimately have no inventory: these are one-off live events, and the page
says dates are announced in the calendar and on WhatsApp rather than inventing
a programme. `shared/js/upcoming-events.js` takes its empty-state CTA from
`<html lang>` and links to the localized home, so the localized Special Nights
pages never show an English button.

`browse.html` shows 48 cards initially but the count reads "Showing 48 of 705
sessions", and the load-more row includes "Show all 705 sessions". The directory
now loads the next page when the load-more row approaches the viewport and
renders "Show all" in 96-card frames; `.sd-card` also gets
`content-visibility: auto` so off-screen cards do not pay layout and paint cost.
Keep the count, the note and the two controls in sync when `pageSize` changes.
Family hubs close with a `.family-directory-link` into `browse.html?family=...`,
so a reader can jump from a curated hub to the complete family list.

Background music is sticky for the visit through a persistent player shell.
`club-music.js` starts the page audio, then sends the visitor to
`player-shell.html`, which keeps the audio in the top-level document and loads
the real page in a same-origin `<iframe>`. Internal links inside the iframe are
intercepted, `history.pushState` keeps the visible URL honest, and back/forward
moves the iframe without unloading the audio, so in-shell navigation is gapless.
Two audio elements preload and crossfade the next track near the end; the player
bar shows elapsed/total time and a progress bar, and Media Session metadata
handles lock-screen/headphone play, pause and track buttons. `player-shell.js`
exposes `COSYPlayerShell`, and `club-music.js` inside the iframe exposes a small
`COSYClubMusic` proxy so voiceovers still duck the shared track. The shell is
`noindex` and deliberately absent from the sitemap; closing it pauses playback
and returns to the current page directly. A direct page load with
`cosy_wonder_music_playing=true` re-enters the shell, so the player survives a
reload. Footer room is reserved in `home.css`, `hub.css` and `sessions.css`.

The footer says `© <year>` in every language, in 750 places. It is literal text,
not a build variable - a static site would otherwise freeze the year the build
ran - so it is rolled once each January:

```bash
node scripts/refresh_copyright_year.js          # roll to this year
node scripts/refresh_copyright_year.js --check  # report staleness
```

The script also moves the `COSYlanguages (2020–year)` and `COSYevents
(2024–year)` spans in the ecosystem note, and skips `shared/vendor/`, which is
sha256-pinned. It is not part of `npm test`: a December push would otherwise
turn every January build red for a one-line chore.

## Headings

Headings describe structure only. A session deck nests as `h1` (session title)
→ `h2` (section) → `h3` (round). Round headers carry `.round-header` and are
`h3` in decks that already have an `h2` section and `h2` in karaoke pages that
have none.

Decorative titles inside callout and card components (theme box, cinema slate,
science journal, quote author, debate duel, life ledger, philosophers ledger,
wonder columns, sources) are `<p class="box-title">`, not headings. They keep
the title look through CSS, so they stay out of the outline. When a component's
title tag changes, mirror the tag selector with the class selector in every
theme and dark variant, or the title silently loses its styling.

Round headers are exempt from CMS stamping (`SKIP_CLASS` in
`scripts/lib/cms_stamp.js`): they carry the `onclick` collapse handler, and the
editor's sanitizer would strip it on save.

Club hubs list their sessions as cards. The card title is an `h3` under the hub's
`h2`, and a card title that carries its own inline `font-size` must keep it: the
user-agent size for `h3` is larger, so dropping the pin changes the card. Several
dark-mode rules key on the tag (`.history-session h4`, `.pm-col h5`,
`.club-card h3`), so when a title's tag changes, add the new tag to those
selectors in both `sessions.css` and `dark-fixes.css`, then re-check with
computed styles in light and dark.

`scripts/check_heading_order.js` runs in `npm test` and fails on any new skipped
level. The repo has none, so the baseline is empty; after a deliberate fix, shrink `reports/heading-order-baseline.json` with
`--update`.

## Browser audits

These audits walk real rendered pages and are not in CI because they need a
browser. They accept `AUDIT_BASE` (a served copy); the Chromium-based ones also
accept `CHROMIUM_PATH` (a system Chromium), and `scripts/lib/launch_chromium.js`
is shared by them so that variable works everywhere.

- `npm run audit:contrast` measures text against its own background in both
  themes.
- `node scripts/audit_overflow.js [page.html ...]` reports pages that scroll
  sideways at 360, 390 and 768px and names the elements that stick out. It found
  `studio.html` pushing 1033px at tablet width, because its header toolbar only
  wrapped below 700px; the breakpoint is now 900px.
- `npm run test:browser-matrix` runs the same player and localized-directory
  journeys in Chromium, Firefox and WebKit. It checks crossfade, seek,
  next/previous, close, Media Session metadata, localized filters and overflow at
  390/768/1440px. It needs a served copy (`AUDIT_BASE`) and the Playwright
  browsers (`npx playwright install firefox webkit`), so it is not in CI.
  Supabase 2.x builds older than 2.110 also made this
  matrix fail on the Navigator LockManager during auth initialization in Firefox;
  the vendored 2.120 SDK no longer does.

### Pages that need JavaScript

`browse.html`, `today.html`, `login.html`, `account.html` and `live-classroom.html`
draw their point from scripting, so each carries a `<noscript>` that still gets
the reader somewhere. `browse.html` is the one that matters: it is the only page
listing all 705 sessions, and with scripting off it showed a heading and no
links. Its fallback lists every club hub plus special and past events, and that
list is hand-maintained beside the directory. `scripts/test_session_directory.js`
derives the club hubs from the catalogue and fails if one is missing from the
list, so adding a club means adding its line there.

`today.html` lists the seven-week rotation statically, and the three account
pages say what needs the script and link out instead of leaving a form that
cannot submit. Everything else on the site renders from HTML; if a new page
draws its main content from JS, give it a fallback rather than an empty `<main>`.

### Session directory

`shared/js/session-directory.js` renders `browse.html`, the localized
`fr/browse.html`, `it/browse.html`, `ru/browse.html` and `el/browse.html`, and
the scoped hub directories. It loads `data/sessions.json` plus the small
`data/product-families.json`, so the family/strand mapping has one source. A
format scope (`data-format`) pins one event type; a family scope
(`data-scope-family="speaking-clubs"`) is wider. `speaking-clubs/index.html`
uses the family scope so its 477 sessions include the four Long Reads; do not
change it to `data-format="Speaking Club"`, which drops them to 473. Localized
pages set `data-base-path="../"` and get their filter labels, family names,
language names, format badges and load-more copy from `DIRECTORY_LABELS`,
`FAMILY_LABELS`, `LANGUAGE_LABELS` and `FORMAT_LABELS`. The dictionary follows
`<html lang>`, so a new locale page must set that attribute. Results render 48
at a time and the bookmark action is delegated, so a new card action must be
handled on `#sd-cards-grid` rather than bound per card.

## Verification

```bash
npm ci          # node_modules is not committed
npm test        # includes the i18n fallback, image and drift gates
npm run check-sitemap   # CI runs this; npm test does not
npm run check-isolation
npm run check-vendor
npm run check-reachability   # no readable page may be unreachable from the hubs
node scripts/check_links.js
```

`scripts/check_links.js` also reads `data/**/*.json` and `public-events-vocab.json`
for repo-relative paths (860 of them: deck URLs in the event schedules, poster
and audio references) and fails if one no longer exists. Nothing else would
notice: those paths are not links in any HTML, so a renamed deck would leave a
dated schedule entry pointing at a page that returns 404.

`axe-core` found four things the static `check-a11y` cannot see, all now fixed
and worth not regressing. Run it the same way after touching markup:
`npm install --no-save --no-package-lock axe-core`, then inject
`node_modules/axe-core/axe.min.js` into a page in Playwright and call
`axe.run(document)`. A clean page reports zero violations.

- A bare `<span>` is generic, and ARIA 1.2 forbids naming one. The CEFR and
  18+ chips used to carry `aria-label="CEFR level B1"`, which browsers dropped,
  so every chip still read as "B1". `scripts/stamp_chip_labels.js` now writes
  `<span class="sr-only">CEFR level B1</span>` inside the chip instead, which
  also keeps the visible text. Do not put `aria-label` back on `.club-tag`.
- `#cosy-nav` is a `<div>`, not a `<nav>`. The script fills it with its own
  labelled `<nav class="ce-session-nav">`, and a second unnamed navigation
  landmark made both unreadable in a landmark list.
- `.cosy-breadcrumbs` carries `aria-label="Breadcrumb"`, for the same reason.
- The deck bar that `cosyevents-session.js` inserts between the hero and
  `<main>` is a labelled region; its controls otherwise sat outside every
  landmark. Its timer buttons carry `aria-label` because "▶" and "↺" are not
  names. The voice `<select>` in `wonder-voiceover.js` carries one too, since
  `title` alone does not label a control.
- axe also measures text against its real background, which the token checks
  cannot. It found `.ledger-hint` at 4.26:1 (now `#846252`, 5.03:1) and, on the
  one page whose theme is dark by design, `body.theme-wonder-watched`, a
  spotlight box still holding white cards: inherited `#f1f0f3` text on white at
  1.13:1, and `#3F2B96` accents at 1.62:1 on the dark background. Dark decks need
  their inline card backgrounds rewritten, not just their tokens.

`scripts/check_reachability.js` walks the link graph from the five locale
homepages. Redirect stubs and `noindex` utility pages are exempt; anything else
that nothing links to fails the build. It exists because `browse.html` — a
working 705-session directory — sat in the sitemap with zero inbound links.

## Language switching

`shared/js/cosyevents-lang.js` decides what a same-site link should do on a
translated page. A deep page sends an untranslated target to its own locale hub
with `?ui=<lang>`, so the reader never lands on English content by surprise.

The hub itself cannot bounce anywhere, so a hub link to an untranslated page
opens the English page and appends `?ui=<lang>`; `renderNotAvailableNotice()`
then explains the switch in a dismissible banner. Before this, clicking a club
chip on `it/index.html` or `el/index.html` rewrote the href to the page the
reader was already on: a chip that looks live and does nothing.

`markEnglishLinks()` runs after the rewrite and badges every same-site link that
still lands on English: a visible `EN` chip, `hreflang="en"`, and a
screen-reader-only "(in English)" in the page's language. The chip inherits the
link's colour so it needs no palette pair of its own; do not fade it with
`opacity`, which is what dropped it to 3.87:1 in the first audit run. The styles
and `.ce-sr-only` live in `shared/css/lang.css`. The Italian and Greek hubs are
one page each, so most of their chips carry the badge; that is honest, not a bug.

`scripts/test_lang.js` covers the path maths, the hub fallback and the English
target test, and runs in `npm test`. `npm run report:locales` prints how much of
the 26-page English funnel each locale covers, with `--json` for the full list.

## Karaoke discussion themes

Karaoke challenge and localized root pages carry a marker comment and are
rewritten around the song's own theme. `scripts/check_round_quality.py` fails
if a page loses its theme angle, drops below five target words in a round, or
brings back a generic prompt. After regenerating karaoke pages, rerun:

```bash
python3 scripts/rewrite_karaoke_challenges.py --force
python3 scripts/rewrite_karaoke_challenges_localized.py --force
python3 scripts/rewrite_karaoke_roots_localized.py --force
node scripts/stamp_cms_ids.js
```

The localized scripts preserve existing song-specific Round 1 questions and
fill only the generic slots, so they are safe to rerun.

## Cinema discussion themes

Each cinema page states a `Thematic Focus` in its metadata. Round 1 and Round 2
must carry that focus explicitly. `scripts/rewrite_cinema_themes.py` appends it
to the last Round 1 item and the first Round 2 item, and replaces the vague
“the film's themes” phrase. The eight localized cinema pages are generated by
`scripts/build_cinema_localized.py`, which now applies the same theme sentence;
regenerate those pages with that script rather than editing them by hand. Part 2
also names any target word its prompt would otherwise miss, so every round stays
vocabulary-driven. After either change, run `node scripts/stamp_cms_ids.js` and
`npm test`. `npm test` also runs `scripts/check_cinema_vocabulary.js`, which
keeps the rendered vocabulary grid in sync with `data/cinema-vocabulary.json`.
`scripts/verify_cinema_scripts.py` now skips a film when its cached script is
missing, so it no longer downgrades verified units. It still rewrites units for
films whose scripts are cached, so review `data/cinema-vocabulary.json` before
committing.

## Speaking-club decks

`scripts/build_basic_speaking_club.js` builds four level series from
`data/basic-speaking-club-sessions.json` (A1), `data/a2-speaking-club-sessions.json`,
`data/b1-b2-speaking-club-sessions.json` and `data/c1-c2-speaking-club-sessions.json`.
Every deck is six rounds and ten vocabulary units. Regenerate with
`node scripts/build_basic_speaking_club.js`; `--check` must pass in CI.

Each deck also carries a `Course` JSON-LD block from `structuredData()`: it
names the club, the CEFR level, the ten words under `teaches` and the 60-minute
online instance. Change the shape there, not in the template.

The level hubs (`a2-speaking-club.html`, `b1-b2-speaking-club.html`,
`c1-c2-speaking-club.html`) are static and list every deck, so edit them when the
deck list changes. `speaking-clubs.html` links all four level hubs.
`data/events/speaking-clubs.json` mirrors the four level clubs with 30 sessions
each; keep it in sync when decks change.

A slug must name its own session: `scripts/check_session_slugs.js` (in
`npm test`) fails when a slug shares no word with its title. The 51 slugs that
carried the abstract theme instead were renamed to follow their titles, so
`session-29-tech-dependence-and-digital-habits.html` is now
`session-29-phones-and-help.html`. Renaming one means editing the data file,
regenerating, and leaving a `noindex` redirect stub at the old path: run
`scripts/check_redirects.js --update` to re-record `data/redirect-stubs.json`
and `scripts/generate-sitemap.js` to drop the stub from the sitemap. Scripts
that walk a session folder must skip meta-refresh stubs, as
`verify_catalog.js`, `check_page_structure.js` and `test_teacher_model.js` do.

`intermediate-speaking-club.html` is a retired stub pointing at the B1–B2 hub.
It used to be a fifth, unlinked B1–B2 page: two URLs for one club, both
indexable. Its reviews in `data/club-reviews.json` keep the old slug, which only
feeds the club name on the carousel, so they still render.

In the builder, `clubTag` is the badge on the session page and `clubLabel` is
what goes into titles, `og:title` and descriptions. They differ only for
A1, where the label adds the range: the other three already carry their
level in the name, so appending `levelRange` again produced "A2 Speaking Club
(A2)" on 90 pages.

## Karaoke Club vocabulary

Every individual song page carries ten core vocabulary units, including words,
phrases and collocations taken from that song's lyrics. A second, additive layer
adds five lyric expressions per song: exact words, phrasal verbs or collocations
from the lyrics with a definition, a quoted lyric example and an opposite. The
core ten stay in place so the discussion rounds keep referring to the same
concepts; the lyric layer makes the deck explicitly song-derived. A song page
therefore shows 15 cards, and a challenge `index.html` mirrors all 15.

`data/karaoke-lyric-expressions.json` is the source of truth for the lyric layer
and now covers all 121 song pages: 56 English, 33 French, 16 Russian, 7 Greek,
6 Italian and 3 Spanish. Terms stay in the song's language; definitions are
monolingual English and opposites stay in the song's language.
`scripts/apply_karaoke_lyric_expressions.py` renders the data into song pages and
challenge index sections; run it after editing the data, then
`python3 scripts/apply_karaoke_lyric_expressions.py --check` to confirm every
song and challenge section is current. Challenge and marathon pages are search
groups: they aggregate the individual song decks and must not be treated as a
single club.

The lyric examples must be exact quotations. For songs with a cached full lyric
that is straightforward. For songs where only the page's gap-fill lyric excerpt
is available, derive the five expressions from that excerpt and keep the quoted
example inside the excerpt (gap answers count as part of the line); do not invent
a line to make a nicer example.

## Speaking-club session data

Each of the four level data files holds 30 adult sessions for its CEFR band.
Every session needs a `vocabulary_theme`, exactly ten unique `words`, and the
full round payload: `question` + `model`, three `choices`, `roleplay`, `future`
and `self_check`. "Speaking-club decks" above holds the generator contract.

## Cinema Club vocabulary

`data/cinema-vocabulary.json` is the source of truth for film-specific
vocabulary. Each film has ten units with a real definition and a film-specific
example. `scripts/apply_cinema_vocabulary.js` renders the section and
`scripts/check_cinema_vocabulary.js` validates it; both run in `npm test`.
`scripts/verify_cinema_scripts.py` prefers a local `/tmp/cinema-scripts/<film>.txt`
over the cached HTML. Three scripts are supplied that way for copyright reasons
(`the-substance`, `the-devil-wears-prada`, `the-pianist`); when the text file is
absent the verifier keeps the already verified units instead of downgrading them.

TV series are not part of Cinema Club. Retired series pages are `noindex`
redirect stubs to `cinema-club.html`, and `scripts/verify_catalog.js` skips
meta-refresh stubs when comparing `data/sessions.json` with the files on disk.

GitHub Pages cannot serve 301s, so a moved page leaves a client-side stub behind.
`scripts/check_redirects.js` now enforces three things about those 113 stubs: the
target resolves, the stub carries `noindex` with a canonical pointing at that
target, and the inventory still matches `data/redirect-stubs.json`. Eighteen
legacy hub stubs (`cinema-club/index.html`, the old `events/...` paths) had no
`noindex`, so a crawler could index a 900-byte redirect page as a duplicate.

## Authoring notes stay out of the pages

`<div class="vim-instruction">` holds the line a learner reads before a round
("Analyze your initial reactions..."). Content generators also wrote their own
instructions there - "10 items required. Use .round-item-main and
.round-item-personal.", "Calibrate vocabulary for B1-C2 level..." - and 142 of
them were rendering on 65 pages, templates included, in front of learners.
`scripts/strip_authoring_notes.py` removes the second kind and keeps the first;
`--check` in `npm test` fails if one comes back. If a generator needs to record
how many items it expects, that belongs in `data/`, not in the page.

## Wonder decks: grammar drill and Russian text

The grammar practice block on every wonder deck is interactive: chips, gaps,
Check and Reset. The markup calls four functions from inline handlers -
`COSY.selectGrammarChip`, `COSY.placeGrammarChip`, `COSY.verifyGrammarGame`,
`COSY.resetGrammarGame` - and they must stay defined in
`shared/js/cosyevents-session.js`, because nothing else provides them. The gap
carries its expected answer in `data-answer`, so translating a drill means
translating the chips **and** that attribute; `scripts/apply_wonder_ru.py` does
both through its `attrs` map. Chips exist in two vintages, `.grammar-tap-chip`
and the older `.grammar-chip`; any new selector has to cover both.

Russian wonder decks keep their text in `data/i18n/wonder-ru/`, not in the
markup: `common.json` holds the labels every deck repeats, `decks/<slug>.json`
one session's own strings. `scripts/apply_wonder_ru.py` renders them and
`--check` (in `npm test`) fails on a stale page. Entries match a whole element,
never a fragment, so a missing key leaves a sentence in English rather than half
a sentence in each language; the three kinds are plain text, inner markup for
sentences whose target word is wrapped in `<strong>`, and regex rules for labels
that carry a count or a level. Rules chain, so a label that needs two steps
settles in one pass, and they run on elements that contain inline markup too, so
a rule can reach `<strong>Рамка темы:</strong> ...` where a text key cannot. Run
the script without arguments to see how many English strings each deck still
has.

Three things resist element-by-element translation and need the other maps: a
grammar topic name arrives after the shared prefix rule has already run, so its
per-deck key is the translated form (`⚡ Грамматика : Focus Adverbs`); the diary
carousel quotes and the honesty commentary are string literals inside an inline
`<script>`, which the `js` map replaces verbatim; and a drill's expected answers
live in `data-answer` attributes, which the `attrs` map rewrites.

Check the deck in a browser after translating, not just the percentage: two
drills per deck mean two chips banks, and a drill whose answers were translated
but whose chips were not marks every answer wrong.

The club name "I Couldn't Help But Wonder" stays English in the breadcrumb, as
it does on the decks that were translated before the pipeline existed. The French
decks of the same club have no translation data and no pipeline yet.
