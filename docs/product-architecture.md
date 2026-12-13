# Product architecture

COSYevents is not one undifferentiated list of “clubs”. It is a portfolio of
**five event products** that share one goal — live, communicative language
practice — and reach it through different approaches. Target language and CEFR
level are **product variants**, not just tags on a card.

This document is the working model for navigation, hubs, filters, copy, data
and SEO. The machine-readable source of truth is
`data/product-families.json`; the derived session mapping is
`data/session-taxonomy.json`.

## The five products

| Family | What makes it a different product | Current public brand / route |
|---|---|---|
| **Speaking Clubs** | Structured conversation in six rounds, with a stable vocabulary-to-reflection sequence. | Speaking Clubs — `speaking-clubs.html` hub, `speaking-clubs/index.html` schedule |
| **Cinema Nights** | Film-based immersion: watch, analyse scenes, learn film-specific vocabulary, discuss. | Cinema Club — `cinema-club.html` |
| **Karaoke Nights** | Song-based practice: sing, work on pronunciation, unpack lyrics. | Karaoke Club — `karaoke-club.html` |
| **Game Evenings** | Game-led speaking: play together, negotiate rules, speak under light pressure. | Game Evenings — `game-evenings.html` |
| **Special Nights** | One-off workshops, celebrations and themed events outside the regular rhythm. | Special Nights — `special-events/index.html` |

**Long Reads is a Speaking Clubs strand**, not a sixth product. It is a
reading-based route to the same speaking goal. The Speaking Clubs hub already
shows it as a card; the homepage and the `Clubs` menu must stop presenting it
as a sibling.

The family label and the page brand can differ during migration. “Cinema
Nights” is the family; “Cinema Club” is still the brand on the cinema hub.
“Cinema Nights” should become the navigation/product label before the URL
changes, and the URL changes only with a `noindex` redirect stub.

## Speaking Clubs strands

Speaking Clubs contains three kinds of strand:

- **level strands** — the four level-calibrated decks;
- **theme strands** — the topic clubs;
- **the reading strand** — Long Reads.

| Strand | Kind | Level range | Catalogued sessions |
|---|---|---:|---:|
| Basic Speaking Club (A1) | level | A1 | 30 |
| A2 Speaking Club | level | A2 | 30 |
| B1–B2 Speaking Club | level | B1–B2 | 30 |
| C1–C2 Speaking Club | level | C1–C2 | 30 |
| Mind Matters | theme | A2–C1 | 70 |
| The Greatest Quotes | theme | A2–C1 | 79 |
| I Couldn’t Help But Wonder | theme | A2–C1 | 60 |
| Keeping Up with Science | theme | A2–C1 | 57 |
| Let’s Celebrate | theme | A2–C1 | 34 |
| Debatable & Relatable | theme | A2–C1 | 29 |
| My Life With/Without | theme | A2–C1 | 19 |
| If You Were | theme | A2–C1 | 5 |
| **Long Reads** | **reading** | **B2–C1** | **4** |

The level strands are complete 30-session series. The theme strands are smaller
and mixed-level. Long Reads is the smallest strand; it should be presented as a
specialised reading route, not as a full parallel club.

## Language is a product variant

The catalogued sessions are distributed as follows (from
`data/session-taxonomy.json`):

| Family | English | French | Italian | Russian | Greek | Spanish |
|---|---:|---:|---:|---:|---:|---:|
| Speaking Clubs | 393 | 43 | 0 | 41 | 0 | 0 |
| Cinema Nights | 77 | 4 | 0 | 3 | 0 | 1 |
| Karaoke Nights | 62 | 40 | 7 | 20 | 9 | 4 |
| Game Evenings | 1 | 0 | 0 | 0 | 0 | 0 |
| Special Nights | 0 | 0 | 0 | 0 | 0 | 0 |

This matrix is the honest product availability map. It exposes three things the
current hub copy obscures:

1. **Speaking Clubs are English-dominant.** French and Russian exist through
   theme strands; Italian, Greek and Spanish do not yet have Speaking Clubs.
   Copy that says “Speaking Clubs in English, French, Russian, Italian and
   Greek” is not true of the catalog.
2. **Karaoke Nights are the most multilingual product.** They are the natural
   entry point for French, Italian, Russian, Greek and Spanish learners.
3. **Spanish is a target language with sessions but no UI locale or calendar
   feed.** It needs a deliberate product decision: add the Spanish UI/feed, or
   describe Spanish as a target-language strand inside the English UI.

## Level is a product variant

| Family | A1 | A2 | B1 | B2 | C1 | C2 | B1–B2 | C1–C2 | B2–C1 | A2–C1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Speaking Clubs | 40 | 55 | 166 | 82 | 69 | 1 | 32 | 30 | 2 | 0 |
| Cinema Nights | 5 | 3 | 0 | 0 | 0 | 0 | 71 | 6 | 0 | 0 |
| Karaoke Nights | 0 | 8 | 94 | 37 | 3 | 0 | 0 | 0 | 0 | 0 |
| Game Evenings | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| Special Nights | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Implications:

- Speaking Clubs already have four **level hub products** (A1, A2, B1–B2,
  C1–C2); the theme strands are mixed-level.
- Cinema Nights has a strong **B1–B2** product (71 sessions) and a smaller
  C1–C2 product (6). A “Cinema Nights B1–B2” variant page would not be thin.
- Karaoke Nights has a strong **B1** product (94 sessions) and a B2 product
  (37). A “Spanish B1 Karaoke Nights” page is currently 4 sessions, which is
  below a sensible standalone-page threshold.
- Game Evenings and Special Nights are not yet broad enough for level-split
  landing pages.

## The current route hierarchy

| Product | Canonical entry | Secondary entry | Notes |
|---|---|---|---|
| Speaking Clubs | `speaking-clubs.html` | `speaking-clubs/index.html` | The homepage CTA points at the thematic hub; the schedule is a subpage scoped to the Speaking Clubs family. |
| Cinema Nights | `cinema-club.html` | `cinema-club/index.html` (redirect stub) | Clean: one hub, one legacy stub. |
| Karaoke Nights | `karaoke-club.html` | `karaoke-club/index.html` (redirect stub) | Clean. |
| Game Evenings | `game-evenings.html` | `game-evenings/index.html` (redirect stub) | Clean. |
| Special Nights | `special-events/index.html` | — | Calendar-driven; no dedicated programme JSON yet. |
| Long Reads | `long-reads.html` | `long-reads/index.html` (redirect stub) | A Speaking Clubs strand; should not be a top-level family. |

The Speaking Clubs pair is the outlier: `speaking-clubs/index.html` is a real
schedule page, not a redirect stub. The product hub is `speaking-clubs.html`.
Until the routes are reorganised, the homepage should link the hub and let the
hub link the schedule.

## What this pass fixed and what remains

**Fixed in this pass**

1. **Homepage product grid:** five family cards; Long Reads is nested inside
   Speaking Clubs, and the Speaking Clubs card spans two columns as the
   flagship product.
2. **Homepage hero chips:** five families plus How We Teach; Long Reads is no
   longer a sibling chip, and Special Nights is present.
3. **`Clubs` menu:** Long Reads is no longer a sibling. The menu now has two
   groups: Speaking Clubs (the family link, four levels, eight themes and Long
   Reads at the end of the group) and Nights & Games (Cinema Nights, Karaoke
   Nights, Game Evenings and Special Nights). The panel is viewport-safe at
   320–899px.
4. **Speaking Clubs CTA:** the homepage points at the thematic hub
   (`speaking-clubs.html`); the schedule remains a subpage linked from the hub.
5. **Speaking Clubs copy:** the meta/OG description now names the languages the
   catalog actually contains (English, French, Russian) and the Long Reads
   strand; the double space in the title is fixed.
6. **Product labels:** the homepage, calendar filters, quiz and Special Nights
   page now use Cinema Nights, Karaoke Nights and Special Nights. Cinema Club
   and Karaoke Club remain the page brands on their existing hub routes.
7. **Homepage availability:** each family card carries a language and level
   summary from the taxonomy (for example, “English · French · Russian ·
   A1–C2”), so language and level are visible as product variants before the
   reader opens a hub.
8. **`browse.html` product filter:** the directory filters by product family,
   then by Speaking Clubs strand, then language and level. Option counts are
   faceted by the current family/strand/language, and results load in batches
   of 48 instead of rendering all 705 cards at once.
9. **Family hub availability:** the Speaking Clubs, Cinema, Karaoke, Game
   Evenings and Long Reads hubs now state their session counts, languages and
   level range. The Speaking Clubs schedule is scoped to the family, so its
   477 total includes the four Long Reads sessions.
10. **Shared mapping:** family and series mapping lives in
    `data/product-families.json` (`formats`, `strands[].catalog_club`), and both
    the taxonomy build and the browser directory read it.

**Localized entry pages**

The four localized roots now show the same five families as the English
homepage. The Long Reads card is replaced by a Special Nights card, and Long
Reads moves to a `p.explore-strand` line inside the Speaking Clubs group. Its
content stays English-only and the link carries `hreflang="en"`; the localized
label says so. Family labels in the `Clubs` panel come from the shared
dictionary, while level and theme club names stay English brand names.

**Browse completeness**

`browse.html` shows 48 cards initially, then reports "Showing 48 of 705
sessions" and offers both "Show 48 more" and "Show all 705". The top count and
the load-more note use the same visible/total pair, so a reader can find every
session without guessing whether the list is complete.

**Music continuity**

The club player uses a persistent player shell. `club-music.js` starts the
audio, then opens `player-shell.html`, which keeps the audio in the top-level
document and loads the real page in a same-origin iframe. Internal links are
intercepted and the top-level history follows them, so moving between hub pages,
sessions, Browse and the localized roots never unloads the audio. Two audio
elements crossfade the next track near the end; the bar shows elapsed/total
time and progress, and Media Session metadata exposes play, pause and track
buttons to the system. `COSYPlayerShell` is the parent API; the iframe's
`COSYClubMusic` is a proxy for voiceover ducking. The shell is `noindex` and
absent from the sitemap. Closing it pauses playback and returns to the current
page; a reload with the playing flag set re-enters the shell.

`browse.html` loads the next page automatically as the load-more row approaches
the viewport; its explicit "Show all" appends in 96-card frames. Cards carry
`content-visibility: auto` so a 705-card catalogue can be scrolled without
paying layout and paint for every card at once.

**Localized directory**

`fr/browse.html`, `it/browse.html`, `ru/browse.html` and `el/browse.html` are
full localized copies of the directory. They use `data-base-path="../"` so the
same `session-directory.js` reads the shared JSON and links to the session
pages. The directory's filter labels, family names, language names, format
badges and load-more copy come from locale dictionaries in that script; a new
locale page must set `<html lang>` to the matching code. Each localized root
links its Browse page, and all five Browse pages carry hreflang alternates and
a language-switcher fallback.

**Still to do**

- **Program data:** `data/events/*.json` carries rules, levels and themes, but
  not a consistent `language_code`/`level_code`; the session catalog and the
  programme hubs can drift.
- **Special Nights:** intentionally inventory-free. These are one-off live
  online/offline events, not a discussion programme; the page explains that
  dates are announced in the calendar and on WhatsApp. The page exists in
  English, French, Italian, Russian and Greek (`special-events/` and the four
  locale folders); the empty-state CTA follows the page language and links to
  that locale's home.
- **Spanish:** sessions exist, but there is no Spanish UI root or calendar feed.
  Decide whether Spanish becomes a full locale or a target-language strand.

## Navigation model

Use the family as the first decision, then the variants:

```text
Events
├── Speaking Clubs            product family
│   ├── Levels                A1 / A2 / B1–B2 / C1–C2
│   ├── Themes                Mind Matters / Quotes / Wonder / Science / ...
│   └── Long Reads            reading strand
├── Cinema Nights             product family
│   ├── Languages             English / French / Russian / Spanish
│   └── Levels                A1 / A2 / B1–B2 / C1–C2
├── Karaoke Nights            product family
│   ├── Languages             English / French / Italian / Russian / Greek / Spanish
│   └── Levels                A2 / B1 / B2 / C1
├── Game Evenings             product family
└── Special Nights            product family
```

Rules:

- A **family** is never a tag. It is the product the learner chooses.
- A **strand** exists only inside Speaking Clubs.
- A **language** and a **level** are product variants: show them as selectors
  with counts, not as a flat badge list.
- Do not create a standalone variant page until it has enough real content.
  Suggested threshold: at least 8 catalogued sessions **and** at least one
  programme entry, or a complete level series. Below that, use a filtered view.
- Keep the family URL stable while the label changes. Move a URL only with a
  `noindex` redirect stub, a sitemap refresh and a link check.

## Data model

`data/product-families.json` defines:

- the five families, their labels, approaches, routes and programme sources;
- the Speaking Clubs strands (level, theme, reading);
- the target languages, including `ui_locale` (`null` for Spanish today);
- the level codes, display labels and min/max bands.

`data/session-taxonomy.json` is derived from `data/sessions.json`:

```json
{
  "href": "sessions/cinema-club/a-quiet-place.html",
  "product_family": "cinema-nights",
  "family_label": "Cinema Nights",
  "series": "cinema-club",
  "series_label": "Cinema Club",
  "series_kind": null,
  "language_code": "en",
  "language_label": "English",
  "level_code": "B1-B2",
  "level_label": "B1–B2",
  "level_min": 3,
  "level_max": 4,
  "product_key": "cinema-nights/cinema-club/en/B1-B2"
}
```

Commands:

```bash
node scripts/build_product_taxonomy.js
node scripts/build_product_taxonomy.js --check
```

The build fails on an unknown `format`, `club`, `lang` or `level`; the check is
part of `npm test`.

The programme files under `data/events/` still need the same treatment:
`language_code`, `level_code` and a family/strand reference. Until then, the
session catalog is the authoritative availability map.

## Migration sequence

**Phase 1 — taxonomy foundation (done)**

- Add the family/variant config.
- Derive and check the 705-session mapping.
- Record the model in `AGENTS.md` and this document.

**Phase 2 — navigation and copy (started)**

- **Done:** replace the homepage’s six-card product grid with five family cards
  and nest Long Reads inside Speaking Clubs.
- **Done:** change the hero chips to the five families plus How We Teach.
- **Done:** remove Long Reads from the `Clubs` menu’s sibling list, put the
  Speaking Clubs family link first, and expose Cinema Nights, Karaoke Nights,
  Game Evenings and Special Nights as product labels.
- **Done:** point “Explore Speaking Clubs” at the thematic hub, not the
  schedule.
- **Done:** the `Clubs` menu has two grouped columns — Speaking Clubs (levels,
  eight themes and the Long Reads strand) and Nights & Games. The group caption
  is a full-width label, not a heading, so it does not enter the page outline.
- **Done:** add language/level availability counts to the family hubs.

**Phase 3 — filters and variants**

- **Done:** `browse.html` filters by family, then Speaking Clubs strand, then
  language and level; the directory shows faceted counts and paginates.
- **Done:** add language/level availability counts to each family hub.
- **Done:** session cards carry family and series metadata.
- Create variant views or pages only for the cells above the threshold.
- Add family/strand/language/level to the session JSON-LD.

**Phase 4 — programme data and special nights**

- Add `language_code`/`level_code` to `data/events/*.json`.
- Either create `data/events/special-nights.json` or remove the empty family
  from navigation until it has a programme.
- Decide the Spanish product: add the Spanish UI/feed, or present Spanish as a
  target-language strand inside the existing UI.

## What not to do

- Do not rename every page URL at once. The five family brands are stable;
  route moves should follow the redirect/sitemap process.
- Do not create one page for every family × language × level combination.
  Most cells are empty or thin; the threshold protects the site from thin pages.
- Do not flatten Long Reads into a sixth family just because it has a separate
  HTML page; a page is not a product family.
- Do not use the `club` field for product decisions. It is a display label.
