# What a teacher (CELTA/DELTA, C1+) should check before release

All content below was written or edited by an AI assistant. It is internally consistent and machine-tested (the checker accepts every listed answer and rejects every distractor), but **no human has proofread it**. Priorities: 🔴 must check · 🟡 should check · ⚪ spot check.

## 🔴 1. Placement bank (`src/content/placement.json`, 100 items A1–C1)
- Level labelling: is each item really at its CEFR level? The A1/A2 boundary and the B2/C1 items (cleft, subjunctive, participle clauses, unreal past) matter most, because a 75% pass threshold per 8-item block makes mislabelled items move whole levels.
- Exactly one defensible answer among 4 options. Look for distractors that are acceptable in informal or American English.
- Listening items: the audio text (TTS) should be fair at that level. Listening is 1 of 8 items per block.
- Known design choice: a perfect run takes 40 questions and ends at C1. Check that a B1 learner stopping at B2 gets sensible feedback.

## 🔴 2. Single-answer judgement calls (choice items, 2 options)
These accept one answer where a native speaker could accept the "wrong" one in some context. Either add context to the prompt or accept both:
- `present-0` *She ____ in a bank.* works / ~~is working~~ (temporary job reading possible).
- `present-4` *We ____ near the station.* live / ~~are living~~.
- `reported-0` *She said that she ____ tired.* was / ~~is~~ (no backshift if still true).
- `reported-6` *He said he ____.* was working / ~~is working~~.
- `modals-6` *You ____ come early.* do not have to / ~~must not~~ (both grammatical, different meaning, no context).
- `perfect-0` *I ____ to Canada.* have never been / ~~never was~~.
- `perfect-past-*`: American usage (*Did you eat yet?*) is marked wrong by design.
- B2: `wish-0` accepts were/was; `third-mixed-conditionals-5` accepts were/was/had been; `modals-deduction-4` *can't have seen* (couldn't have is also correct but not offered); `future-perfect-continuous-8` *Will you be seeing Tom* (plain *see* would also work, not offered).
- Gaps where extra answers *might* be acceptable but aren't listed: `quantity-9` (*enough money*), `relative-1/7` (zero relative can't be typed).

## 🔴 3. New B2 content (`scripts/b2/*.data.mjs` → grammar.json, 7 topics × 20 exercises)
- Naturalness of all 70 English sentences and their Russian translations (marked «ru»).
- Translate items: the `alts` lists (accepted translations) are probably incomplete. Typical misses are word order and synonyms (*come/get there*, *realise/understand*). Add variants or review learner logs.
- `third-mixed-conditionals`: mixed type explanations (past → present, present trait → past).
- `inversion` is B2 here but C1 in the placement bank. Pick one.
- `passive-advanced-3` *had my hair cut* also accepts *got my hair cut*. Is the hint *(have / my hair / cut)* clear?
- `modals-deduction`: the note on AmE *must not* for deduction.

## 🟡 4. New rules for the 19 original topics (`scripts/feedback-dec15-rules.mjs`)
- Explanations were rewritten as full rules. Check accuracy and level-appropriate wording (A2 learners read the same text as B1+).
- Markers and exceptions lists: are any controversial or missing? E.g. *this morning* with Present Perfect, *live/work* in Perfect Continuous, *If I was* vs *were*, *Shall I*.
- The comparisons (`compareWith`) and their example pairs.

## 🟡 5. Item explanations (`scripts/feedback-dec15-explanations.mjs`)
- `wrongExplanations` (95 hand-written lines): each says why the distractor is wrong. Check tone and accuracy, especially where it admits the distractor can be right (present-0, present-4, reported-0, reported-6, perfect-0).
- Derived items (error/translate/order/dictation/speaking) reuse the `why` of the matching choice/gap item. In a few, the `why` mentions a distractor the learner never saw (e.g. a speaking task showing «"is working" — временно…»). Is that acceptable?
- `explanation` is now «sentence — translation». Check the Russian translations of all 380 sentences. They were extracted from the old templates, not newly written.

## 🟡 6. Translations and dictionary (`docs/review/doubtful-translations.md`)
- Sections 1–4 of that file list concrete doubtful items: duplicate headwords, two parts of speech in one translation, rare extra meanings, AmE/BrE splits.
- Extra meanings and examples for 408 core words: spot-check ~10% (examples should be natural; meaning 2 shouldn't be too advanced for A2).
- Homonym notes: is «произносится так же» accurate for each pair?

## ⚪ 7. Gap hints
- 22 new Russian hints (`scripts/feedback-dec15-gaps2.mjs`): do they guide without giving the answer away? E.g. *(предлог: «с» какого-то момента)* → since, *(союз: «если не»)* → unless.

## ⚪ 8. Route logic
- A topic at or below the placed level counts as «освоено» unless it was answered wrongly in the test. With ~1–2 test items per topic, one slip moves a topic to «повторить», and an untested topic below the level counts as mastered. Check that this is pedagogically acceptable.
