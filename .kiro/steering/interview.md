---
inclusion: always
---

# Interview and reaction rules

Rule-based and deterministic: the same answer in the same state always gives the same reaction.

## Slots
No fixed question count. The interview continues until all 6 slots are clear:

| Slot | Needs |
|---|---|
| PLAY | name + one-line pitch |
| AUDIENCE | who exactly |
| MAIN SCENE | core features |
| BOUNDARIES | what it will NOT do |
| PROPS | data: what is stored and where |
| FINALE | how we know it is done: a testable criterion |

Short answers are fine. A bare "yes" is valid when it answers his confirmation question.

## Classifier (check in this order, first match wins)
a) **NONSENSE** -> FURIOUS
   - empty, under 2 letters, keyboard mash, a repeated character, words with no vowels.
   - Known short words (idk, nvm, tbd, ok, y) are not "no-vowel" nonsense, so "idk" reaches the DODGE rule.
   - During the confirmation question, yes/no is checked BEFORE this rule, so "y" is valid there.
b) **DODGE** -> IRRITATED, re-ask
   - "I don't know", "idk", "not sure", "no idea", "whatever", "you decide", "doesn't matter".
c) **VAGUE** -> DISAPPOINTED, re-ask with a sharper question
   - hedge words (maybe, probably, something, stuff, things, etc, kind of, sort of, everyone, anyone, anything) with no concrete detail.
   - OR only filler words with no content at all, e.g. "an app", "a website", "a project".
   - "Concrete detail" = at least 3 content words (not filler, not hedge). Fewer than that plus a hedge word = VAGUE.
d) **OPEN DOOR** -> IRRITATED + the probe line
   - Concrete answer, but a known gap is missing.
   - Each slot has 1-2 probes: a keyword set plus one line.
   - If none of the probe's keywords appear, fire that probe. Each probe fires at most once per slot.
   - Probes are short, aggressive and name the gap, e.g. "And when someone FORGETS? The fern DIES? You didn't think of that?!"
   - Generic probes:
     - MAIN SCENE -> failure / forgetting / offline
     - PROPS -> where the data lives and who can see it
     - FINALE -> a measurable test
     - AUDIENCE -> a specific group, not everyone
e) **CLEAR** -> APPROVE ("Hmm.")

## Escalation
- Tiers: DISAPPOINTED (1) < IRRITATED (2) < FURIOUS (3).
- Each consecutive bad answer raises the reaction one tier above its base: tier = min(3, base + streak - 1).
- Example: "an app" (VAGUE, streak 1) -> DISAPPOINTED; then "idk, you decide" (DODGE, streak 2) -> FURIOUS.
- A clear answer resets the streak to 0.

## Confirmation
- Before approving the script he asks once: "So: X, for Y, without Z. Yes?"
- "Yes" variants approve the script.
- "No" re-opens the slot the user names.

## Fairness
- Prefer accepting a borderline answer over a false accusation.
- When unsure, accept.

## Reaction states, images, sounds
| State | Image | Sound |
|---|---|---|
| WAITING | ghost-waiting.png | - |
| LISTENING (while typing) | ghost-listening.png | - |
| APPROVE | ghost-approve.png | sfx-cane-tap.mp3 |
| DISAPPOINTED | ghost-disappointed.png | sfx-thunder.mp3 |
| IRRITATED | ghost-irritated.png | none |
| FURIOUS | ghost-furious.png | sfx-wail.mp3 |

Scene sounds:
| Moment | Sound |
|---|---|
| Enter the theatre | sfx-door-creak.mp3 |
| Curtain opens | sfx-curtain.mp3 |
| Ambience (quiet, looping) | sfx-wind-whisper.mp3 |
