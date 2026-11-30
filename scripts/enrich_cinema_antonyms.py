#!/usr/bin/env python3
"""Add clear antonyms to cinema vocabulary units that lack one.

Only true opposites are added. Many cinema terms are concrete nouns (props,
places, jobs) with no natural antonym, so coverage is intentionally partial.
"""
from __future__ import annotations

import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "cinema-vocabulary.json")

ANTONYMS = {
    # Adjectives
    "adorable": ("repulsive", "very unpleasant to look at or be near."),
    "artificial": ("natural", "existing in nature, not made by people."),
    "awesome": ("awful", "very bad or unpleasant."),
    "best": ("worst", "the least good of a group."),
    "better": ("worse", "of lower quality or condition."),
    "dark": ("light", "full of light; not dark."),
    "deaf": ("hearing", "able to hear."),
    "entire": ("partial", "covering only a part of something."),
    "final": ("initial", "happening at the beginning."),
    "formal": ("informal", "relaxed and not following strict rules."),
    "funny": ("serious", "not joking or intended to make people laugh."),
    "grand": ("modest", "simple and not showy."),
    "great": ("terrible", "very bad."),
    "hidden": ("visible", "able to be seen."),
    "important": ("unimportant", "not having much value or influence."),
    "impossible": ("possible", "able to happen or be done."),
    "interested": ("uninterested", "not wanting to know or take part."),
    "late": ("early", "before the expected time."),
    "lost": ("found", "discovered or located."),
    "military": ("civilian", "not belonging to the armed forces."),
    "natural": ("artificial", "made by people rather than nature."),
    "personal": ("public", "open for everyone to see or use."),
    "physical": ("mental", "relating to the mind."),
    "powerful": ("weak", "not having much strength or influence."),
    "pretentious": ("modest", "not trying to seem more important than you are."),
    "psychological": ("physical", "relating to the body."),
    "quiet": ("loud", "making a lot of noise."),
    "secret": ("public", "known by everyone."),
    "sick": ("healthy", "well and free from illness."),
    "single": ("married", "having a husband or wife."),
    "social": ("antisocial", "not wanting to spend time with other people."),
    "spiritual": ("material", "relating to physical things rather than the spirit."),
    "stupid": ("intelligent", "able to learn and understand quickly."),
    "surreal": ("realistic", "looking or seeming real."),
    "weird": ("normal", "usual and expected."),
    "macabre": ("cheerful", "happy and bright."),
    # Nouns with a clear opposite
    "absence": ("presence", "the state of being there."),
    "answer": ("question", "a sentence that asks for information."),
    "anxiety": ("calm", "a peaceful state without worry."),
    "applause": ("silence", "a complete lack of sound."),
    "artificial intelligence": ("human intelligence", "the natural ability of people to learn and understand."),
    "balance": ("imbalance", "a state in which things are not equal."),
    "best friend": ("enemy", "a person who hates you or wants to harm you."),
    "cash": ("credit", "money borrowed and paid back later."),
    "chase": ("escape", "the act of getting away from danger."),
    "choice": ("coercion", "the act of forcing someone to do something."),
    "community": ("isolation", "the state of being alone."),
    "critic": ("supporter", "a person who encourages or helps something."),
    "cure": ("disease", "an illness that affects the body or mind."),
    "death": ("life", "the state of being alive."),
    "destiny": ("free will", "the ability to choose your own actions."),
    "difference": ("similarity", "the state of being almost the same."),
    "disappearance": ("appearance", "the act of becoming visible."),
    "disease": ("health", "the state of being well."),
    "effect": ("cause", "the reason why something happens."),
    "fear": ("courage", "the ability to face danger without fear."),
    "feelings": ("indifference", "a lack of interest or emotion."),
    "first": ("last", "coming after all others."),
    "friends": ("enemies", "people who hate or oppose you."),
    "hiding": ("exposure", "the state of being seen or revealed."),
    "holiday": ("workday", "a day when you normally work."),
    "lies": ("truth", "facts that are true."),
    "listening": ("speaking", "the act of saying words."),
    "mountain": ("valley", "low land between hills or mountains."),
    "nightmare": ("dream", "a pleasant series of images while sleeping."),
    "piece": ("whole", "all of something together."),
    "power": ("weakness", "the state of being weak."),
    "questions": ("answers", "replies to questions."),
    "recovery": ("relapse", "a return of an illness after improvement."),
    "reunion": ("separation", "the state of being apart."),
    "revelation": ("concealment", "the act of keeping something hidden."),
    "ruin": ("restoration", "the act of repairing something to its former state."),
    "science": ("superstition", "a belief not based on evidence or reason."),
    "secret": ("public", "known by everyone."),
    "sign language": ("spoken language", "language expressed with the voice."),
    "summer": ("winter", "the coldest season of the year."),
    "suppression": ("expression", "the act of showing feelings or ideas."),
    "surveillance": ("privacy", "the state of being free from public attention."),
    "understanding": ("misunderstanding", "a failure to understand correctly."),
    "village": ("city", "a large and busy town."),
    "villain": ("hero", "a person admired for courage or good deeds."),
    "wedding": ("divorce", "the legal end of a marriage."),
    "wilderness": ("civilization", "a developed society with cities and laws."),
    "winner": ("loser", "a person who does not win."),
    "words": ("silence", "a complete lack of sound."),
    "regression": ("progress", "movement towards a better state."),
    # Phrases
    "absolute silence": ("constant noise", "sound that never stops."),
    "challenging role": ("easy role", "an acting part that is simple to perform."),
    "hostile takeover": ("friendly merger", "a merger agreed by both companies."),
    "niche market": ("mass market", "a market for products bought by most people."),
    "odd couple": ("perfect match", "two people who suit each other very well."),
    "personality clash": ("harmony", "a state of peaceful agreement."),
    "side effects": ("benefits", "good results of a treatment or action."),
    # Verbs and verb forms
    "attempting": ("abandoning", "stopping an attempt completely."),
    "calling": ("answering", "replying when someone telephones."),
    "change": ("preserve", "to keep something as it is."),
    "discuss": ("ignore", "to pay no attention to something."),
    "ending": ("beginning", "the first part of something."),
    "faces": ("avoids", "keeps away from something."),
    "fight": ("surrender", "to stop fighting and accept defeat."),
    "focus": ("distract", "to take someone's attention away."),
    "getting": ("losing", "to no longer have something."),
    "handle": ("neglect", "to fail to take care of something."),
    "hide": ("show", "to make something visible."),
    "hired": ("fired", "removed from a job."),
    "interesting": ("boring", "not interesting or exciting."),
    "kidding": ("serious", "not joking."),
    "kidnap": ("release", "to let someone go free."),
    "leaving": ("arriving", "reaching a place."),
    "letting": ("forbidding", "not allowing something."),
    "living": ("dying", "the process of stopping life."),
    "look up": ("look down", "to move your eyes towards the ground."),
    "match": ("mismatch", "a combination that does not go well together."),
    "miss": ("hit", "to touch something with force."),
    "opening": ("closing", "the act of shutting something."),
    "pick": ("reject", "to refuse to accept something."),
    "prove": ("disprove", "to show that something is not true."),
    "recognize": ("ignore", "to pay no attention to someone."),
    "rely": ("distrust", "to not believe that someone is honest."),
    "repay": ("borrow", "to take money and agree to return it."),
    "rescue": ("abandon", "to leave someone without help."),
    "reveal": ("conceal", "to keep something hidden."),
    "searching": ("finding", "discovering something you were looking for."),
    "shield": ("expose", "to leave someone or something unprotected."),
    "understanding": ("misunderstanding", "a failure to understand correctly."),
    "worry": ("reassure", "to make someone feel less worried."),
    "written": ("spoken", "said with the voice."),
    "without": ("with", "having or carrying something."),
    # Additional clear contrasts for common cinema nouns.
    "accident": ("intention", "a plan or purpose to do something."),
    "acting": ("reality", "real life, not a performed role."),
    "bomb": ("dud", "something that fails to work or explode."),
    "books": ("ignorance", "a lack of knowledge or information."),
    "class": ("equality", "the state of being equal."),
    "creature": ("human", "a person, not an animal or imaginary being."),
    "disguise": ("revelation", "the act of making something known."),
    "goal": ("aimlessness", "the state of having no purpose."),
    "grow up": ("regress", "to return to an earlier or less mature state."),
    "heart": ("mind", "the part of a person that thinks and reasons."),
    "investigation": ("cover-up", "an attempt to hide the truth."),
    "language": ("silence", "the absence of speech or sound."),
    "meddling": ("helping", "giving useful assistance."),
    "message": ("silence", "the absence of communication or sound."),
    "opportunity": ("obstacle", "something that blocks progress."),
    "performance": ("rehearsal", "a practice session before a public performance."),
    "performances": ("rehearsals", "practice sessions before public performances."),
    "possession": ("exorcism", "the act of driving an evil spirit out."),
    "recipe": ("improvisation", "the act of inventing something without a fixed plan."),
    "sense": ("nonsense", "something with no meaning or logic."),
    "soundproof": ("echoing", "sending sound back again."),
    "suicide": ("survival", "the state of continuing to live."),
    "terrorist": ("pacifist", "a person who opposes war and violence."),
    "trick": ("honesty", "the quality of being truthful."),
    "warning": ("reassurance", "words that make someone feel less worried."),
    "word": ("silence", "the absence of speech or sound."),
    # Contrasts for common concrete nouns.
    "choices": ("coercion", "the act of forcing someone to do something."),
    "fans": ("heaters", "devices that warm a room."),
    "journey": ("stay", "a period of remaining in one place."),
    "mirror": ("window", "an opening in a wall that lets you see outside."),
    "neighbour": ("stranger", "a person you do not know."),
    "texts": ("speech", "spoken language."),
    # Replacements for units whose scripts do not use the original term.
    "bankruptcy": ("solvency", "the state of having enough money to pay debts."),
    "care": ("neglect", "failure to give attention or protection."),
    "careful": ("careless", "not giving enough attention to danger or mistakes."),
    "escape": ("capture", "the act of catching someone or something."),
    "generous": ("stingy", "unwilling to give or spend."),
    "honest": ("dishonest", "not truthful."),
    "immune": ("susceptible", "likely to be affected by something."),
    "magic": ("reality", "the world as it actually is."),
    "married": ("single", "not having a husband or wife."),
    "peace": ("conflict", "a serious disagreement or fight."),
    "steal": ("give", "to hand something to someone."),
}


REMOVE_PAIRS = {
    ("boss", "employee"),
    ("chief", "subordinate"),
    ("parents", "children"),
    ("servants", "masters"),
    ("slave", "master"),
    ("teacher", "student"),
}


def main() -> None:
    with open(DATA, encoding="utf-8") as handle:
        films = json.load(handle)

    added = 0
    for film in films.values():
        for unit in film["units"]:
            key = (unit["term"].lower(), unit.get("antonym", "").lower())
            if key in REMOVE_PAIRS:
                unit.pop("antonym", None)
                unit.pop("antonym_definition", None)
            if unit.get("antonym"):
                continue
            pair = ANTONYMS.get(unit["term"].lower())
            if not pair:
                continue
            unit["antonym"], unit["antonym_definition"] = pair
            added += 1

    with open(DATA, "w", encoding="utf-8") as handle:
        json.dump(films, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"Added {added} cinema antonyms.")


if __name__ == "__main__":
    main()
