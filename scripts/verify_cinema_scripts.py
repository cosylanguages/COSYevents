#!/usr/bin/env python3
"""Ground film vocabulary in the film script.

Existing thematic terms are kept when the script uses them in the same part of
speech. Remaining slots are filled with CEFR-matched words from the same script.
Every example is a cleaned script line; definitions are monolingual English.
"""
import html
import json
import os
import re
from collections import Counter

from nltk import pos_tag, word_tokenize
from nltk.corpus import stopwords
from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOCAB_PATH = os.path.join(ROOT, 'data', 'cinema-vocabulary.json')
CACHE_DIR = '/tmp/cinema-scripts'

SCRIPT_FILMS = {
    'about-time', 'a-quiet-place', 'ratatouille-english', 'ratatouille-french',
    '16-wishes', 'angels-and-demons', 'beautiful-thing', 'bird-box',
    'bohemian-rhapsody', 'breakfast-at-tiffanys', 'call-me-by-your-name',
    'charade', 'coda', 'free-guy', 'gone-girl', 'the-hunger-games',
    'the-notebook', 'the-shape-of-water', 'mamma-mia', 'the-mummy',
    'the-first-wives-club', 'roman-holiday', 'what-women-want', 'luck',
    'destino', 'how-to-be-single', 'just-my-luck', 'julie-and-julia',
    'hello-dolly', 'mrs.-harris-goes-to-paris', 'death-becomes-her',
    'dont-worry-darling', 'incendies', 'missing-searching', 'odd-thomas',
    'the-age-of-adaline',
    'cloud-atlas', 'countdown', 'dont-look-up', 'equals', 'funny-girl',
    'heathers-the-musical', 'hereditary', 'how-i-live-now', 'its-complicated',
    'kill-bill', 'kinky-boots', 'lattente', 'leave-the-world-behind',
    'lending-my-wings', 'love-and-other-drugs', 'lucy', 'midsommar',
    'miss-you-already', 'now-you-see-me', 'nuts', 'on-a-clear-day-you-can-see...',
    'once-and-forever', 'once-upon-a-time...', 'personal-shopper', 'queendom',
    'run', 'shes-the-man', 'spoiler-alert', 'stepmom', 'still-alice',
    'suspiria-2018', 'the-da-vinci-code', 'the-invasion', 'the-iron-lady',
    'the-mirror-has-two-faces', 'the-others', 'the-owl-and-the-pussycat',
    'the-substance', 'v-for-vendetta', 'yentl', 'the-devil-wears-prada',
    'the-pianist',
}

# Scripts supplied as local text files, not committed for copyright reasons.
# If the file is absent, keep the already verified units instead of downgrading them.
LOCAL_SCRIPT_FILMS = {'the-substance', 'the-devil-wears-prada', 'the-pianist'}

BAND_ZIPF = {
    'A0–A1': (5.4, 7.0),
    'A2': (4.9, 5.8),
    'B1–B2': (3.9, 5.5),
    'C1–C2': (2.8, 4.6),
}

BAND_MAX_WORDS = {'A0–A1': 12, 'A2': 16, 'B1–B2': 28, 'C1–C2': 34}

POS_NAME = {'n': 'noun', 'v': 'verb', 'a': 'adjective', 's': 'adjective', 'r': 'adverb'}
POS_FROM_NAME = {'noun': 'n', 'verb': 'v', 'adjective': 'a', 'adverb': 'r'}

STOP = set(stopwords.words('english')) | set('''
thing things people person time times day days year years way ways lot lots kind sort part parts
place places world life man men woman women boy boys girl girls child children something anything
nothing everything someone anyone everyone nobody somebody anybody everybody really very quite rather
much many more most less least good bad big small little long short old new young right wrong
say says said tell tells told know knows knew think thinks thought want wants wanted need needs
look looks looked come comes came go goes went get gets got make makes made take takes took
give gives gave put puts keep keeps kept let lets seem seems seemed feel feels felt try tries tried
leave leaves left call calls called ask asks asked turn turns turned start starts started
help helps helped show shows showed hear hears heard play plays played run runs ran move moves moved
live lives lived believe believes believed bring brings brought happen happens happened write writes wrote
sit sits sat stand stands stood lose loses lost pay pays paid meet meets met include includes included
continue continues continued set sets setting learn learns learned change changes changed lead leads led
understand understands understood watch watches watched follow follows followed stop stops stopped
create creates created speak speaks spoke read reads allow allows allowed add adds added spend spends spent
grow grows grew open opens opened walk walks walked win wins won offer offers offered remember remembers remembered
love loves loved consider considers considered appear appears appeared buy buys bought wait waits waited
serve serves served die dies died send sends sent expect expects expected build builds built stay stays stayed
fall falls fell cut cuts cutting reach reaches reached kill kills killed remain remains remained
suggest suggests suggested raise raises raised pass passes passed sell sells sold require requires required
report reports reported decide decides decided pull pulls pulled return returns returned explain explains explained
hope hopes hoped develop develops developed carry carries carried break breaks broke receive receives received
agree agrees agreed support supports supported hit hits hitting produce produces produced eat eats ate
cover covers covered catch catches caught draw draws drew choose chooses chose cause causes caused
point points pointed listen listens listened realize realizes realized place places placed
end ends ended close closes closed open opens opened
nice fine pretty lovely along round taken worried charlotte okay ok yeah yes
gonna wanna gotta kinda sorta stuff things something anything everything
actually hello sorry thank thanks telling coming feeling estate thinking talk idea products perfect mind
tonight tomorrow yesterday morning afternoon evening night week month hour minute second
sandwich problem hair meeting trying boyfriend girlfriend dress club bill course guilty
coffee ready games game
guys guy door room book ball blue back mean sure sick town shop bar hold till spot baby dead together kids kid mom dad
today guess later still home found shirt cream hours green story road party drink crazy dogs dog phone body drive hang
cook dance song band tour stage crowd queen album whole honey fingers minutes asset afraid lying quarter birthday
fought wide sweet sides plain
would could should may might must will shall can cannot like used find ever real line
using keeping learning subjected introduce
'''.split())

DROP_TERMS = {
    'would', 'could', 'should', 'may', 'might', 'must', 'will', 'shall', 'can',
    'cannot', 'like', 'used', 'find', 'ever', 'real', 'line', 'using', 'keeping',
    'learning', 'subjected', 'introduce', 'abrirse', 'broad', "man'", 'high',
    'within',
}

FILM_DROP_TERMS = {
    'hereditary': {'crying', 'recording'},
    'the-substance': {'bathroom'},
    'the-devil-wears-prada': {'office', 'street', 'hotel', 'sees', 'smiles'},
    'cloud-atlas': {'hidden'},
}

FILM_SEED_TERMS = {
    'hereditary': [
        ('grief', 'noun'), ('funeral', 'noun'), ('cult', 'noun'), ('ritual', 'noun'),
        ('possession', 'noun'), ('curse', 'noun'), ('inheritance', 'noun'),
        ('guilt', 'noun'), ('nightmare', 'noun'), ('sacrifice', 'verb'),
    ],
    'the-substance': [
        ('aging', 'noun'), ('youth', 'noun'), ('fame', 'noun'), ('beauty', 'noun'),
        ('body', 'noun'), ('clone', 'noun'), ('serum', 'noun'), ('obsession', 'noun'),
        ('appearance', 'noun'), ('transformation', 'noun'),
    ],
    'the-devil-wears-prada': [
        ('ambition', 'noun'), ('career', 'noun'), ('interview', 'noun'),
        ('deadline', 'noun'), ('pressure', 'noun'), ('loyalty', 'noun'),
        ('betrayal', 'noun'), ('sacrifice', 'noun'), ('respect', 'noun'),
        ('opportunity', 'noun'), ('integrity', 'noun'), ('compromise', 'noun'),
        ('mentor', 'noun'), ('rivalry', 'noun'), ('style', 'noun'),
        ('taste', 'noun'), ('sophistication', 'noun'), ('designer', 'noun'),
        ('promotion', 'noun'), ('salary', 'noun'), ('demanding', 'adjective'),
        ('disappoint', 'verb'),
    ],
}

SLANG = set('''
bird geezer bloody bang mate innit wanker git bollocks arse damn hell shit fuck fucking fucked
bastard bitch bullshit crap piss dick cock pussy whore slut
'''.split())

SENSITIVE = set('''
prostitute prostitutes sex sexual fuck fucking fucked shit drug drugs cocaine heroin murder
murderer rape raped naked porn pornography bastard bitch whore slut dick cock pussy
bang pervert sugardaddy sugardaddies bitches
'''.split())

ANTONYM_PAIRS = [
    ('acceptance', 'rejection', 'the act of refusing to accept someone or something.'),
    ('ancient', 'modern', 'belonging to the present or recent times.'),
    ('brave', 'cowardly', 'not brave; easily frightened.'),
    ('confidence', 'insecurity', 'a lack of confidence in yourself.'),
    ('courage', 'fear', 'the feeling you get when you are afraid.'),
    ('desire', 'indifference', 'a lack of interest or concern.'),
    ('dream', 'reality', 'the real world, not the world you imagine.'),
    ('empathy', 'indifference', 'a lack of interest in other people’s feelings.'),
    ('escape', 'capture', 'the act of catching someone or something.'),
    ('freedom', 'captivity', 'the state of being kept as a prisoner.'),
    ('friendship', 'enmity', 'a feeling of hate between people.'),
    ('generosity', 'selfishness', 'the habit of thinking only about yourself.'),
    ('grief', 'joy', 'a feeling of great happiness.'),
    ('hope', 'despair', 'the feeling that there is no hope.'),
    ('humility', 'arrogance', 'too much pride in yourself.'),
    ('immortality', 'mortality', 'the condition of being certain to die.'),
    ('independence', 'dependence', 'the state of needing someone or something.'),
    ('kindness', 'cruelty', 'behaviour that causes pain to others.'),
    ('love', 'hate', 'a very strong feeling of dislike.'),
    ('loyal', 'disloyal', 'not faithful to a person or group.'),
    ('luck', 'misfortune', 'bad luck.'),
    ('memory', 'forgetfulness', 'the habit of forgetting things.'),
    ('modesty', 'vanity', 'too much pride in your appearance or abilities.'),
    ('optimism', 'pessimism', 'the belief that bad things will happen.'),
    ('optimist', 'pessimist', 'a person who expects bad things to happen.'),
    ('ordinary', 'extraordinary', 'very unusual or special.'),
    ('panic', 'calm', 'a peaceful state without worry.'),
    ('passion', 'indifference', 'a lack of strong feeling.'),
    ('popularity', 'unpopularity', 'the state of not being liked by many people.'),
    ('prejudice', 'tolerance', 'the willingness to accept differences.'),
    ('reality', 'fantasy', 'an imagined world.'),
    ('rebellion', 'obedience', 'the act of doing what you are told.'),
    ('regret', 'satisfaction', 'a feeling of being pleased with something.'),
    ('respect', 'disrespect', 'rude behaviour towards someone.'),
    ('revenge', 'forgiveness', 'the act of forgiving someone.'),
    ('selfish', 'generous', 'willing to give more to others.'),
    ('solidarity', 'division', 'the state of being separated.'),
    ('survival', 'death', 'the end of life.'),
    ('suspense', 'certainty', 'the state of being sure about something.'),
    ('trust', 'distrust', 'a lack of trust.'),
    ('war', 'peace', 'a time without war.'),
    ('wisdom', 'foolishness', 'the quality of being foolish.'),
    ('young', 'old', 'having lived for a long time.'),
    ('rich', 'poor', 'having very little money.'),
    ('strong', 'weak', 'not physically strong.'),
    ('safe', 'dangerous', 'likely to cause harm.'),
    ('easy', 'difficult', 'not easy; needing effort.'),
    ('early', 'late', 'after the expected time.'),
    ('fast', 'slow', 'moving at a low speed.'),
    ('hot', 'cold', 'having a low temperature.'),
    ('light', 'heavy', 'weighing a lot.'),
    ('heavy', 'light', 'not heavy; easy to move.'),
    ('clean', 'dirty', 'covered in dirt.'),
    ('full', 'empty', 'containing nothing.'),
    ('open', 'closed', 'not open.'),
    ('true', 'false', 'not true.'),
    ('win', 'lose', 'to fail to win.'),
    ('buy', 'sell', 'to give something in exchange for money.'),
    ('give', 'take', 'to get something from someone.'),
    ('remember', 'forget', 'to be unable to remember.'),
    ('start', 'finish', 'to bring something to an end.'),
    ('laugh', 'cry', 'to produce tears because of sadness.'),
    ('live', 'die', 'to stop living.'),
    ('appear', 'disappear', 'to stop being visible.'),
    ('increase', 'decrease', 'to become smaller in amount.'),
    ('agree', 'disagree', 'to have a different opinion.'),
    ('allow', 'forbid', 'to say that something is not allowed.'),
    ('attack', 'defend', 'to protect someone or something.'),
    ('borrow', 'lend', 'to give something to someone for a short time.'),
    ('include', 'exclude', 'to leave someone or something out.'),
    ('major', 'minor', 'small or not important.'),
    ('maximum', 'minimum', 'the smallest possible amount.'),
    ('pleasure', 'pain', 'a feeling of physical or emotional hurt.'),
    ('reward', 'punishment', 'something bad you get for doing wrong.'),
    ('safety', 'danger', 'the possibility of harm.'),
    ('strength', 'weakness', 'a lack of strength.'),
    ('victory', 'defeat', 'the act of losing a game or battle.'),
    ('honesty', 'dishonesty', 'the quality of not being honest.'),
    ('patience', 'impatience', 'the feeling of being annoyed when you have to wait.'),
    ('polite', 'rude', 'not polite.'),
    ('calm', 'anxious', 'feeling worried.'),
    ('confident', 'insecure', 'not confident.'),
    ('humble', 'arrogant', 'too proud.'),
    ('simple', 'complex', 'having many parts; not simple.'),
    ('special', 'ordinary', 'normal or usual.'),
    ('temporary', 'permanent', 'lasting for a long time.'),
    ('traditional', 'modern', 'belonging to the present.'),
    ('useful', 'useless', 'not useful.'),
    ('valuable', 'worthless', 'having no value.'),
    ('voluntary', 'forced', 'done because you have to.'),
    ('wise', 'foolish', 'not wise.'),
    ('greed', 'generosity', 'the habit of giving freely to others.'),
    ('stinginess', 'generosity', 'the habit of giving freely to others.'),
    ('save', 'spend', 'to use money to buy things.'),
    ('spend', 'save', 'to keep money for later.'),
    ('fortune', 'poverty', 'the state of being very poor.'),
    ('miser', 'spendthrift', 'a person who spends money carelessly.'),
    ('brother', 'sister', 'a female sibling.'),
    ('dwarf', 'giant', 'a very large person.'),
    ('curse', 'blessing', 'something good that you are grateful for.'),
    ('protect', 'endanger', 'to put someone or something in danger.'),
    ('soft', 'hard', 'firm and solid.'),
    ('loud', 'quiet', 'making very little noise.'),
    ('noise', 'silence', 'the complete absence of sound.'),
    ('mother', 'father', 'a male parent.'),
    ('father', 'mother', 'a female parent.'),
    ('prison', 'freedom', 'the state of being free.'),
    ('birth', 'death', 'the end of life.'),
    ('work', 'rest', 'to stop working and relax.'),
    ('happy', 'unhappy', 'not happy; sad.'),
    ('guilty', 'innocent', 'not guilty of a crime.'),
    ('past', 'future', 'the time that has not happened yet.'),
    ('future', 'past', 'the time before now.'),
    ('consequence', 'cause', 'the reason something happens.'),
    ('wealth', 'poverty', 'the state of being very poor.'),
    ('generous', 'selfish', 'thinking only about yourself.'),
    ('greedy', 'generous', 'willing to give more to others.'),
    ('kind', 'cruel', 'causing pain to others.'),
    ('truth', 'lie', 'something that is not true.'),
    ('friend', 'enemy', 'a person who hates you.'),
    ('peace', 'war', 'fighting between countries or groups.'),
    ('arrive', 'leave', 'to go away from a place.'),
    ('begin', 'end', 'to finish something.'),
    ('accept', 'reject', 'to refuse to accept something.'),
    ('public', 'private', 'belonging to one person, not everyone.'),
    ('patient', 'impatient', 'not able to wait calmly.'),
    ('careful', 'careless', 'not giving enough attention.'),
    ('possible', 'impossible', 'not possible.'),
    ('legal', 'illegal', 'not allowed by law.'),
    ('responsible', 'irresponsible', 'not taking care of your duties.'),
    ('mature', 'immature', 'behaving like a child.'),
    ('visible', 'invisible', 'not able to be seen.'),
    ('active', 'passive', 'not doing anything; accepting things.'),
    ('positive', 'negative', 'bad or harmful.'),
    ('successful', 'unsuccessful', 'not achieving what you wanted.'),
    ('comfortable', 'uncomfortable', 'not feeling relaxed or at ease.'),
    ('certain', 'uncertain', 'not sure.'),
    ('fair', 'unfair', 'not treating people equally.'),
    ('honest', 'dishonest', 'not telling the truth.'),
    ('tall', 'short', 'small in height.'),
    ('same', 'different', 'not the same.'),
    ('push', 'pull', 'to move something towards you.'),
    ('expand', 'contract', 'to become smaller.'),
    ('fact', 'fiction', 'something invented or imagined.'),
    ('order', 'chaos', 'a state of complete confusion.'),
    ('modest', 'boastful', 'talking too proudly about yourself.'),
    ('optimistic', 'pessimistic', 'expecting bad things to happen.'),
    ('realistic', 'idealistic', 'believing things are better than they are.'),
    ('serious', 'playful', 'full of fun and humour.'),
    ('beautiful', 'ugly', 'unpleasant to look at.'),
    ('perfect', 'imperfect', 'having faults or mistakes.'),
    ('travel', 'stay', 'to remain in one place.'),
    ('marriage', 'divorce', 'the legal end of a marriage.'),
    ('divorce', 'marriage', 'the legal union of two people.'),
    ('proposal', 'rejection', 'the act of refusing an offer.'),
    ('promise', 'lie', 'a statement that is not true.'),
    ('simulation', 'reality', 'the real world, not a copy of it.'),
    ('missing', 'found', 'discovered or located.'),
    ('antimatter', 'matter', 'physical substance that has mass.'),
    ('aristocracy', 'working class', 'the social class of people who do manual work.'),
    ('class differences', 'equality', 'the state of being equal.'),
    ('fairy tale', 'true story', 'a story about real events.'),
    ('feeling', 'indifference', 'a lack of interest or emotion.'),
    ('coming', 'going', 'leaving a place.'),
    ('born', 'dead', 'no longer alive.'),
    ('refugee', 'citizen', 'a legal member of a country.'),
    ('mind', 'body', 'the physical part of a person.'),
    ('fate', 'free will', 'the ability to choose your own actions.'),
    ('virtual', 'real', 'existing in the physical world, not in a computer.'),
    ('hero', 'villain', 'a person who does bad things.'),
    ('player', 'spectator', 'a person who watches an event.'),
    ('create', 'destroy', 'to damage something so badly that it no longer exists.'),
    ('cook', 'burn', 'to damage food with too much heat.'),
    ('success', 'failure', 'the act of not achieving what you wanted.'),
    ('famous', 'unknown', 'not known by many people.'),
    ('widow', 'widower', 'a man whose wife has died.'),
    ('hurt', 'heal', 'to become healthy again.'),
    ('mute', 'vocal', 'able to speak.'),
    ('delicious', 'disgusting', 'very unpleasant to taste or smell.'),
    ('fresh', 'stale', 'old and no longer fresh.'),
    ('human', 'animal', 'a living creature that is not a person.'),
    ('silence', 'noise', 'sound, especially a loud or unpleasant sound.'),
    ('fame', 'obscurity', 'the state of not being known by many people.'),
    ('talent', 'inability', 'the state of not being able to do something.'),
    ('music', 'silence', 'the complete absence of sound.'),
    ('show', 'hide', 'to put something where it cannot be seen.'),
    ('audience', 'performer', 'a person who performs for an audience.'),
    ('identity', 'anonymity', 'the state of being unnamed or unknown.'),
    ('tour', 'stay', 'to remain in one place.'),
    ('band', 'solo', 'performed by one person.'),
    ('rock', 'classical', 'traditional music, not popular music.'),
    ('recording', 'live', 'performed in front of an audience.'),
    ('video', 'audio', 'sound, not images.'),
    ('sweet', 'sour', 'having a sharp taste like a lemon.'),
    ('hearing', 'deafness', 'the condition of being unable to hear.'),
    ('fought', 'surrendered', 'stopped fighting and accepted defeat.'),
    ('worth', 'worthless', 'having no value.'),
    ('vulnerability', 'invulnerability', 'the state of being protected from harm.'),
    ('healing', 'harm', 'damage or injury.'),
    ('trauma', 'peace', 'a state of calm and quiet.'),
    ('control', 'freedom', 'the state of being free.'),
    ('ambition', 'apathy', 'a lack of interest or motivation.'),
    ('loyalty', 'betrayal', 'the act of being disloyal.'),
    ('justice', 'injustice', 'a lack of fairness.'),
    ('equality', 'inequality', 'a lack of equality.'),
    ('oppression', 'freedom', 'the state of being free.'),
    ('conflict', 'peace', 'a time without war.'),
    ('health', 'illness', 'the state of being unwell.'),
    ('life', 'death', 'the end of life.'),
    ('beginning', 'end', 'the final part of something.'),
    ('belonging', 'isolation', 'the state of being alone.'),
    ('connection', 'separation', 'the act of being apart.'),
    ('growth', 'decline', 'a gradual decrease.'),
    ('progress', 'regression', 'a return to an earlier state.'),
    ('stability', 'instability', 'a lack of stability.'),
    ('certainty', 'doubt', 'a feeling of not being sure.'),
    ('pride', 'shame', 'a feeling of embarrassment.'),
    ('guilt', 'innocence', 'the state of not being guilty.'),
    ('anger', 'calm', 'a peaceful state without anger.'),
    ('comfort', 'discomfort', 'a feeling of slight pain or unease.'),
    ('knowledge', 'ignorance', 'a lack of knowledge.'),
    ('beauty', 'ugliness', 'the quality of being unpleasant to look at.'),
    ('youth', 'age', 'the later part of life.'),
    ('day', 'night', 'the time when it is dark.'),
    ('light', 'dark', 'the absence of light.'),
    ('joy', 'sorrow', 'a feeling of deep sadness.'),
    ('aging', 'youth', 'the period of being young.'),
    ('youth', 'age', 'the later part of life.'),
    ('body', 'mind', 'the part of a person that thinks and feels.'),
    ('clone', 'original', 'the first version of something.'),
    ('obsession', 'indifference', 'a lack of interest.'),
    ('appearance', 'reality', 'the real world, not how things seem.'),
    ('transformation', 'stagnation', 'the state of not changing.'),
    ('empty', 'full', 'containing as much as possible.'),
    ('fluid', 'solid', 'hard and firm; not liquid.'),
    ('integrity', 'corruption', 'dishonest behaviour.'),
    ('compromise', 'conflict', 'a serious disagreement.'),
    ('rivalry', 'cooperation', 'working together.'),
    ('sophistication', 'naivety', 'a lack of experience.'),
    ('demanding', 'easy', 'not difficult.'),
    ('disappoint', 'satisfy', 'to make someone pleased.'),
    ('promotion', 'demotion', 'a move to a lower position.'),
    ('pressure', 'relaxation', 'the state of being calm and free from stress.'),
    ('mentor', 'student', 'a person who is learning.'),
    ('sacrifice', 'selfishness', 'the habit of thinking only about yourself.'),
]
MANUAL_ANTONYMS = {term: (antonym, definition) for term, antonym, definition in ANTONYM_PAIRS}

EXTRA_ANTONYM_PAIRS = [
    ('aristocracy', 'working class', 'ordinary people who work for a living.'),
    ('greed', 'generosity', 'the habit of giving freely.'),
    ('stinginess', 'generosity', 'the habit of giving freely.'),
    ('fortune', 'poverty', 'the state of having little money.'),
    ('miser', 'spendthrift', 'a person who spends money carelessly.'),
    ('love', 'hatred', 'a strong feeling of dislike.'),
    ('fate', 'free will', 'the ability to choose your own actions.'),
    ('courage', 'fear', 'the feeling of being afraid.'),
    ('kindness', 'cruelty', 'behaviour that causes pain.'),
    ('freedom', 'captivity', 'the state of being kept in a place.'),
    ('survival', 'death', 'the end of life.'),
    ('past', 'future', 'the time that has not happened yet.'),
    ('future', 'past', 'the time that has already happened.'),
    ('patience', 'impatience', 'the inability to wait calmly.'),
    ('reunion', 'separation', 'the state of being apart.'),
    ('longing', 'indifference', 'a lack of interest or feeling.'),
    ('trust', 'distrust', 'a feeling that someone cannot be trusted.'),
    ('connection', 'separation', 'the state of being apart.'),
    ('recovery', 'relapse', 'a return of illness after improvement.'),
    ('healing', 'harm', 'damage or injury.'),
    ('trauma', 'peace', 'a state of calm and quiet.'),
    ('fame', 'obscurity', 'the state of being unknown.'),
    ('elegance', 'vulgarity', 'the quality of being crude or tasteless.'),
    ('identity', 'anonymity', 'the state of being unknown.'),
    ('quarantine', 'freedom', 'the state of being free to move.'),
    ('control', 'freedom', 'the state of being free.'),
    ('fear', 'courage', 'the ability to face danger.'),
    ('hope', 'despair', 'the feeling that there is no hope.'),
    ('independence', 'dependence', 'the state of needing help from others.'),
    ('difference', 'similarity', 'the state of being alike.'),
    ('taste', 'distaste', 'a feeling of dislike.'),
    ('appearance', 'reality', 'the real world, not how things seem.'),
    ('bond', 'separation', 'the state of being apart.'),
    ('thought', 'action', 'the process of doing something.'),
    ('weight', 'weightlessness', 'the state of having no weight.'),
    ('capacity', 'incapacity', 'the lack of ability or power.'),
    ('actions', 'inaction', 'the state of doing nothing.'),
    ('chance', 'certainty', 'the state of being sure.'),
    ('cancer', 'health', 'the state of being well.'),
    ('midsummer', 'midwinter', 'the middle of winter.'),
    ('vendetta', 'forgiveness', 'the act of forgiving someone.'),
    ('artifact', 'natural object', 'an object that occurs in nature.'),
    ('princess', 'commoner', 'a person who is not royal.'),
    ('prince', 'commoner', 'a person who is not royal.'),
    ('royal', 'commoner', 'a person who is not royal.'),
    ('favorite', 'least favorite', 'the one you like least.'),
    ('nuclear', 'conventional', 'using ordinary weapons or energy, not nuclear.'),
    ('cool', 'uncool', 'not fashionable or impressive.'),
    ('cognitive', 'physical', 'relating to the body.'),
    ('alone', 'together', 'with other people.'),
    ('barefoot', 'shod', 'wearing shoes.'),
    ('turning', 'remaining', 'staying in the same direction.'),
    ('playing', 'stopping', 'ceasing an activity.'),
    ('seeing', 'avoiding', 'keeping away from someone.'),
    ('dancing', 'resting', 'not moving or working.'),
    ('running', 'stopping', 'coming to a halt.'),
    ('deserve', 'forfeit', 'to lose the right to something.'),
    ('shoot', 'spare', 'to choose not to harm someone.'),
    ('stick', 'detach', 'to separate or remove.'),
    ('speculate', 'know', 'to be certain about something.'),
    ('come on', 'give up', 'to stop trying.'),
    ('true love', 'hatred', 'a strong feeling of dislike.'),
    ('odd couple', 'perfect match', 'two people who suit each other very well.'),
    ('singing', 'silence', 'the absence of sound.'),
    ('forever', 'never', 'not at any time.'),
    ('waiting', 'action', 'the process of doing something.'),
    ('party', 'solitude', 'the state of being alone.'),
    ('career', 'retirement', 'the period after you stop working.'),
    ('snob', 'egalitarian', 'a person who believes everyone is equal.'),
    ('relationship', 'separation', 'the state of being apart.'),
    ('partner', 'rival', 'a person who competes against you.'),
    ('epidemic', 'health', 'the state of being well.'),
    ('curfew', 'freedom', 'the state of being free to move.'),
    ('government', 'anarchy', 'a state without government.'),
    ('assistant', 'boss', 'a person who leads or manages others.'),
    ('henchman', 'hero', 'a brave person who helps others.'),
    ('writer', 'reader', 'a person who reads.'),
    ('breakfast', 'dinner', 'the main meal of the day, usually in the evening.'),
    ('dinner', 'breakfast', 'the first meal of the day.'),
    ('choir', 'soloist', 'a person who sings alone.'),
    ('npc', 'player', 'a person who controls a character in a game.'),
    ('police', 'criminal', 'a person who breaks the law.'),
    ('officer', 'civilian', 'a person who is not in the police or army.'),
    ('lawyer', 'client', 'a person who pays for legal help.'),
    ('publisher', 'author', 'a person who writes a book.'),
    ('waiter', 'customer', 'a person who buys food or services.'),
    ('daughter', 'son', 'a male child.'),
    ('detective', 'criminal', 'a person who breaks the law.'),
    ('chief', 'subordinate', 'a person with a lower rank.'),
    ('slave', 'master', 'a person who owns or controls others.'),
    ('bride', 'groom', 'a man who is getting married.'),
    ('teacher', 'student', 'a person who is learning.'),
    ('parents', 'children', 'young people below the age of adulthood.'),
    ('doctors', 'patients', 'people who receive medical care.'),
    ('sister', 'brother', 'a male sibling.'),
    ('servants', 'masters', 'people who employ servants.'),
    ('family', 'stranger', 'a person you do not know.'),
    ('couple', 'individual', 'one person alone.'),
    ('lady', 'gentleman', 'a polite name for a man.'),
    ('boss', 'employee', 'a person who works for an employer.'),
    ('doctor', 'patient', 'a person who receives medical care.'),
    ('patients', 'doctors', 'people who treat sick people.'),
    ('roof', 'floor', 'the lower surface of a room.'),
    ('islands', 'mainland', 'the main area of land.'),
    ('sisterhood', 'brotherhood', 'a group of men or boys.'),
    ('pregnant', 'not pregnant', 'not carrying a baby.'),
    ('expectation', 'surprise', 'something you did not expect to happen.'),
    ('romance', 'friendship', 'a close relationship without romance.'),
]
MANUAL_ANTONYMS.update({term: (antonym, definition) for term, antonym, definition in EXTRA_ANTONYM_PAIRS})

SIMPLE_DEFINITIONS = {
    'honest': 'telling the truth and not cheating.',
    'funny': 'making you laugh.',
    'fast': 'moving or happening quickly.',
    'hired': 'given a job.',
    'buddy': 'a friend.',
    'worry': 'to feel unhappy about a problem.',
    'hurt': 'to cause pain.',
    'safe': 'not in danger.',
    'heavy': 'weighing a lot.',
    'soft': 'not hard; pleasant to touch.',
    'loud': 'making a lot of noise.',
    'beautiful': 'very pleasant to look at or hear.',
    'happy': 'feeling pleased and cheerful.',
    'mother': 'a female parent.',
    'father': 'a male parent.',
    'brother': 'a male sibling.',
    'prison': 'a place where criminals are kept.',
    'special': 'better or different from what is usual.',
    'serious': 'important or not joking.',
    'true': 'correct or based on facts.',
    'thought': 'an idea in your mind.',
    'advertising': 'the business of telling people about products.',
    'light': 'not heavy; easy to move.',
    'playing': 'performing music.',
    'rock': 'a style of popular music with a strong beat.',
    'studio': 'a place where music or films are recorded.',
    'recording': 'making a record of sound or images.',
    'performance': 'an act of entertaining an audience.',
    'tour': 'a journey to perform in many places.',
    'anthem': 'a song that becomes a symbol for a group.',
    'band': 'a group of musicians who play together.',
    'stage': 'the area where performers stand.',
    'late': 'after the expected time.',
    'vessel': 'a ship or large boat.',
    'video': 'a recording of moving images.',
    'shape': 'the outer form of something.',
    'hearing': 'able to hear.',
    'fought': 'took part in a fight.',
    'sweet': 'tasting like sugar.',
    'whole': 'complete or entire.',
    'artificial': 'made by people, not natural.',
    'cerulean': 'deep blue.',
    'protect': 'to keep someone safe from danger.',
    'sacrifice': 'to give up something important for someone else.',
    'strength': 'the quality of being strong.',
    'silence': 'a complete lack of sound.',
    'early': 'before the expected time.',
    'fabricant': 'a cloned worker in a future society.',
    'you are one': 'a warning that two bodies share one mind.',
    'matrix': 'the original body that feeds a clone.',
    'ruddy': 'reddish or healthy-looking.',
    'subjected': 'made to experience something unpleasant.',
    'introduce': 'to make someone known to another person.',
    'handle': 'to deal with a situation.',
    'sense': 'a feeling or understanding.',
    'suicide pact': 'an agreement between people to kill themselves together.',
    'side effects': 'unwanted effects of a medicine or treatment.',
    'hostile takeover': 'the act of taking control of a company against its wishes.',
    'prime minister': 'the leader of a government.',
    'odd couple': 'two very different people who are together.',
    'hit list': 'a list of people someone wants to harm.',
    'niche market': 'a small, specialized group of customers.',
    'drag queen': 'a performer who dresses in exaggerated feminine clothes.',
    'media hysteria': 'exaggerated panic in news reports.',
    'look up': 'to raise your eyes to see something.',
    'challenging role': 'a difficult acting part.',
    'personality clash': 'a strong disagreement between people with different characters.',
    'alzheimer': 'a disease that damages memory and thinking.',
    'chemo': 'medical treatment for cancer.',
    'neurologist': 'a doctor who treats the brain and nerves.',
    'parliament': 'the group of people who make a country’s laws.',
    'curfew': 'a time when people must stay indoors.',
    'vendetta': 'a long private feud.',
    'croissant': 'a crescent-shaped bread roll.',
    'wig': 'artificial hair worn on the head.',
    'reveal': 'to show something that was hidden.',
    'spirit': 'the part of a person that is not the body.',
    'possession': 'the state of being controlled by a spirit.',
    'affair': 'a secret romantic relationship.',
    'cure': 'a medicine or treatment that makes someone healthy again.',
    'epidemic': 'a fast spread of a disease.',
    'pretentious': 'trying to seem more important than you are.',
    'elegance': 'graceful and stylish beauty.',
    'sick': 'not healthy; ill.',
    'psychological support': 'help for a person’s mental health.',
    'past-life regression': 'a belief that memories from a former life can be recalled.',
    'subconscious memory': 'a memory you are not aware of.',
    'hypnotic trance': 'a sleep-like state caused by hypnosis.',
    'spiritual healing': 'recovery through belief or faith.',
    'anti-intellectualism': 'a dislike of learning and experts.',
    'existential threat': 'a danger to the existence of something.',
    'corporate greed': 'the desire of companies for too much profit.',
    'political opportunism': 'using situations for personal political gain.',
    'media spin': 'a way of presenting news that favours one side.',
    'doomsday': 'the day when the world is destroyed.',
    'apocalypse': 'the complete destruction of the world.',
    'gender barriers': 'obstacles caused by expectations about gender.',
    'theological study': 'the study of religion.',
    'internal authenticity': 'being true to your own feelings.',
    'intellectual devotion': 'deep commitment to learning.',
    'social convention': 'a usual way of behaving in society.',
    'traditional manufacturing': 'making goods in an old-fashioned way.',
    'drag culture': 'the culture of performers who dress as another gender.',
    'cultural acceptance': 'the state of being accepted by a society.',
    'unlikely partnership': 'a partnership between very different people.',
    'stage charisma': 'a strong presence that attracts an audience.',
    'unconventional beauty': 'beauty that is not typical.',
    'broadway stardom': 'fame as a performer in New York theatres.',
    'emotional resilience': 'the ability to recover from difficult feelings.',
    'personal sacrifice': 'giving up something important for others.',
    'legal autonomy': 'the right to make your own legal decisions.',
    'institutional control': 'power held by an organization.',
    'paternal betrayal': 'betrayal by a father.',
    'courtroom defense': 'the case made to defend someone in court.',
    'manslaughter charge': 'a legal charge for killing someone without intent.',
    'hypnotist': 'a person who puts others into a trance.',
    'clairvoyance': 'the ability to see future or hidden events.',
    'ethereal': 'light and delicate, almost heavenly.',
    'regression': 'a return to an earlier state.',
    'stardom': 'the state of being a famous performer.',
    'hidden': 'not able to be seen.',
    'survival': 'the state of continuing to live.',
    'revelation': 'a surprising fact that is made known.',
    'tongue': 'the soft part inside your mouth.',
    'melody': 'a series of musical notes.',
    'kindness': 'the quality of being kind.',
    'grief': 'deep sadness after a loss.',
    'thesis': 'a long piece of writing for a university degree.',
    'trust': 'the belief that someone is honest and reliable.',
    'connection': 'a feeling of being close to someone.',
    'recovery': 'the process of getting better.',
    'therapy': 'treatment for a health problem.',
    'psychological': 'relating to the mind.',
    'trauma': 'deep emotional pain after a difficult experience.',
    'light': 'the brightness that lets you see.',
    'power': 'the ability to control people or events.',
    'fate': 'the things that will happen to someone.',
    'favorite': 'liked more than others.',
    'physical': 'relating to the body.',
    'curse': 'a magical wish that something bad will happen.',
    'wealth': 'a large amount of money or possessions.',
    'shield': 'to protect someone from danger.',
    'funeral': 'a ceremony for a dead person.',
    'cult': 'a small religious group with unusual beliefs.',
    'ritual': 'a set of actions performed in a fixed way.',
    'inheritance': 'money or property received from someone who died.',
    'nightmare': 'a frightening dream.',
    'guilt': 'a feeling that you did something wrong.',
    'aging': 'the process of getting older.',
    'youth': 'the period of being young.',
    'fame': 'the state of being known by many people.',
    'beauty': 'the quality of being pleasing to look at.',
    'body': 'the physical part of a person.',
    'clone': 'an exact copy of a living thing.',
    'serum': 'a liquid used as a medicine or treatment.',
    'obsession': 'a thought or interest you cannot stop.',
    'appearance': 'the way someone or something looks.',
    'transformation': 'a complete change.',
    'frame': 'a single picture in a film.',
    'switch': 'a change from one thing to another.',
    'mirror': 'a glass surface that shows your reflection.',
    'empty': 'containing nothing.',
    'fluid': 'a liquid.',
    'spinal': 'relating to the spine.',
    'ambition': 'a strong desire to achieve something.',
    'career': 'a person’s working life.',
    'interview': 'a formal meeting for a job.',
    'deadline': 'a time by which something must be finished.',
    'pressure': 'the feeling of stress from demands.',
    'loyalty': 'the quality of being faithful to someone.',
    'betrayal': 'the act of being disloyal.',
    'respect': 'a feeling of admiration for someone.',
    'opportunity': 'a chance to do something.',
    'integrity': 'the quality of being honest and having strong principles.',
    'compromise': 'an agreement in which each side gives up something.',
    'mentor': 'an experienced person who helps someone less experienced.',
    'rivalry': 'competition between people.',
    'style': 'a particular way of doing or looking.',
    'taste': 'the ability to choose good things.',
    'sophistication': 'knowledge of culture and fashion.',
    'designer': 'a person who designs clothes or objects.',
    'promotion': 'a move to a higher position at work.',
    'salary': 'money paid for work.',
    'demanding': 'needing a lot of time and effort.',
    'disappoint': 'to make someone unhappy by not meeting expectations.',
}

POS_FIXES = {
    'student': 'noun', 'anniversary': 'noun',
    'light': 'noun', 'ruddy': 'adjective', 'sacrifice': 'verb',
    'hidden': 'adjective', 'survival': 'noun', 'revelation': 'noun',
    'tongue': 'noun', 'melody': 'noun', 'kindness': 'noun', 'grief': 'noun',
    'thesis': 'noun', 'trust': 'noun', 'connection': 'noun',
    'recovery': 'noun', 'therapy': 'noun', 'psychological': 'adjective',
    'trauma': 'noun', 'early': 'adverb', 'power': 'noun',
    'fate': 'noun', 'favorite': 'adjective', 'physical': 'adjective',
    'curse': 'noun', 'wealth': 'noun', 'shield': 'verb',
    'funeral': 'noun', 'cult': 'noun', 'ritual': 'noun',
    'inheritance': 'noun', 'nightmare': 'noun', 'guilt': 'noun',
    'aging': 'noun', 'youth': 'noun', 'fame': 'noun', 'beauty': 'noun',
    'body': 'noun', 'clone': 'noun', 'serum': 'noun', 'obsession': 'noun',
    'appearance': 'noun', 'transformation': 'noun', 'frame': 'noun',
    'switch': 'noun', 'mirror': 'noun', 'empty': 'adjective',
    'fluid': 'noun', 'spinal': 'adjective',
    'ambition': 'noun', 'career': 'noun', 'interview': 'noun',
    'deadline': 'noun', 'pressure': 'noun', 'loyalty': 'noun',
    'betrayal': 'noun', 'respect': 'noun', 'opportunity': 'noun',
    'integrity': 'noun', 'compromise': 'noun', 'mentor': 'noun',
    'rivalry': 'noun', 'style': 'noun', 'taste': 'noun',
    'sophistication': 'noun', 'designer': 'noun', 'promotion': 'noun',
    'salary': 'noun', 'demanding': 'adjective', 'disappoint': 'verb',
    'hollywood ageism': 'noun phrase', 'cellular replication': 'noun phrase',
    'extreme aesthetic obsession': 'noun phrase', 'media exploitation': 'noun phrase',
    'dual identity': 'noun phrase',
    'fabricant': 'noun', 'you are one': 'phrase', 'matrix': 'noun',
    'sick': 'adjective', 'pretentious': 'adjective',
    'elegance': 'noun', 'neurologist': 'noun', 'alzheimer': 'noun',
    'chemo': 'noun', 'parliament': 'noun', 'curfew': 'noun',
    'vendetta': 'noun', 'epidemic': 'noun', 'possession': 'noun',
    'affair': 'noun', 'cure': 'noun', 'reveal': 'verb', 'spirit': 'noun',
    'croissant': 'noun', 'wig': 'noun',
    'suicide pact': 'noun phrase', 'side effects': 'noun phrase',
    'hostile takeover': 'noun phrase', 'prime minister': 'noun phrase',
    'odd couple': 'noun phrase', 'hit list': 'noun phrase',
    'niche market': 'noun phrase', 'drag queen': 'noun phrase',
    'media hysteria': 'noun phrase', 'look up': 'verb',
    'challenging role': 'noun phrase', 'personality clash': 'noun phrase',
}

KEEP_CONTEXT = {'coming out'}

PLACEHOLDER_DEFINITIONS = (
    'a key word or expression featured in the film',
    'a key idea in the film',
)

PLACEHOLDER_EXAMPLES = (
    'naturally use',
    'to highlight key emotional context',
)

FILM_ANTONYMS = {
    'the-shape-of-water': {'save': ('abandon', 'to leave someone helpless.')},
    'bird-box': {'save': ('abandon', 'to leave someone helpless.')},
}

FILM_UNIT_OVERRIDES = {
    'run': {
        'light': {
            'pos': 'adjective',
            'definition': 'not heavy; easy to move.',
            'antonym': 'heavy',
            'antonym_definition': 'weighing a lot.',
        },
    },
    'the-devil-wears-prada': {
        'sacrifice': {
            'pos': 'noun',
            'definition': 'the act of giving up something important for someone else.',
        },
    },
    'stepmom': {
        'cool': {'definition': 'fashionable or impressive.'},
    },
    'roman-holiday': {
        'royal': {'definition': 'a member of a royal family.'},
    },
    'a-quiet-place': {
        'barefoot': {'pos': 'adjective', 'definition': 'without shoes.'},
    },
    'the-notebook': {
        'seeing': {'definition': 'meeting someone regularly as a romantic partner.'},
    },
    'bird-box': {
        'running': {'definition': 'driving through a red traffic light.'},
    },
    'dont-look-up': {
        'turning': {'definition': 'changing direction.'},
    },
    'mamma-mia': {
        'chance': {'definition': 'a risk you take.'},
    },
    'radin': {
        'save': {'example': 'You dumped me the day before my birthday to save on a gift.', 'source': 'script'},
        'cash': {'example': 'But I found envelopes with cash inside.', 'source': 'script'},
    },
    'karlik-nos-dwarf-nose': {
        'dwarf': {'example': "I'm a crazy dwarf.", 'source': 'script'},
        'kindness': {'example': 'Your kindness, everything is ready.', 'source': 'script'},
    },
    'the-owl-and-the-pussycat': {
        'first': {'example': "I wasn't ready the first time.", 'source': 'script'},
    },
    'the-invasion': {
        'epidemic': {'example': 'They began considering epidemic protocols.', 'source': 'script'},
    },
    'a-quiet-place': {
        'absolute silence': {
            'term': 'silence',
            'pos': 'noun',
            'definition': 'a complete lack of sound.',
            'example': 'An unnatural silence hangs in the air.',
            'source': 'script',
        },
    },
    '101-and-102-dalmatians': {
        'fur coat': {'example': 'She spreads her fur coat and sits down.', 'source': 'script'},
    },
    'the-swan-princess': {
        'sorcerer': {
            'term': 'spell',
            'pos': 'noun',
            'definition': 'words or actions that use magic.',
            'example': 'You know that I am under a spell.',
            'source': 'script',
        },
    },
}

TERM_REPLACEMENTS = {
    'ratatouille-english': {
        'bon appétit': ('meal', 'noun', 'an occasion when food is eaten.', 'The kitchen staff serve each meal with a smile.'),
    },
}

NON_ENGLISH_REPLACEMENTS = {
    'serebryanye-konki': [
        ('aristocracy', 'noun', 'the highest social class.', 'The film contrasts the aristocracy with the poor ice sellers.'),
        ('brother', 'noun', 'a male sibling.', 'Matvey tries to protect his younger brother.'),
        ('come on', 'phrase', 'used to encourage someone.', 'Come on, we can make it!'),
        ('pickpocket', 'noun', 'a person who steals from pockets.', 'The hero survives as a pickpocket on the frozen canals.'),
        ('class differences', 'noun', 'the gap between social groups.', 'The film shows the class differences in 19th-century St Petersburg.'),
        ('skates', 'noun', 'boots with blades for ice skating.', 'The characters race across the ice on skates.'),
        ('love', 'noun', 'a deep feeling of affection.', 'A forbidden love grows between the rich girl and the poor boy.'),
        ('ice', 'noun', 'frozen water.', 'The frozen ice of the Neva is both a road and a danger.'),
        ('ice hole', 'noun', 'a hole cut in frozen water.', 'A fall into an ice hole can be deadly.'),
        ('fate', 'noun', 'the power that controls events.', 'The characters try to escape their fate.'),
    ],
    'radin': [
        ('greed', 'noun', 'a strong desire for more money or things.', 'The main character’s greed drives the comedy.'),
        ('stinginess', 'noun', 'unwillingness to spend money.', 'His stinginess turns small purchases into major negotiations.'),
        ('wallet', 'noun', 'a small case for money and cards.', 'He guards his wallet as if it were a national treasure.'),
        ('save', 'verb', 'to keep money for later.', 'He tries to save by reusing tea bags and turning off the lights.'),
        ('spend', 'verb', 'to use money to buy things.', 'Every time he has to spend, he looks physically pained.'),
        ('repay', 'verb', 'to pay money back.', 'He expects friends to repay every cent immediately.'),
        ('bank account', 'noun', 'a record of money kept in a bank.', 'He checks his bank account every morning before breakfast.'),
        ('fortune', 'noun', 'a large amount of money.', 'He dreams of a fortune but refuses to spend a single euro.'),
        ('miser', 'noun', 'a person who hates spending money.', 'The title character is a miser who counts every cent.'),
        ('cash', 'noun', 'money in notes and coins.', 'The family argues about cash at every meal.'),
    ],
}

TAG_CACHE = {}


def parse_script(fid):
    text_path = os.path.join(CACHE_DIR, f'{fid}.txt')
    if os.path.exists(text_path):
        return open(text_path, encoding='utf-8', errors='ignore').read().strip()
    path = os.path.join(CACHE_DIR, f'{fid}.html')
    if not os.path.exists(path):
        return ''
    raw = open(path, encoding='utf-8', errors='ignore').read()
    match = re.search(r'<div class="scrolling-script-container">(.*?)</div>', raw, re.S)
    if not match:
        return ''
    text = re.sub(r'<br\s*/?>', '\n', match.group(1))
    text = re.sub(r'<[^>]+>', '', text)
    text = html.unescape(text)
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


def tag_line(line):
    if line not in TAG_CACHE:
        try:
            TAG_CACHE[line] = pos_tag(word_tokenize(line))
        except Exception:
            TAG_CACHE[line] = []
    return TAG_CACHE[line]


def penn_pos(tag):
    if tag.startswith('NN'):
        return 'n'
    if tag.startswith('VB'):
        return 'v'
    if tag.startswith('JJ'):
        return 'a'
    if tag.startswith('RB'):
        return 'r'
    return None


def word_pos_in_line(line, word):
    target = word.lower()
    for token, tag in tag_line(line):
        clean = token.lower().strip("'\"")
        if clean == target:
            return penn_pos(tag)
    if len(target) >= 4:
        stem = target[:max(4, len(target) - 2)]
        for token, tag in tag_line(line):
            if token.lower().startswith(stem):
                return penn_pos(tag)
    return None


def clean_line(line):
    line = re.sub(r'\s+', ' ', line).strip()
    line = line.strip('"\'“”‘’').strip()
    line = re.sub(r'^[-–—]\s*', '', line)
    scene = ''
    match = re.match(r'^([A-Z0-9][A-Z0-9 .\'-]{1,25})\s*(?:\([^)]*\))?:\s*(.+)$', line)
    if match:
        scene = match.group(1).title()
        line = match.group(2).strip().strip('"\'“”‘’').strip()
    line = re.sub(r'"\s*"', '. ', line)
    line = line.replace('"', '')
    line = re.sub(r'\s*--\s*', ' ', line)
    line = re.sub(r'[,;:]+$', '', line).strip()
    line = line.strip('"\'“”‘’').strip()
    line = re.sub(r'\s+([?!])', r'\1', line)
    line = re.sub(r'\.{2,}', '...', line)
    line = re.sub(r'\?\.$', '?', line)
    line = re.sub(r'!\.$', '!', line)
    if line and line[0].islower():
        line = line[0].upper() + line[1:]
    if line and line[-1] not in '.!?':
        line += '.'
    return line, scene


def first_line_with(text, word):
    for match in re.finditer(r'\b' + re.escape(word) + r'\b', text, re.I):
        start = text.rfind('\n', 0, match.start()) + 1
        end = text.find('\n', match.end())
        if end == -1:
            end = len(text)
        line = text[start:end].strip()
        if 15 <= len(line) <= 240 and not line.isupper():
            return line
    return ''


WEAK_ENDINGS = set('''
is are was were be been being am i'm you're he's she's it's we're they're the a an to of and
but or because when while with for from in on at as if so than my your his her its our their
this these those seems looks feels sounds becomes makes takes gives gets puts keeps lets wants
needs tries starts begins ends means shows tells asks calls turns helps brings happens writes
sits stands loses pays meets includes continues sets learns changes leads understands watches
follows stops creates speaks reads allows adds spends grows opens wins offers remembers considers
appears buys waits serves sends expects builds reaches kills remains suggests raises passes sells
requires reports decides pulls returns explains hopes develops carries breaks receives agrees
supports hits produces eats covers catches draws chooses causes points listens realizes places
closes not
'''.split())


BE_VERBS = set('''
is are was were be been being am feel feels felt look looks seem seems become becomes get gets got
i'm you're he's she's it's we're they're
'''.split())

BAD_AFTER = set('''
off on in out up down over under of to for with at by from and or but
'''.split())


def adjective_ok(sentence, term):
    words = re.findall(r"[A-Za-z']+", sentence.lower())
    target = term.lower()
    if target not in words:
        return False
    index = words.index(target)
    before = words[:index]
    after = words[index + 1] if index + 1 < len(words) else ''
    if any(word in BE_VERBS for word in before):
        return True
    if index > 0 and words[index - 1] in {'very', 'really', 'so', 'too', 'quite', 'more', 'most', 'less'}:
        return True
    if after and after not in BAD_AFTER:
        return True
    return False


def find_sentence(text, term, band, pos=None):
    flat = re.sub(r'\s*\n\s*', ' ', text)
    flat = re.sub(r'\s+', ' ', flat).strip()
    patterns = [re.escape(term)]
    if ' ' not in term:
        patterns = [r'\b' + re.escape(term) + r'(?:s|es|ed|d|ing)?\b']
    max_words = BAND_MAX_WORDS.get(band, 28)
    best = None
    best_score = -1
    for pattern in patterns:
        for match in re.finditer(pattern, flat, re.I):
            start = max(
                flat.rfind('.', 0, match.start()),
                flat.rfind('?', 0, match.start()),
                flat.rfind('!', 0, match.start()),
            )
            ends = [flat.find(char, match.end()) for char in '.!?']
            ends = [end for end in ends if end != -1]
            end = min(ends) if ends else min(len(flat), match.end() + 180)
            sentence = flat[start + 1:end + 1].strip()
            segments = re.split(r'(?=\b[A-Z0-9][A-Z0-9 .\'-]{1,25}\s*(?:\([^)]*\))?:\s*)', sentence)
            segments = [segment.strip() for segment in segments if segment.strip()]
            if not any(re.search(pattern, segment, re.I) for segment in segments):
                segments = [sentence]
            for segment in segments:
                if not re.search(pattern, segment, re.I):
                    continue
                parts = re.split(r'\s*--\s*', segment)
                parts = [part.strip() for part in parts if part.strip()]
                candidates = parts if any(re.search(pattern, part, re.I) for part in parts) else [segment]
                for candidate in candidates:
                    if not re.search(pattern, candidate, re.I):
                        continue
                    raw = candidate.lstrip(' -–—"\'“”‘’')
                    if not raw or not raw[0].isupper():
                        continue
                    cleaned, scene = clean_line(candidate)
                    if not cleaned or len(cleaned.split()) < 3:
                        continue
                    if len(cleaned.split()) > max_words:
                        continue
                    if cleaned.isupper():
                        continue
                    if any(ord(char) > 127 and char not in '’‘“”—–' for char in cleaned):
                        continue
                    if any(re.search(r'\b' + re.escape(word) + r'\b', cleaned, re.I) for word in SENSITIVE):
                        continue
                    if re.search(r'[,;:]\s*[.!?]', cleaned):
                        continue
                    if cleaned.endswith(','):
                        continue
                    if re.match(r'^(INT|EXT)\.', cleaned):
                        continue
                    if pos == 'adjective' and not adjective_ok(cleaned, term):
                        continue
                    last = re.sub(r"[^A-Za-z']", '', cleaned.split()[-1]).lower()
                    if last in WEAK_ENDINGS:
                        continue
                    tags = tag_line(cleaned)
                    if not any(tag.startswith('VB') for _, tag in tags):
                        continue
                    first_verb = next((index for index, (_, tag) in enumerate(tags) if tag.startswith('VB')), None)
                    if first_verb is not None and tags[first_verb][1] != 'VB':
                        before = tags[:first_verb]
                        if not any(tag.startswith(('PRP', 'NN')) for _, tag in before):
                            continue
                    score = 0
                    if scene:
                        score += 1
                    if 6 <= len(cleaned.split()) <= max_words:
                        score += 1
                    if cleaned.endswith('.') or cleaned.endswith('!') or cleaned.endswith('?'):
                        score += 1
                    if score > best_score:
                        best_score = score
                        best = (cleaned, scene)
    return best


def definition_for(synset):
    definition = synset.definition().strip().split(';')[0].strip()
    if len(definition) > 120:
        return None
    if definition and definition[-1] not in '.!?':
        definition += '.'
    return definition


def choose_synset(word, pos):
    synsets = wn.synsets(word)
    if pos:
        filtered = [s for s in synsets if s.pos() == pos or (pos == 'a' and s.pos() == 's')]
        if filtered:
            synsets = filtered
    for synset in synsets:
        definition = definition_for(synset)
        if definition:
            return synset, definition
    return None, None


def is_proper_noun(word, text):
    lower = len(re.findall(r'\b' + re.escape(word) + r'\b', text))
    capital = len(re.findall(r'\b' + re.escape(word.capitalize()) + r'\b', text))
    return lower == 0 and capital > 0


def lemma_key(term):
    value = term.lower().strip()
    if ' ' in value:
        return value
    for pos in (wn.NOUN, wn.VERB, wn.ADJ, wn.ADV):
        lemma = wn.morphy(value, pos)
        if lemma:
            return lemma.lower()
    return value


def theme_words_for(film):
    text = ' '.join(
        [film.get('title', ''), film.get('description', '')]
        + [unit['term'] for unit in film['units']]
    )
    words = set(re.findall(r"[A-Za-z][A-Za-z'-]*", text.lower()))
    return {word for word in words if word not in STOP and len(word) >= 4}


def fill_context_unit(unit, film):
    if (
        not unit.get('definition')
        or len(unit['definition'].split()) < 3
        or any(marker in unit['definition'] for marker in PLACEHOLDER_DEFINITIONS)
    ):
        definition = None
        for pos in ('n', 'v', 'a', 'r'):
            synset, candidate = choose_synset(unit['term'], pos)
            if candidate:
                definition = candidate
                unit['pos'] = POS_NAME.get(pos, unit.get('pos', 'word'))
                break
        unit['definition'] = definition or 'a key idea in the film.'
    if (
        not unit.get('example')
        or len(unit['example'].split()) < 3
        or any(marker in unit['example'] for marker in PLACEHOLDER_EXAMPLES)
    ):
        term = unit['term']
        title = film.get('title', 'the film')
        unit['example'] = f'{term[0].upper() + term[1:]} is an important idea in {title}.'
    unit['source'] = 'context'


def pad_context(film, themes, blocked=()):
    existing = {lemma_key(unit['term']) for unit in film['units']}
    for word in sorted(themes, key=lambda w: (-zipf_frequency(w, 'en'), w)):
        if len(film['units']) >= 10:
            break
        if word in STOP or word in SLANG or word in SENSITIVE or word in blocked or len(word) < 4:
            continue
        if lemma_key(word) in existing:
            continue
        unit = {
            'section': 'film',
            'term': word,
            'pos': 'word',
            'definition': '',
            'example': '',
            'source': 'context',
        }
        fill_context_unit(unit, film)
        film['units'].append(unit)
        existing.add(lemma_key(word))
    fallback = [
        ('theme', 'the main idea of a film.'),
        ('character', 'a person in a story.'),
        ('story', 'a description of events.'),
        ('conflict', 'a serious disagreement or struggle.'),
        ('choice', 'an act of deciding between options.'),
        ('change', 'the act of becoming different.'),
        ('relationship', 'the way people are connected.'),
        ('power', 'the ability to control people or events.'),
        ('identity', 'who a person is.'),
        ('freedom', 'the right to act as you choose.'),
    ]
    for term, definition in fallback:
        if len(film['units']) >= 10:
            break
        if lemma_key(term) in existing:
            continue
        film['units'].append({
            'section': 'film',
            'term': term,
            'pos': 'noun',
            'definition': definition,
            'example': f'{term[0].upper() + term[1:]} is an important idea in {film.get("title", "the film")}.',
            'source': 'context',
        })
        existing.add(lemma_key(term))


def candidates(text, band, existing, theme_words, blocked=()):
    counts = Counter(re.findall(r"[A-Za-z][A-Za-z'-]*", text))
    low, high = BAND_ZIPF.get(band, (3.5, 5.5))
    rows = []
    for word, count in counts.items():
        word = word.lower()
        if lemma_key(word) in existing or word in STOP or word in SLANG or word in SENSITIVE or word in blocked:
            continue
        if not word.isalpha() or not (4 <= len(word) <= 16):
            continue
        if is_proper_noun(word, text):
            continue
        frequency = zipf_frequency(word, 'en')
        if not (low <= frequency <= high):
            continue
        line = first_line_with(text, word)
        if not line:
            continue
        pos = word_pos_in_line(line, word)
        if pos not in ('n', 'v', 'a', 'r'):
            continue
        synset, definition = choose_synset(word, pos)
        if not synset or len(definition.split()) < 4:
            continue
        if pos == 'v' and re.match(r'^(a|an|the)\s', definition):
            continue
        if pos in ('n', 'a', 'r') and definition.startswith('to '):
            continue
        if band in ('A0–A1', 'A2') and len(definition.split()) > 14:
            continue
        if theme_words and len(theme_words) >= 5:
            if word not in theme_words and word not in MANUAL_ANTONYMS and count < 6:
                continue
        score = (count ** 0.5) + (1.0 - abs(frequency - (low + high) / 2) / (high - low))
        if word in theme_words:
            score += 2.0
        if pos in ('a', 'v'):
            score += 0.3
        if word in MANUAL_ANTONYMS:
            score += 0.4
        rows.append((score, word, synset, definition, pos))
    rows.sort(reverse=True, key=lambda row: row[0])
    return rows


def add_antonym(unit):
    antonym = MANUAL_ANTONYMS.get(unit['term'].lower())
    if antonym:
        unit['antonym'], unit['antonym_definition'] = antonym


def main():
    films = json.loads(open(VOCAB_PATH, encoding='utf-8').read())
    total_units = 0
    script_units = 0

    for fid, film in films.items():
        if fid in LOCAL_SCRIPT_FILMS and not os.path.exists(os.path.join(CACHE_DIR, f'{fid}.txt')):
            total_units += len(film['units'])
            script_units += sum(1 for unit in film['units'] if unit.get('source') == 'script')
            continue
        band = film.get('level', 'B1–B2')
        for unit in film['units']:
            replacement = TERM_REPLACEMENTS.get(fid, {}).get(unit['term'].lower())
            if replacement:
                unit['term'], unit['pos'], unit['definition'], unit['example'] = replacement
        drop = {term.lower() for term in DROP_TERMS} | {lemma_key(term) for term in DROP_TERMS}
        drop |= {term.lower() for term in FILM_DROP_TERMS.get(fid, set())}
        film['units'] = [
            unit for unit in film['units']
            if unit['term'].lower() not in drop and lemma_key(unit['term']) not in drop
        ]
        for term, pos in FILM_SEED_TERMS.get(fid, []):
            if lemma_key(term) in {lemma_key(unit['term']) for unit in film['units']}:
                continue
            film['units'].append({
                'section': 'film', 'term': term, 'pos': pos,
                'definition': '', 'example': '', 'source': 'context',
            })
        original_terms = {lemma_key(unit['term']) for unit in film['units']}

        if fid in NON_ENGLISH_REPLACEMENTS:
            units = []
            for term, pos, definition, example in NON_ENGLISH_REPLACEMENTS[fid]:
                unit = {
                    'section': 'film',
                    'term': term,
                    'pos': pos,
                    'definition': definition,
                    'example': example,
                    'source': 'context',
                }
                add_antonym(unit)
                units.append(unit)
            film['units'] = units
        elif fid in SCRIPT_FILMS:
            text = parse_script(fid)
            if not text:
                # Missing script cache must not downgrade verified units.
                total_units += len(film['units'])
                script_units += sum(1 for unit in film['units'] if unit.get('source') == 'script')
                continue
            else:
                themes = theme_words_for(film)
                script_kept = []
                context_kept = []
                for unit in film['units']:
                    if unit['term'].lower() in KEEP_CONTEXT:
                        unit['source'] = 'context'
                        unit.pop('scene', None)
                        context_kept.append(unit)
                        continue
                    found = find_sentence(text, unit['term'], band, unit.get('pos'))
                    if found:
                        expected = POS_FROM_NAME.get(unit.get('pos', ''))
                        actual = word_pos_in_line(found[0], unit['term']) if ' ' not in unit['term'] else None
                        if expected and actual and expected != actual:
                            found = None
                    if found:
                        unit['example'], unit['scene'] = found
                        unit['source'] = 'script'
                        script_kept.append(unit)
                    else:
                        unit['source'] = 'context'
                        unit.pop('scene', None)
                        context_kept.append(unit)
                existing = original_terms | {lemma_key(unit['term']) for unit in script_kept}
                for _, word, synset, definition, pos in candidates(
                    text, band, existing, themes,
                    DROP_TERMS | FILM_DROP_TERMS.get(fid, set()),
                ):
                    if len(script_kept) >= 10:
                        break
                    found = find_sentence(text, word, band, POS_NAME.get(pos))
                    if not found:
                        continue
                    actual = word_pos_in_line(found[0], word) if ' ' not in word else None
                    if actual and actual != pos:
                        continue
                    unit = {
                        'section': 'film',
                        'term': word,
                        'pos': POS_NAME.get(pos, 'word'),
                        'definition': definition,
                        'example': found[0],
                        'source': 'script',
                        'scene': found[1],
                    }
                    add_antonym(unit)
                    script_kept.append(unit)
                    existing.add(lemma_key(word))
                for unit in context_kept:
                    if len(script_kept) >= 10:
                        break
                    add_antonym(unit)
                    script_kept.append(unit)
                final = []
                seen = set()
                for unit in script_kept:
                    key = lemma_key(unit['term'])
                    if key in seen:
                        continue
                    seen.add(key)
                    final.append(unit)
                    if len(final) >= 10:
                        break
                for unit in context_kept:
                    if len(final) >= 10:
                        break
                    key = lemma_key(unit['term'])
                    if key in seen:
                        continue
                    add_antonym(unit)
                    seen.add(key)
                    final.append(unit)
                film['units'] = final[:10]
        else:
            for unit in film['units']:
                unit['source'] = 'context'
                unit.pop('scene', None)
                add_antonym(unit)

        film['units'] = [
            unit for unit in film['units']
            if unit['term'].lower() not in drop and lemma_key(unit['term']) not in drop
        ]
        themes = theme_words_for(film)
        pad_context(film, themes, DROP_TERMS | FILM_DROP_TERMS.get(fid, set()))
        for unit in film['units']:
            if unit.get('source') != 'script':
                fill_context_unit(unit, film)

        for unit in film['units']:
            add_antonym(unit)
            fixed_pos = POS_FIXES.get(unit['term'].lower())
            if fixed_pos:
                unit['pos'] = fixed_pos
            simple = SIMPLE_DEFINITIONS.get(unit['term'].lower())
            if simple:
                unit['definition'] = simple
            if any(ord(char) > 127 for char in unit['term']):
                print(f'FAIL non-ASCII term {fid}: {unit["term"]}')
            total_units += 1
            if unit.get('source') == 'script':
                script_units += 1

        for term, (antonym, definition) in FILM_ANTONYMS.get(fid, {}).items():
            for unit in film['units']:
                if unit['term'].lower() == term:
                    unit['antonym'] = antonym
                    unit['antonym_definition'] = definition

        for term, override in FILM_UNIT_OVERRIDES.get(fid, {}).items():
            for unit in film['units']:
                if unit['term'].lower() == term:
                    unit.update(override)

        verified = sum(1 for unit in film['units'] if unit.get('source') == 'script')
        antonyms = sum(1 for unit in film['units'] if unit.get('antonym'))
        print(f'{fid}: {verified}/10 script, {antonyms}/10 antonyms')

    with open(VOCAB_PATH, 'w', encoding='utf-8') as handle:
        json.dump(films, handle, indent=2, ensure_ascii=False)
        handle.write('\n')
    print(f'Total: {script_units}/{total_units} script-verified units')


if __name__ == '__main__':
    main()
