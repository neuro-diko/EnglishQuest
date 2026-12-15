# Doubtful translations: for a teacher/C1+ reviewer

Generated during the Dec 15 dictionary pass (section F). Data sources: `scripts/dict/words.txt`, `scripts/dict/reading-words.txt`, `scripts/dict/fix-reading.mjs`. The main meaning is always the word's existing `translation` + `example`. Extra meanings, synonyms, related words and homonyms were added by the assistant (not a native speaker), so **every extra meaning needs a quick check**.

## 1. Fixed in this pass (reading-words.json)

| word | was | now | why |
|---|---|---|---|
| lasted | последний, прошлый | длился | confused with *last* (adj.) |
| changes | сдача | изменения | text: "small changes are easier to keep" |
| exercises | физическая нагрузка | упражнения | text: "complete exercises easily" (language exercises) |
| used | использовал | использовал; used to — раньше (делал) | text: "Emma used to start…" |
| been | бывший (третья форма be) | был (третья форма be) | «бывший» = former |
| by | около; кем-то | с помощью, путём (by + -ing); кем-то; к (сроку) | text: "by checking messages" |
| nina's / building's / child's / partner's | «принадлежащий Нина» etc. | Нины / здания / ребёнка / партнёра | ungrammatical Russian |

## 2. Duplicate headwords in words.json (two cards for one word)

- **appointment** (w32 «назначенная встреча, запись», w166 «приём у врача»): fine as two senses, but a learner sees two cards. Consider merging into one card with two meanings.
- **patient** (w151 «пациент», w234 «терпеливый»): same word, different parts of speech. w151 lists «терпеливый» as meaning 2; w234 doesn't link back.
- **fit** (w169 «в хорошей форме», w187 «подходить по размеру»): same situation (w169 links to the verb sense).

## 3. Main translations worth a second look (words.json)

- **excited**: «взволнованный (в предвкушении)». Learners often hear «возбуждённый», which has unwanted connotations. Check the wording.
- **tidy**: main sense is the adjective «аккуратный». The verb «убирать» was added as meaning 2. Should the main sense be the verb?
- **chores**: «домашние дела». OK, but «обязанности по дому» is closer.
- **single**: «не в браке, холостой, незамужняя». Long; also «единственный», «билет в одну сторону» (brit. single ticket). Meaning 2 covers only «один, единственный».
- **public**: «общественный, публичный». In "public transport" it means «общественный». Fine.
- **host**: «хозяин, хозяйка (мероприятия), ведущий». Covers TV host and party host. Check.
- **journey / trip**: the difference («путь, поездка (дорога)» vs «поездка, путешествие») is subtle. The cards don't explain it.
- **mark**: «оценка, отметка». Brit. sense. Amer. *grade* is listed as a synonym.
- **relative**: «родственник». Meaning 2 «относительный» was added as an adjective.
- **cold**: the main sense is the noun «простуда» (theme "Здоровье"). The adjective sense sits in the same translation string.
- **taste, cough, rest, sleep, cost, change, order…**: the legacy `translation` holds two parts of speech separated by «;». Kept for backward compatibility (the quiz uses it), but `partOfSpeech` only describes the first part.

## 4. Extra meanings that need checking

- **course** → «блюдо (часть обеда)», «конечно (of course)». The second is a phrase, not a meaning. Remove it?
- **break** → «нарушать (правила)». Correct, but the example is a fragment ("break the rules").
- **shift** → «сдвиг (в отношении)». Formal register.
- **wind** → the homograph [waɪnd] «заводить (часы)» is listed under homonyms. OK?
- **leaf** → «листать (leaf through)». Rare for A2–B1. Maybe drop it.
- **spring** → «пружина; родник». These are homonyms, not senses of one word. Kept as meanings.
- **bank** → «берег (реки)». Same issue (homonym). Kept as a meaning.
- **delivery** → «роды». Correct but sensitive. Keep it?
- **bill** → «законопроект». B2+. Fine for advanced learners.
- **hardware** → «хозяйственные товары» (hardware store). AmE-leaning.
- Reading words: **lot** → «участок; лот» ("parking lot" is AmE); **mean** → «скупой; злой» (BrE «скупой», AmE «злой»); **record** → noun stress [ˈrekɔːd] noted in the translation, but the IPA field is empty for reading words.

## 5. Homonym notes (sound-alikes)

meeting/meat, break/brake, pain/pane, sale/sail, flour/flower, weight/wait, sea/see, weather/whether, waste/waist, course/coarse, quiet/quite (spelling, not sound), to/two/too, by/buy/bye, for/four, way/weigh, no/know, so/sew, wear/where, past/passed, check/cheque, board/bored, in/inn. Check that the notes are clear for a Russian speaker: «произносится так же» vs «пишется похоже».

## 6. Coverage

- `words.json`: **408/408** words have `meanings` (main + extra where polysemous), synonyms and/or related words (>95%), and homonyms where relevant.
- `reading-words.json`: **79/617** enriched (frequent and polysemous function words and verbs: to, by, on, get, take, keep, way, still, set, flat, lighter…). The rest are mostly names, numbers and inflected forms. Their single legacy translation still works through `meaningsOf()`.
- `ielts/vocabulary.json` (120 collocations): not enriched. They work through the legacy fallback.
