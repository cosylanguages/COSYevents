# Whole-site review

A read of the site as a product: what the code confirms, what a learner meets,
and what is worth changing. Facts come from the runs recorded in
[`AUDIT.md`](../AUDIT.md); each claim is something a script or a browser
measured, not an impression.

Scope at the time of writing: 858 pages, 705 session decks, 736 sitemap URLs,
six languages (en, fr, it, es, ru, el), 113 redirect stubs.

## What already works

Say this first, because most of it is better than comparable club sites.

- **Every session is a real, self-contained lesson.** Vocabulary with
  definitions and examples, six rounds, model answers, a self-check that mirrors
  the task. 705 decks is an enormous body of handcrafted material.
- **The method is monolingual in practice.** Definitions and examples stay in
  the target language; the interface is translated, the lesson is not.
- **The gates are honest.** Contrast, brand colour, vendor pinning, isolation,
  reachability, sitemap, canonical, `hreflang` reciprocity, link checks, image
  dimensions, orphan CSS classes, redirect stubs, copyright year. Most sites
  this size have none of them, and the ones here fail loudly.
- **The "coming soon" page is a model of restraint.** The three untranslated
  French sessions explain why an approximate translation is worse than none,
  link the English original, and invite a WhatsApp message to vote for the next
  translation. That is the human touch in one page. Use it as the template for
  every other gap.
- **No JavaScript exceptions across 745 pages**, no broken asset, no dead
  in-page anchor, no page with a wrong `lang`, no non-reciprocal `hreflang`.

## The one structural problem: four doors to the same room

There are four ways to find a session, and they are maintained separately:

| Door | What it is | Data source |
|---|---|---|
| `browse.html` | 705 decks, filters for type, level, language | `data/sessions.json` |
| `past-events/index.html` | "Past Events & Learning Materials" (22 KB) | hand-written |
| `speaking-clubs/index.html` | upcoming, past archive, "all speaking club sessions" | hand-written |
| `events/index.html` | policy plus club taxonomy | hand-written |

The duplication is not cosmetic: `data/sessions.json` has **no `date` field**,
so "upcoming" and "past" cannot be derived and therefore live in hand-written
lists that drift from the catalogue. The catalogue also carries `format`
(Cinema Club, Speaking Club, Karaoke Club, Long Read, Games) but not a status.

Recommended, in this order:

1. Add `date` and `status` (`upcoming` / `past` / `evergreen`) to
   `data/sessions.json`, and generate the three hand-written lists from it.
2. Make `browse.html` the single directory, with date/status as filters.
3. Turn `past-events/` and `speaking-clubs/index.html` into curated entry
   points (a few highlighted rows plus a link into the filtered directory),
   not parallel catalogues.

## Wayfinding on the homepage

`index.html` is a landing page rather than a home. Its only navigation is a
hero, a "Join now" button, and five chips (Speaking Clubs, Cinema, Karaoke,
Games, Long Reads, How we teach). There is no link to the four level hubs, to
the session directory, to events or past events, to the account, or to privacy.
Until this pass there was no link to `browse.html` at all, which is why the
705-session directory was unreachable by any path a reader could follow.

Two of those chips also lead somewhere slightly unexpected: "Speaking Clubs"
points at `speaking-clubs/index.html`, the schedule, not at the level catalogue
in `speaking-clubs.html`.

Nine hub pages carry a `[data-cosy-account]` chip that needs the Supabase SDK to
render, which is a fair trade for a hub. The English homepage has neither the
chip nor the script, so a signed-in learner loses every sign of their account
the moment they land on it. Decide one way: either the homepage gets a plain
"Log in" link (no SDK, no weight) or it gets the chip and the 110 KB, but not
nothing.

## URL naming

Two different pages answer to the same name:

- `speaking-clubs.html` — "Thematic Speaking Clubs": the decks, grouped by level.
- `speaking-clubs/index.html` — the schedule: upcoming, archive, all sessions.

They do link to each other, from the hero and from the "Thematic Clubs" nav
pill, so a reader who lands on the wrong one can leave it. The confusion sat
above that: the schedule page's `<title>` said "Speaking Club Schedule" while
its `<h1>` said "Speaking Clubs Hub", so the heading named the topic rather
than the page. The `<h1>` matches the title now.

The URLs are still two doors onto one concept. If they are ever merged,
`speaking-clubs.html` stays and `speaking-clubs/index.html` becomes
`speaking-clubs/schedule.html` with a redirect from the old path — a change
with 736 sitemap URLs and both locale trees behind it, so it needs a reason
beyond tidiness.

Three URLs also exist for Game Evenings — `game-evenings.html` (real page),
`game-evenings/` and `game-evening/` (stubs) — for a club with **one** session
in the catalogue and no date on it. Either give it a season or fold it into
"special events"; a club with a single undated session is a page that tells a
visitor the club is not running.

`intermediate-speaking-club.html` survives as a stub while
`b1-b2-speaking-club.html` is the real hub. Stubs are correct for old links, but
this one is a *level name* people may still search for, so it deserves a line of
copy pointing at all four level hubs rather than a bare redirect.

## Localisation funnel

Coverage is lopsided, and the gap is in the funnel, not the catalogue:

| Locale | Funnel pages translated | Localised session pages |
|---|---|---|
| fr | 4 / 26 | 47 |
| ru | 3 / 26 | 44 |
| el | 1 / 26 | 1 |
| it | 1 / 26 | 1 |

A reader who picks Italian gets a translated homepage and then English club
pages. If Italian is not a priority yet, that is fine — but then the language
switcher should say so before the click, not after. Two options that cost little:

- Label the switcher with the real state ("Italiano — home page only"), which
  is honest and avoids the small disappointment.
- Or hide a locale until at least its hub pages exist, and let the three
  "coming soon" pages carry the message for individual sessions that are
  missing.

The funnel list from `npm run report:locales` is the worklist: 22 pages for
French, 23 for Russian, 25 for Italian and Greek. The order matters more than
the count: `browse.html` and the four level hubs come first, because they are
what every club page links up to, and the club hubs after them.

The interface switcher is on 13 pages: the five locale homepages, both privacy
pages, account, login, how-we-teach, past events, special events and the
speaking-club schedule. A French reader can therefore change language from
`fr/index.html` or `fr/privacy.html` and nowhere else; from a French session
page the path back is its hub. That is survivable, but it means the switcher is
a homepage feature rather than a site feature, which is a decision nobody wrote
down.

Two things about that switcher are worth knowing before anyone extends it. The
`<noscript>` fallback beside it is complete: all 13 pages carry a plain nav with
the five locales, so a reader without JavaScript can still change language, and
the fallback and the switcher appear on exactly the same 13 pages. And the
session nav that the other 845 pages render already contains an empty
`[data-ce-lang-switcher]`, so the module would light it up if those pages loaded
`cosyevents-lang.js`. It is the module's link rewriting (`?ui=`) that makes this
a job rather than a line: it would touch every link on 705 decks and the
directory's filters, so it needs its own pass.

The price is the other half of the funnel. `index.html` carries the only tariff
calculator, and the four locale homepages had no link to it at all, so an
Italian reader could read a translated homepage and never learn what a session
costs. They now carry `Tariffe` / `Tarifs` / `Цены` / `Τιμές` with the same `EN`
badge the site uses for English-only destinations. The calculator itself is
still English: translating its labels, plan names and result lines into four
languages is the next honest step, and a cheaper one than translating 22 pages.

## Content that needs a decision

- **35 Cinema films carry a machine-generated question dump where a description
  should be.** `data/cinema-vocabulary.json` stores 2–3.5 KB of concatenated
  Round 2 questions, separated by `★`, in a field named `description`; the other
  50 films have an empty one. No page renders it, but
  `scripts/verify_cinema_scripts.py` reads it to pick theme words, so it cannot
  simply be deleted. Replace it with the one-line thematic focus the page already
  states in its metadata. That is better for the verifier *and* leaves a field
  that could honestly be shown to a reader.
- **Nine clubs have fewer than six sessions** (Long Reads 4, If You Were 5,
  My Life With & Without 19, Debatable & Relatable 29, Game Evenings 1). A hub
  with four sessions reads as abandoned. Consider grouping the small clubs under
  one "short series" hub, or marking them as a series rather than a club.
- **The "Subconscious Mind Profile" box is English on 12 French and 2 Russian
  decks.** Labels and values alike: `Core Human Tendency`, `Subconscious
  Trigger`, `Psychological Phenomenon`, `Self-Reflection Anchor`, then a phrase
  per deck ("Desire for External Validation & Direction"). The prose around it
  is translated, so the box reads as a hole. It is a translation job with the
  owner's voice, not a string swap: the values are per-deck summaries, and
  translating only the labels would leave French headings over English values.
  Same story, smaller, for the two English "Discussion Note" blocks that were
  on French decks, now translated.
- **Level strings are inconsistent in the data**: `A0–A1`, `A1`, `A2`, `B1`,
  `B1–B2`, `B2`, `B2–C1`, `C1`, `C1–C2`, `C2`, `A2–C1`. The filter copes (it
  extracts CEFR tokens), but the data is telling at least four different stories
  about what a level is. Normalise to `levels: []` with CEFR items and let the
  UI group them.
- **The 18+ marking exists, and it is drifting.** I said last round that
  nothing records sensitive material. That was wrong: `cinema-club.html` carries
  a "🔞 18+ / Sensitive" chip on 32 films, `karaoke-club.html` on 10 songs, and
  33 cinema decks carry the same chip on their own page.

  The two copies disagree on 31 of those films. Fifteen are marked on the hub
  and unmarked on the page that a search visitor lands on (`the-notebook`,
  `about-time`, `kinky-boots`, `the-iron-lady`, `101-and-102-dalmatians` and ten
  more). Sixteen are marked on their page and unmarked on the hub
  (`hereditary`, `bird-box`, `love-and-other-drugs`, `death-becomes-her`,
  `the-substance`, `the-shape-of-water` and ten more). Only 17 agree. And
  `incendies` — rape and torture as plot — carries no chip anywhere, while
  `the-notebook` carries one.

  So the question is not whether to invent a flag, it is which copy is
  authoritative. Both are hand-written, so neither is. The fix is one
  `sensitive: true` on the catalogue entry and one renderer for the chip; the
  marking then follows the record instead of two lists that age apart. Which
  films belong in the set is the owner's call, not mine — but a deck whose page
  warns and whose hub card does not, or the reverse, is a bug either way.

  The rest of the earlier list still holds as candidates where no chip exists:
  `assisted-dying`, `does-euthanasia-reduce-suicide-rates`,
  `robin-williams-quote-intermediate`, `sex-with-a-stranger` and the other two
  *Crazy Ex-Girlfriend* songs, `is-it-possible-to-find-love-without-sex`,
  `broken-children-grown-bodies`.

  I would not ship the `sensitive: true` flag I first suggested. Two reasons.
  A keyword scan of the 705 titles returned 54 hits, and most were noise
  ("Family Food", "the Right to Move", "Skyscrapers"). Worse, the believable
  hits included `do-bisexuals-have-to-choose` and `accept-gay-child`: labelling
  those as adult content would encode the exact judgement this project exists to
  refuse. The line is not *who is in the deck*, it is *what the deck depicts*.

  So: a per-deck content note, written by a human, shown as one line at the top
  of that deck ("Content note: graphic violence"), and never a badge in the
  directory and never a filter. A teacher scanning the room gets the warning; a
  reader who is gay, bisexual or curious sees nothing pointed at them.

## The human layer

The philosophy is strong on the page and thin in the code. What exists: club
reviews (`docs/club-reviews.md`), club rules, a teacher manual, WhatsApp
contact. What is missing, and cheap:

- **Named humans.** "Teachers themselves are interested in languages" is the
  promise; a sentence about who runs a club, what they read and which language
  they are learning would do more than any feature. One short block per hub.
- **A place for the nerds.** The best monolingual material here is the
  vocabulary work (definitions, opposites, collocations). A "why this word"
  note on a handful of units would reward the reader who came for language, not
  for a schedule.
- **Long Reads as the magazine.** `long-reads.html` is a book club; the magazine
  is a separate product with no home in this repo. If COSYmagazine should be
  part of the site, the book club is its natural front door, and the name should
  say so.

## Housekeeping and pruning

- 113 redirect stubs are correct and should stay; they are how old links keep
  working. Do not delete them.
- 135 session pages nest one round block inside another because of an unclosed
  `<div>`, usually the grammar block's. In scroll view Round 2 renders inside
  the grammar card; in slide view the inner round's tab used to open on nothing.
  The deck now merges those blocks into their parent's tab, but the markup
  itself still needs closing at the generator (see the eighth pass in
  `AUDIT.md`).
- `shared/audio/` is 24 MB of music and voiceover assets. It is legitimate
  content, but it is the largest thing in the repo after `node_modules`, and
  nothing documents which page needs which file. A short inventory would stop it
  growing by accident.
- The three placeholder pages, the `noindex` utility pages and the design
  previews are all correctly kept out of the sitemap. Nothing to prune there.

## The five-language promise, measured

The site offers five practice languages and links an `EN | FR | IT | RU | EL`
switcher on thirteen pages. Behind that switcher:

| locale | pages carrying translated prose |
|---|---|
| EN | ~700 decks and hubs |
| FR | 47 (a hub plus 42 decks) |
| RU | 44 (a hub plus 41 decks) |
| IT | 1 landing page |
| EL | 1 landing page |

The Italian and Greek landings are real translations — `Parla con gli altri,
dal vivo.` — and both then hand the reader to the English club pages, the
English calendar and the English decks. That is a defensible reading of the
monolingual method (you practise *in* the language, and the interface is the
language you came in with), but it is not what a five-language switcher
promises. Two honest options: say so on the landing pages ("you will continue
in English"), or commit to translated decks for Italian and Greek the way
French and Russian already have 41–42 of them. Translating a landing page is a
day's work; translating 40 decks is a project, so the first option is the one
that can ship.

Romanian and Polish do not appear anywhere and nothing claims them, which is
consistent. Spanish is the odd one: three karaoke songs and one film are marked
`lang="es"` and carry Spanish lyrics or dialogue, but there is no `es/` locale,
no Spanish landing and no `hreflang="es"`, so a Spanish reader following the
switcher cannot go anywhere in their own language.

## The community layer is one Telegram link

728 of 857 pages link `t.me/cosylanguagesproject`. That single link is the
entire community surface: there is no newsletter, no mailing list, no Discord,
no member profile beyond `login.html`/`account.html`, and no place on the site
where a learner can meet another learner. For a product whose whole premise is
"language lovers, teachers who love languages, cosy and non-discriminative",
the community is the most under-built part of the site — it lives in Telegram,
off-site, and the site does not even say what is in the channel.

Reviews are the exception and the model to copy: `data/club-reviews.json` holds
12 hand-authored learner reviews with names, levels and dates, rendered as a
carousel by `shared/js/club-reviews.js` on the home page, `speaking-clubs.html`
and two locale hubs. Twelve is thin for 171 decks — the cinema, karaoke,
science and quotes clubs have none — and three of the twelve still reference
retired club slugs (`intermediate-speaking-club`, `french-speaking-club`). The
cheapest human-touch win in the repository is asking each club for three
reviews and letting the carousel show them.

## The magazine has no home here

The ecosystem strip lists nine products (COSYlanguages, COSYevents, COSYdata,
COSYtools, COSYpractice, COSYgames, COSYmagazine, COSYplatform, COSYmanuals),
and COSYmagazine is the only one of the three named products that this
repository does not host a page for. That is fine if the magazine is a sibling
site — the strip links it. It is a gap if the magazine is meant to have an
editorial surface inside COSYevents, because the closest thing here is
`long-reads/`, four decks on attention, algorithms and the like, which is
exactly the material a language-learning magazine wants: a 700-word text, ten
words worth keeping, and six discussion rounds.

If the magazine should live here, `long-reads/` is the seed: rename it
`magazine/`, give it an issue index, and let each issue be three decks plus one
long text. If it should not, say so on `long-reads.html`, which currently reads
like a club that never fills.

## Priority

| # | Change | Effort | Effect |
|---|---|---|---|
| 1 | `date` + `status` on the catalogue, generate the past/upcoming lists | medium | kills the drift between four catalogues |
| 2 | One canonical URL per speaking-clubs concept | small | two doors onto one idea; the headings now differ honestly |
| 3 | Rename or fold the single-session club | small | stops a hub reading as abandoned |
| 4 | Rewrite the 35 cinema descriptions as real one-liners | medium | cleans the source of truth |
| 5 | Localise the 22 missing French funnel pages | large | makes French a real locale |
| 6 | One record behind the 18+ marking, or drop the hub badge | small | the hub and the deck disagree on 31 of 48 films |
| 7 | A named host and a "why this word" note per hub | small | the human layer, in code |
| 8 | A real nav on the homepage (levels, directory, events, account) | small | readers can leave the landing page |
| 9 | A `--club-accent` token, or move the club heroes onto the signal ramp | medium | 201 pages currently read as a green site with teal links |
| 10 | Extract the 2.5 KB deck stylesheet into `shared/css/speaking-deck.css` | small | one rule to edit instead of 120 copies |
| 11 | Three reviews per club, and retire the `intermediate-`/`french-` slugs in `club-reviews.json` | small | the human layer, and it is already built |
| 12 | Tell IT and EL readers they continue in English, or fund translated decks | small / large | a five-language switcher that lands two locales in English |
| 13 | A page naming the teachers, with one sentence each | medium | the "teachers who love languages" premise has no page |
| 14 | Decide whether the magazine lives in `long-reads/` | small | four decks that read like a club nobody runs |
