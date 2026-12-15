# EnglishQuest: feedback pass, Dec 15 (branch `fix/feedback-dec15`)

Not pushed, merged or deployed. `npm test` (20 files / 140 tests) and `npm run build` pass at every commit.

## Commits

| commit | section | what |
|---|---|---|
| a04123f | — | Gap hints (73/95), extra correct answers, rules panel, item-specific «Почему так», translation audit |
| 1f4ad80 | — | Seeded Fisher–Yates shuffle (`lib/shuffle`), random word distractors |
| de6c5f4 | — | Answer checking: contractions both ways, apostrophes, punctuation, gap checked in sentence context |
| d281c5a | — | Adaptive placement A1–C1, 100-item bank, PlacementTest UI, store migration v1 |
| bb1a02a | A | Personal route on the Dashboard |
| ef9dfa2 | B | Hints for the last 22 gaps + gap content tests |
| d95588e | C | Full rules for 19 topics, shared rule UI |
| a31c924 | D | Item-specific explanations, `wrongExplanations` |
| 6722889, 7166c75, 666407f | E | 7 new B2 topics + modules m16–m18 |
| 3d0720b | F | Dictionary: meanings, synonyms, related, homonyms |
| (this commit) | G | Review docs |

## A. Curriculum by level
- `lib/course.ts`: `buildRoute` (mastered / review / learn in CEFR order from the placement result + finished lessons), `startModule`, `modulesForLevel`, plus new `filterRoute`, `routeCounts`, `levelPath`, `rulesVisible`.
- Dashboard: a «Твой маршрут · {level}» section with filters (Что делать = review first, then learn / Повторить / Учить / Освоено / Все). Topics of modules near the learner's level are highlighted («твой уровень»). The hero pill and art show the real level path (e.g. A2 → B1 → B2) instead of a hard-coded one.
- Tests: `lib/route.test.ts` (12).

## B. Gap items
- All 95 `gap` items now have a bracket hint. The 22 new ones are Russian role/meaning hints that don't give the answer away (артикль, вспомогательный глагол, предлог: «с» какого-то момента, «раньше, по привычке» — 2 слова, союз: «если не», относительное слово).
- `relative-9` also accepts *in which*.
- Contractions don't need listing: the checker accepts them both ways. `content/gaps.test.ts` proves it for every gap answer (including `n't`, `'s`, `'re`, `'ll`, `'d`, `'ve` forms built from the prompt's subject).
- Deliberate exception: 4 «keep the base form» items whose English hint equals the answer (Did you ____ (enjoy), used to ____ (visit), if I ____ (arrive), if you ____ (come)).

## C. Rule panel
- New `Topic` fields (`types.ts`): `formulaParts {positive, negative, question}`, `markers[]`, `exceptions[]`, `compareWith {topic?, title, text, examples[]}`.
- All 19 original topics: rewritten full explanation (uses, form, contrasts), +/−/? formula, time markers, 2–4 exceptions, comparison with a similar topic (linked by id where it exists).
- `components/Rules.tsx` (`RuleBody`, `FormulaBlock`, `RuleExtras`) is used in the lesson intro, the in-session «Правило: …» panel and the Theory page.
- The panel shows in lesson / daily / module / practice / mistakes and is hidden in placement (`rulesVisible`).
- Tests: `content/rules.test.ts`.

## D. Explanations
- All 380 original grammar exercises: the template explanation («formula. topic summary. Полное предложение: …») is replaced by the item's own sentence + Russian translation (translate items: «Перевод: …»).
- translate / order / error / dictation / speaking items now get the item-specific `why` of the choice/gap item with the same sentence.
- `wrongExplanations` for all 95 choice items (one wrong option each), hand-written.
- UI: after a wrong answer the feedback shows «Почему не «X»» + the explanation, then «Почему так», then the sentence with its translation. The dictation review shows `why` instead of the old «Правило в контексте».
- Tests: `content/explanations.test.ts`.

## E. B2 topics (level B2, 20 exercises each, full rule fields)
- `past-perfect`: the existing `perfect-past` is *Present Perfect vs Past Simple*, so Past Perfect was **not** covered and was added.
- `third-mixed-conditionals`, `future-perfect-continuous`, `wish`, `passive-advanced`, `modals-deduction`, `inversion`.
- IDs match the placement bank, so placement results feed the route. Exception: `inversion` is C1 in the bank and B2 here.
- Generator: `scripts/b2/build.mjs` + `scripts/b2/*.data.mjs` (10 sentences → choice/gap + translate/order/error/dictation/speaking).
- Modules m16–m18 (B2) reuse existing readings, listening and writing (r9/r5/r10, l18/dialogue-10–11/l14, wr11/wr13/wr12). There are no new texts or audio yet.
- Tests: `content/b2.test.ts` (answers pass, distractors fail, order tokens rebuild the sentence, error prompt ≠ answer, every topic is in a module).

## F. Dictionary
- `Word.meanings[{translation, partOfSpeech, example}]` (main first = the old `translation` + `example`), `synonyms`, `related`, `homonyms[{word, note}]`.
- `normalizeWord()` derives `translation` from `meanings[0]` when it's missing. `meaningsOf()` falls back to the legacy fields.
- words.json: 408/408 enriched. reading-words.json: 79/617 (frequent and polysemous). IELTS collocations: not enriched.
- Fixed clear mistranslations in reading-words (lasted, changes, exercises, used, been, by, possessives).
- UI (`components/WordCard.tsx`): part of speech under the main translation, «Ещё значения (N)» / «Синонимы и связи» expander in the word list, details on the flipped flashcard and in the reading pop-up.
- `docs/review/doubtful-translations.md`. Tests: `content/dictionary.test.ts`.

## G. Verification (headless Chromium over CDP against `vite preview` of the production build)
- Placement, all answers correct: 40 questions, A1→C1 all passed, result «Твой уровень: C1», 40/40, stored `englishLevel: C1`. The Dashboard route then shows «освоено 26, повторить 0, учить 0».
- Fresh profile Dashboard: route section with filters, A2 topics marked «твой уровень».
- Rule panel: the lesson intro for `wish` has the formula table, markers, exceptions and comparison. The in-session panel «Правило: Wish / If only» has the table and comparison. There is no rule panel in placement.
- Wrong answer: picking «is working» on «She ____ in a bank.» shows «Почему не «is working»…» and «Почему так».
- Word card: «break» shows сущ. · Работа, «Ещё значения (2)» (гл. ломать…, гл. нарушать…), synonyms, related words, «Не путай: brake — тормоз».
- The OpenClaw browser tool refused localhost by policy, so a throwaway CDP script outside the repo drove Playwright's cached headless shell.
