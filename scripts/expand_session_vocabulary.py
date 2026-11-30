#!/usr/bin/env python3
"""Expand legacy speaking-club sessions to ten vocabulary units.

The source of truth for these sessions is the Markdown front matter under
``sessions/<club>/``; the HTML is generated from it.  This script collects
theme terms from the round questions, fills gaps with a curated list, and
writes ``data/session-vocabulary.json``.  A separate applier updates both the
Markdown and the existing HTML.

Generating the JSON needs NLTK WordNet (and POS data for the fallback), plus
network access to dictionaryapi.dev for words WordNet does not cover.  The
committed JSON lets the applier run without either dependency.
"""
from __future__ import annotations

import html
import json
import os
import re
import time
import urllib.parse
import urllib.request

from nltk import pos_tag, word_tokenize
from nltk.corpus import wordnet as wn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SESSIONS = os.path.join(ROOT, "sessions")
OUTPUT = os.path.join(ROOT, "data", "session-vocabulary.json")
CACHE = "/tmp/session_vocab_api_cache.json"
FAMILIES = {
    "the-greatest-quotes",
    "debatable-relatable",
    "lets-celebrate",
    "my-life-with-without",
    "if-you-were",
}

BAD = {
    "used to", "would", "had", "should", "could", "should + base verb",
    "its low cost", "shop daily", "that", "with", "for", "which", "who",
    "whom", "whose", "someone who", "someone whose", "to help", "to celebrate",
    "to remember", "to reflect", "to shape", "to conform", "to question",
    "to retain", "to absorb", "to find", "have to", "likely to", "so as to",
    "in order to", "connect with", "reach out to", "bond with",
}
# Auxiliaries and everyday verbs are grammar prompts, not session vocabulary.
BAD.update(
    """were was be been being is are am do does did have has had feel feels felt
    assist assists assisted allow allows allowed provide provides provided give
    gives gave given help helps helped perform performs performed build builds
    built stay stays stayed interact interacts interacted change changes changed
    consider considers considered focus focuses focused focusing prioritize
    prioritizes prioritized prioritizing write writes wrote written writing light
    lights lit lighting use uses used using make makes made making take takes
    took taken taking get gets got gotten getting go goes went gone going come
    comes came coming see sees saw seen seeing look looks looked looking say says
    said saying think thinks thought thinking know knows knew known knowing want
    wants wanted need needs needed like likes liked love loves loved find finds
    found finding keep keeps kept let lets put puts mean means meant seem seems
    seemed show shows showed shown try tries tried call calls called work works
    worked play plays played run runs ran move moves moved live lives lived
    believe believes believed hold holds held bring brings brought happen
    happens happened lose loses lost pay pays paid meet meets met include
    includes included continue continues continued set sets learn learns learned
    lead leads led understand understands understood watch watches watched follow
    follows followed stop stops stopped create creates created speak speaks
    spoke spoken read reads spend spends spent grow grows grew grown open opens
    opened walk walks walked win wins won offer offers offered remember
    remembers remembered buy buys bought wait waits waited serve serves served
    send sends sent expect expects expected reach reaches reached remain remains
    remained suggest suggests suggested raise raises raised pass passes passed
    sell sells sold require requires required report reports reported decide
    decides decided pull pulls pulled allowing enabled improves replaced designed
    preserving""".split()
)
PREFIX = (
    "to ", "have ", "be ", "were ", "was ", "did ", "does ", "is ", "are ",
    "will ", "would ", "should ", "could ", "can ", "may ", "might ", "must ",
)
UI = set(
    """session sessions club clubs event events page pages minute minutes level
    levels topic topics teacher teachers learner learners student students class
    classes question questions answer answers discussion discussions activity
    activities example examples idea ideas thing things people person someone
    something time times year years day days way ways part parts lot lots kind
    kinds sort sorts group groups today tomorrow yesterday also just really very
    much many more most some any all both each few other another same own only
    even still already yet then than there here what which who whom whose when
    where why how this that these those i you he she it we they me him her us
    them my your his its our their is are was were be been being am do does did
    have has had will would can could should may might must shall not no yes""".split()
)

EXTRA = {
    "sessions/debatable-relatable/chatting-with-ai-vs-human-elementary.html": [
        "algorithm", "conversation", "privacy", "trust", "empathy", "human",
        "machine", "response", "screen",
    ],
    "sessions/debatable-relatable/chatting-with-ai-vs-human-intermediate.html": [
        "trust", "privacy", "empathy", "conversation", "bias", "transparency",
        "accountability", "interaction", "judgement",
    ],
    "sessions/debatable-relatable/homework-ban.html": [
        "discipline", "motivation", "stress", "balance", "family time",
        "creativity", "equity", "compliance", "leisure",
    ],
    "sessions/debatable-relatable/living-with-family-vs-living-alone-intermediate.html": [
        "rent", "household", "chores", "conflict", "support", "responsibility",
        "freedom", "finances", "negotiation",
    ],
    "sessions/debatable-relatable/meta-subscriptions.html": [
        "advertising", "algorithm", "data", "transparency", "accessibility",
        "monopoly", "moderation", "content", "fee",
    ],
    "sessions/debatable-relatable/money-vs-free-time-intermediate.html": [
        "overtime", "trade-off", "savings", "flexibility", "stress",
        "hourly wage", "wellbeing", "choice", "security",
    ],
    "sessions/debatable-relatable/pedagogy-and-practice.html": [
        "comprehensible input", "formative assessment", "metacognition",
        "total physical response", "task-based learning", "affective filter",
        "acquisition", "fluency", "accuracy",
    ],
    "sessions/debatable-relatable/retirement-is-it-worth-it-intermediate.html": [
        "savings", "pension", "healthcare", "loneliness", "freedom", "routine",
        "volunteering", "care", "security",
    ],
    "sessions/debatable-relatable/short-holiday-vs-long-holiday-intermediate.html": [
        "burnout", "relaxation", "adventure", "cost", "recovery", "weekend",
        "destination", "recharge", "wellbeing",
    ],
    "sessions/debatable-relatable/short-holiday-vs-long-holiday-upper-intermediate.html": [
        "burnout", "relaxation", "adventure", "cost", "recovery", "weekend",
        "destination", "recharge", "wellbeing",
    ],
    "sessions/debatable-relatable/the-future-proof-educator.html": [
        "critical thinking", "personalization", "mentorship", "automation",
        "ethics", "accessibility", "assessment", "curriculum", "pedagogy",
    ],
    "sessions/if-you-were/if-you-were-child-again.html": [
        "play", "curiosity", "freedom", "imagination", "safety", "wonder",
        "simplicity", "laughter", "adventure",
    ],
    "sessions/lets-celebrate/diwali-festival.html": [
        "lamp", "rangoli", "sweets", "family", "prayer", "new year", "light",
        "tradition", "celebration",
    ],
    "sessions/lets-celebrate/family-remittances-day.html": [
        "migration", "salary", "household income", "education", "healthcare",
        "poverty", "income", "savings", "transaction",
    ],
    "sessions/lets-celebrate/kiss-and-make-up-day-intermediate.html": ["forgiveness"],
    "sessions/lets-celebrate/national-someone-day-intermediate.html": [
        "appreciation", "surprise", "card", "message", "memory", "support",
        "mentor", "friendship", "celebration",
    ],
    "sessions/lets-celebrate/national-someone-day-upper-intermediate.html": [
        "appreciation", "surprise", "card", "message", "memory", "support",
        "mentor", "friendship", "celebration",
    ],
    "sessions/lets-celebrate/single-working-womens-day.html": [
        "equality", "career", "salary", "discrimination", "balance", "network",
        "ambition", "leadership", "choice",
    ],
    "sessions/my-life-with-without/airplane-life.html": [
        "flight", "airport", "pilot", "route", "tourism", "cargo", "pollution",
        "accessibility", "travel",
    ],
    "sessions/my-life-with-without/car-life.html": [
        "fuel", "parking", "insurance", "road", "driver", "pollution", "freedom",
        "expense", "commute",
    ],
    "sessions/my-life-with-without/celebrity-life.html": [
        "fan", "media", "image", "scandal", "wealth", "talent", "audience",
        "reputation", "lifestyle",
    ],
    "sessions/my-life-with-without/diversity-life.html": [
        "culture", "inclusion", "belonging", "prejudice", "identity",
        "tolerance", "community", "language", "background",
    ],
    "sessions/my-life-with-without/fast-food.html": [
        "sugar", "fat", "salt", "portion", "menu", "brand", "marketing",
        "health", "cost",
    ],
    "sessions/my-life-with-without/fridge-life.html": [
        "shelf life", "freezer", "cooling", "bacteria", "packaging", "meal",
        "shopping", "electricity", "preservation",
    ],
    "sessions/my-life-with-without/hearing-abilities-life.html": [
        "hearing", "accessibility", "sign language", "noise", "deaf", "caption",
        "assistive", "communication", "inclusion",
    ],
    "sessions/my-life-with-without/holidays-vacations.html": [
        "burnout", "escape", "adventure", "family", "rest", "travel", "routine",
        "recharge", "wellbeing",
    ],
    "sessions/my-life-with-without/obsolete-jobs-advanced.html": [
        "automation", "redundancy", "retraining", "technology", "unemployment",
        "heritage", "craft", "transition", "skills",
    ],
    "sessions/my-life-with-without/private-cars-intermediate.html": [
        "fuel", "parking", "insurance", "road", "driver", "pollution", "freedom",
        "expense", "commute",
    ],
    "sessions/my-life-with-without/private-cars-upper-intermediate.html": [
        "fuel", "parking", "insurance", "road", "driver", "pollution", "freedom",
        "expense", "policy",
    ],
    "sessions/my-life-with-without/series-soap-opera.html": [
        "plot", "character", "season", "binge", "fan", "drama", "romance",
        "suspense", "streaming",
    ],
    "sessions/my-life-with-without/social-media-life.html": [
        "algorithm", "feed", "follower", "influencer", "notification",
        "screen time", "misinformation", "addiction", "community",
    ],
    "sessions/the-greatest-quotes/ability-to-notice-beauty-quote.html": [
        "attention", "beauty", "wonder", "stillness", "detail", "appreciation",
        "awareness", "nature", "ordinary",
    ],
    "sessions/the-greatest-quotes/ai-opposite-of-art-upper-intermediate.html": [
        "creativity", "algorithm", "risk", "originality", "emotion", "technique",
        "imitation", "human", "taste",
    ],
    "sessions/the-greatest-quotes/dalai-lama-happier-minds-elementary.html": ["gratitude"],
    "sessions/the-greatest-quotes/dalai-lama-happier-minds-intermediate.html": ["compassion"],
    "sessions/the-greatest-quotes/dostoevsky-loving-power-quote.html": [
        "trust", "power", "risk", "intimacy", "betrayal", "love", "honesty",
        "control", "heartbreak",
    ],
    "sessions/the-greatest-quotes/madonna-ai-art-quote-upper-intermediate.html": [
        "creativity", "algorithm", "risk", "originality", "emotion", "technique",
        "imitation", "human", "taste",
    ],
    "sessions/the-greatest-quotes/stay-free-quote.html": ["autonomy"],
    "sessions/the-greatest-quotes/steve-jobs-quote.html": [
        "risk", "failure", "learning", "passion", "innovation", "resilience",
        "humility", "curiosity", "ambition",
    ],
    "sessions/the-greatest-quotes/turn-off-ai-quote-elementary.html": [
        "technology", "machine", "human", "decision", "convenience", "screen",
        "offline", "attention", "balance",
    ],
}

MANUAL_DEFS = {
    "critical thinking": "the ability to analyse information and judge it carefully.",
    "personalization": "the act of adapting something to an individual learner or user.",
    "mentorship": "guidance given by an experienced person to someone less experienced.",
    "automation": "the use of machines or software to do work without human control.",
    "ethics": "moral principles that guide behaviour.",
    "accessibility": "the quality of being easy to reach, use, or understand.",
    "assessment": "the process of judging knowledge, ability, or progress.",
    "curriculum": "the subjects and content taught in a course.",
    "comprehensible input": "language that learners can understand even when it is slightly above their level.",
    "formative assessment": "feedback used during learning to improve progress.",
    "metacognition": "thinking about one's own thinking and learning.",
    "total physical response": "a teaching method that uses physical movement to teach language.",
    "task-based learning": "a teaching approach in which learners complete meaningful tasks.",
    "affective filter": "the emotional barrier that can block language learning.",
    "fossilization": "the process in which a learner's error becomes permanent.",
    "interlanguage": "the developing language system of a learner.",
    "pedagogy": "the method and practice of teaching.",
    "scaffolding": "temporary support that helps a learner complete a task.",
    "sign language": "a language that uses hand movements and facial expressions.",
    "echo chamber": "an environment where people only hear opinions they already agree with.",
    "shelf life": "the length of time food or a product stays usable.",
    "glass ceiling": "an invisible barrier that stops some people from advancing at work.",
    "self-sufficiency": "the ability to meet one's own needs without help.",
    "jet lag": "tiredness caused by travelling across time zones.",
    "layover": "a wait between flights at an airport.",
    "urban sprawl": "the uncontrolled spread of a city into surrounding land.",
    "gridlock": "traffic that cannot move.",
    "workaholism": "an inability to stop working excessively.",
    "rote learning": "learning by repetition without deep understanding.",
    "extracurricular": "activities outside the normal school curriculum.",
    "counterproductive": "having the opposite effect to the one intended.",
    "well-being": "the state of being healthy, comfortable, and happy.",
    "anachronistic": "belonging to a period other than the present.",
    "superfluity": "an amount that is more than necessary.",
    "omnipresent": "present everywhere at the same time.",
    "marginalize": "to treat someone or something as unimportant.",
    "streamlining": "making a process simpler and more efficient.",
    "mechanization": "the use of machines to replace human work.",
    "devaluation": "a reduction in the value or importance of something.",
    "sovereignty": "the authority to govern oneself.",
    "mitigation": "the act of reducing harm or damage.",
    "rangoli": "a decorative pattern made on the floor during Diwali.",
    "diyas": "small oil lamps used during Diwali.",
    "diya": "a small oil lamp used during Diwali.",
    "doomscrolling": "the habit of spending too long reading bad news online.",
    "trade-off": "a situation in which gaining one thing means losing another.",
    "hourly wage": "the amount of money paid for each hour of work.",
    "screen time": "time spent looking at a phone, computer, or television.",
    "new year": "the start of a new calendar year.",
    "migrant worker": "a person who moves to another country or region for work.",
    "implement": "to put a plan or system into action.",
    "promote": "to support or encourage something.",
    "improve": "to make something better.",
    "enable": "to make something possible.",
    "invest": "to put money or effort into something to get a benefit.",
    "worsen": "to make something worse.",
    "disable": "to stop something from working.",
    "fee": "money paid for a service.",
    "tolerance": "the willingness to accept differences in people or ideas.",
    "belonging": "the feeling of being accepted as part of a group.",
    "household income": "the total money earned by everyone living in a home.",
    "transaction": "an act of buying, selling, or sending money.",
    "migration": "the movement of people from one place to another.",
}

MANUAL_EXAMPLES = {
    "forgiveness": "She offered forgiveness after they talked honestly.",
    "equality": "The team works for equality at work and at home.",
    "autonomy": "Remote work gives employees more autonomy over their day.",
    "machine": "A machine can repeat a task, but it cannot feel empathy.",
    "pilot": "The pilot explained the delay to the passengers.",
    "inclusion": "Inclusion means everyone has a seat at the table.",
    "shelf life": "Check the shelf life before you buy fresh food.",
    "automation": "Automation can save time but may replace some jobs.",
    "algorithm": "The algorithm decides which posts appear in your feed.",
    "privacy": "Privacy matters when you share personal data online.",
    "empathy": "Empathy helps us understand another person's feelings.",
    "overtime": "She worked overtime to finish the project.",
    "trade-off": "There is a trade-off between price and quality.",
    "savings": "He used his savings to pay for the course.",
    "critical thinking": "Critical thinking helps you question what you read.",
    "personalization": "Personalization makes the lesson fit each learner.",
    "ethics": "Ethics should guide how companies use AI.",
    "accessibility": "Accessibility makes public spaces usable for everyone.",
    "assessment": "The teacher used assessment to check progress.",
    "curriculum": "The curriculum includes both theory and practice.",
    "mentorship": "Mentorship helped her grow in her new role.",
    "migrant worker": "The migrant worker sent money home every month.",
    "implement": "The school will implement the new policy next term.",
    "promote": "The campaign aims to promote healthier eating.",
    "improve": "Regular practice will improve your speaking.",
    "enable": "The grant will enable more students to join.",
    "invest": "They decided to invest in clean energy.",
    "worsen": "Poor sleep can worsen stress.",
    "disable": "You can disable notifications while you study.",
    "fee": "There is a small fee for the workshop.",
    "prejudice": "Prejudice can stop us from seeing people as individuals.",
    "euthanasia": "The debate about euthanasia raises difficult ethical questions.",
    "legislation": "New legislation may change the rules on data privacy.",
    "terminal": "Terminal illness can change a family's priorities.",
    "workload": "A heavy workload can leave students exhausted.",
    "well-being": "Sleep and exercise support your well-being.",
    "rote learning": "Rote learning helps with facts but not with deep understanding.",
    "counterproductive": "Studying all night can be counterproductive.",
    "bioethics": "Bioethics asks how far medicine should go.",
    "embryo": "The embryo develops in the first weeks of pregnancy.",
    "rent": "The rent is too high for a small flat.",
    "pedagogy": "Her pedagogy combines group work with clear feedback.",
    "tolerance": "Tolerance means accepting people whose views differ from your own.",
    "belonging": "A sense of belonging helps new students settle in.",
    "community": "The community meets every Saturday in the local hall.",
    "culture": "Food is a central part of every culture.",
    "identity": "Her identity is shaped by family, language, and culture.",
    "misunderstanding": "A misunderstanding can damage a friendship.",
    "migration": "Migration can bring both opportunities and loss.",
    "household income": "The household income covers rent, food, and school costs.",
    "transaction": "The transaction was completed in a few seconds.",
}

MANUAL_ANTONYMS = {
    "diversity": "uniformity", "independence": "dependence", "privacy": "exposure",
    "autonomy": "dependence", "freedom": "constraint", "happiness": "sadness",
    "altruism": "egoism", "acceptance": "rejection", "choice": "coercion",
    "carefree": "anxious", "convenience": "inconvenience", "artificial": "natural",
    "mandatory": "optional", "restorative": "exhausting", "mobility": "immobility",
    "income": "expenditure", "retirement": "employment", "disconnect": "connection",
    "anachronistic": "modern", "hungry": "satisfied", "audacity": "caution",
    "appreciation": "indifference", "empathy": "apathy", "vulnerability": "invulnerability",
    "loyalty": "betrayal", "compassion": "indifference", "trust": "distrust",
    "power": "weakness", "risk": "safety", "intimacy": "distance",
    "honesty": "deception", "control": "freedom", "heartbreak": "joy",
    "failure": "success", "passion": "apathy", "innovation": "tradition",
    "humility": "arrogance", "curiosity": "indifference", "attention": "distraction",
    "beauty": "ugliness", "wonder": "boredom", "stillness": "motion",
    "awareness": "ignorance", "nature": "technology", "creativity": "imitation",
    "originality": "imitation", "emotion": "reason", "human": "machine",
    "imagination": "reality", "safety": "danger", "simplicity": "complexity",
    "laughter": "tears", "adventure": "routine", "forgiveness": "resentment",
    "equality": "inequality", "discrimination": "fairness", "wealth": "poverty",
    "inclusion": "exclusion", "belonging": "isolation", "prejudice": "fairness",
    "identity": "anonymity", "tolerance": "intolerance", "community": "isolation",
    "health": "illness", "burnout": "recovery", "escape": "confinement",
    "rest": "work", "routine": "novelty", "wellbeing": "illness",
    "redundancy": "employment", "technology": "nature", "unemployment": "employment",
    "transition": "stability", "drama": "comedy", "suspense": "certainty",
    "misinformation": "truth", "addiction": "control", "algorithm": "intuition",
    "bias": "fairness", "transparency": "secrecy", "accountability": "impunity",
    "interaction": "isolation", "judgement": "impulse", "discipline": "indulgence",
    "motivation": "apathy", "stress": "calm", "balance": "imbalance",
    "equity": "inequality", "compliance": "resistance", "leisure": "work",
    "conflict": "harmony", "support": "neglect", "responsibility": "irresponsibility",
    "monopoly": "competition", "moderation": "excess", "overtime": "leisure",
    "savings": "debt", "flexibility": "rigidity", "security": "insecurity",
    "loneliness": "companionship", "care": "neglect", "relaxation": "stress",
    "recovery": "relapse", "weekend": "weekday", "friendship": "enmity",
    "celebration": "mourning", "light": "darkness", "tradition": "innovation",
    "ordinary": "extraordinary", "love": "hate", "learning": "ignorance",
    "resilience": "fragility", "decision": "indecision", "offline": "online",
}
API_CACHE = {}
if os.path.exists(CACHE):
    try:
        API_CACHE = json.load(open(CACHE, encoding="utf-8"))
    except (OSError, ValueError):
        API_CACHE = {}


def clean(value: str) -> str:
    text = html.unescape(re.sub(r"<[^>]+>", " ", value)).replace("\xa0", " ")
    return re.sub(r"\s+", " ", text).strip()


def sentence_case(value: str) -> str:
    value = re.sub(r"^[\s•★◆▪●\-–—]+", "", value).strip()
    value = re.sub(r"\s+([?.!,])", r"\1", value)
    if not value:
        return value
    value = value[0].upper() + value[1:]
    return value if value.endswith((".", "!", "?")) else value + "."


def wn_info(term: str):
    key = term.replace(" ", "_")
    synsets = []
    for pos in (wn.NOUN, wn.VERB, wn.ADJ, wn.ADV):
        synsets += wn.synsets(key, pos=pos)
    synsets += wn.synsets(key)
    seen = set()
    for synset in synsets:
        if synset.name() in seen:
            continue
        seen.add(synset.name())
        antonyms = []
        for lemma in synset.lemmas():
            for antonym in lemma.antonyms():
                value = antonym.name().replace("_", " ")
                if value not in antonyms:
                    antonyms.append(value)
        return {
            "definition": synset.definition(),
            "example": synset.examples()[0] if synset.examples() else "",
            "antonym": antonyms[0] if antonyms else "",
            "source": "wordnet",
        }
    return None


def api_info(term: str):
    if term in API_CACHE:
        return API_CACHE[term]
    url = "https://api.dictionaryapi.dev/api/v2/entries/en/" + urllib.parse.quote(term)
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    result = None
    for attempt in range(3):
        try:
            data = json.load(urllib.request.urlopen(request, timeout=12))
            entry = data[0]
            definition = ""
            example = ""
            antonyms = []
            for meaning in entry.get("meanings", []):
                antonyms += [x for x in meaning.get("antonyms", []) if x not in antonyms]
                for item in meaning.get("definitions", []):
                    definition = definition or item.get("definition", "")
                    example = example or item.get("example", "")
                    antonyms += [x for x in item.get("antonyms", []) if x not in antonyms]
                if definition:
                    break
            if definition:
                result = {
                    "definition": definition,
                    "example": example,
                    "antonym": antonyms[0] if antonyms else "",
                    "source": "dictionaryapi",
                }
            break
        except Exception as exc:  # noqa: BLE001 - network fallback
            if "429" in str(exc):
                time.sleep(2 + attempt * 2)
                continue
            break
    API_CACHE[term] = result
    time.sleep(0.15)
    return result


def lookup(term: str):
    key = term.lower()
    if key in MANUAL_DEFS:
        info = {
            "definition": MANUAL_DEFS[key],
            "example": "",
            "antonym": MANUAL_ANTONYMS.get(key, ""),
            "source": "manual",
        }
    else:
        info = wn_info(term) or api_info(term)
    if not info or not info.get("definition"):
        return None
    info = dict(info)
    info["antonym"] = info.get("antonym") or MANUAL_ANTONYMS.get(key, "")
    info["definition"] = sentence_case(info["definition"])
    return info


def page_text(source: str) -> str:
    body = re.sub(r"(?is)<(script|style).*?</\1>", " ", source)
    return re.sub(r"\s+", " ", clean(body))


BAD_EXAMPLE = (
    "Synonyms / antonyms", "Task", "Word Bank", "Tap a word", "COSYlanguages",
    "Home /", "Duration", "Languages", "Level", "← Back", "This session explores",
    "Part A", "Part B", "Complete the rule", "Interactive", "_____", "Side A",
    "Side B", "Hot Take", "A:", "B:",
)


def contains_term(sentence: str, term: str) -> bool:
    pattern = r"(?<![A-Za-z])" + re.escape(term) + r"(?![A-Za-z])"
    return bool(re.search(pattern, sentence, re.I))


def usable_sentence(sentence: str, term: str) -> bool:
    if not contains_term(sentence, term):
        return False
    if not 30 <= len(sentence) <= 240:
        return False
    if sentence.count(" ") < 4:
        return False
    return not any(marker in sentence for marker in BAD_EXAMPLE)


def page_sentence(term: str, source: str) -> str:
    round_text = clean(
        " ".join(re.findall(r'<div class="round-item-(?:main|personal)">(.*?)</div>', source, re.S))
    )
    for text in (round_text, page_text(source)):
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text)]
        matches = [s for s in sentences if usable_sentence(s, term)]
        if not matches:
            continue
        for sentence in matches:
            if not sentence.endswith("?"):
                return sentence_case(sentence)
        return sentence_case(matches[0])
    return ""


def strong_terms(source: str, base: str):
    mains = " ".join(re.findall(r'<div class="round-item-main">(.*?)</div>', source, re.S))
    terms = []
    for raw in re.findall(r"<strong>(.*?)</strong>", mains, re.S):
        term = clean(raw)
        low = term.lower()
        if not term or len(term) > 45 or low in BAD or low.startswith(PREFIX) or "≠" in term:
            continue
        if re.search(r"[.!?+:;]", term):
            continue
        if low != base.lower() and low not in [x.lower() for x in terms]:
            terms.append(term)
    return terms


def pos_terms(source: str, base: str, existing: set[str]):
    mains = " ".join(re.findall(r'<div class="round-item-main">(.*?)</div>', source, re.S))
    tagged = pos_tag(word_tokenize(clean(mains)))
    terms = []
    for word, pos in tagged:
        if pos not in ("NN", "NNS", "JJ", "JJR", "JJS"):
            continue
        if not re.fullmatch(r"[A-Za-z][A-Za-z\-]{2,24}", word):
            continue
        low = word.lower()
        if low in UI or low in BAD or low in existing:
            continue
        lemma = wn.morphy(low, wn.NOUN) or wn.morphy(low, wn.ADJ) or low
        if lemma in existing or lemma in terms or not wn_info(lemma):
            continue
        terms.append(lemma)
    return terms


def term_priority(term: str) -> int:
    synsets = wn.synsets(term.replace(" ", "_"))
    if not synsets:
        return 2
    return 0 if synsets[0].pos() in ("n", "a", "s") else 1


def ordered(terms):
    return sorted(terms, key=lambda term: (term_priority(term), terms.index(term)))


def title_term(term: str) -> str:
    return term if term.isupper() else term[:1].upper() + term[1:]


def build_page(path: str):
    source = open(path, encoding="utf-8").read()
    cards = re.findall(r'<div class="vocab-card">(.*?)\n</div>\n', source, re.S)
    if len(cards) != 1:
        return None
    card = cards[0]
    word = clean(re.search(r'<div class="vocab-word">(.*?)</div>', card, re.S).group(1))
    definition = clean(re.search(r'<div class="vocab-def">(.*?)</div>', card, re.S).group(1))
    example_match = re.search(r'<div class="vocab-example">(.*?)</div>', card, re.S)
    if not example_match:
        raise ValueError(f"vocab card has no example: {path}: {card[:300]!r}")
    example = clean(example_match.group(1))
    base = word.split("≠")[0].strip()

    strong = []
    for term in strong_terms(source, base):
        if term.lower() not in [x.lower() for x in strong]:
            strong.append(term)
    extra = [
        term for term in EXTRA.get(os.path.relpath(path, ROOT), [])
        if term.lower() not in [x.lower() for x in strong] and term.lower() != base.lower()
    ]
    pos = []
    if len(strong) + len(extra) < 9:
        pos = pos_terms(source, base, {x.lower() for x in strong + extra + [base]})
    candidates = ordered(strong) + ordered(extra) + ordered(pos)

    chosen = []
    for term in candidates:
        if len(chosen) >= 9:
            break
        info = lookup(term)
        if not info:
            continue
        example_text = (
            MANUAL_EXAMPLES.get(term.lower())
            or page_sentence(term, source)
            or info.get("example")
        )
        if not example_text:
            example_text = f"The group discussed {term} during this session."
        chosen.append({
            "term": term,
            "word": title_term(term) + (f" ≠ {title_term(info['antonym'])}" if info.get("antonym") else ""),
            "definition": info["definition"],
            "example": sentence_case(example_text),
        })

    vocabulary = [{
        "word": word,
        "definition": sentence_case(definition),
        "example": sentence_case(example),
    }] + chosen
    return {
        "source": os.path.relpath(path[:-5] + ".md", ROOT),
        "vocabulary": vocabulary,
    }, len(chosen)


def main() -> None:
    result = {}
    short = []
    for dirpath, _, files in os.walk(SESSIONS):
        family = os.path.relpath(dirpath, SESSIONS)
        if family not in FAMILIES:
            continue
        for filename in sorted(files):
            if not filename.endswith(".html"):
                continue
            path = os.path.join(dirpath, filename)
            built = build_page(path)
            if not built:
                continue
            page, count = built
            result[os.path.relpath(path, ROOT)] = page
            if count < 9:
                short.append((os.path.relpath(path, ROOT), count))
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as handle:
        json.dump(result, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    with open(CACHE, "w", encoding="utf-8") as handle:
        json.dump(API_CACHE, handle, ensure_ascii=False, indent=2)
    print(f"Wrote {len(result)} sessions to {OUTPUT}")
    if short:
        print(f"{len(short)} sessions still have fewer than nine new units:")
        for path, count in short:
            print(f"  {count}: {path}")


if __name__ == "__main__":
    main()
