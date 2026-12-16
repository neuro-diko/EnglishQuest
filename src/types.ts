export type Skill='Grammar'|'Vocabulary'|'Listening'|'Reading'|'Speaking'|'Writing';
export type ExerciseType='choice'|'gap'|'order'|'match'|'error'|'translate'|'listening'|'dictation'|'speaking'|'reading'|'writing';
export interface Exercise {questType?:Quest['type'];id:string;topic:string;type:ExerciseType;prompt:string;answer:string[];options?:string[];audio?:string;text?:string;translation?:string;explanation:string;/** Item-specific «why»: why the answer fits and why the distractor does not. */why?:string;/** For choice items: why each wrong option does not fit (key = option text). */wrongExplanations?:Record<string,string>;pairs?:[string,string][];checklist?:string[]}
export interface Example {en:string;ru:string}
/** Formula by sentence type: affirmative (+), negative (−), question (?). */
export interface FormulaParts {positive:string;negative:string;question:string}
/** Contrast with a similar topic (id links to the other topic when it exists in the course). */
export interface Comparison {topic?:string;title:string;text:string;examples?:Example[]}
export interface Topic {id:string;title:string;level:string;description:string;formula:string;explanation:string;mistakes:string[];examples:Example[];exercises:Exercise[];formulaParts?:FormulaParts;markers?:string[];exceptions?:string[];compareWith?:Comparison}
export interface WordMeaning {translation:string;partOfSpeech:string;example?:string}
export interface Homonym {word:string;note:string}
/** `translation` stays the main translation (= meanings[0].translation) for backwards compatibility. */
export interface Word {id:string;word:string;ipa:string;translation:string;example:string;theme:string;meanings?:WordMeaning[];synonyms?:string[];related?:string[];homonyms?:Homonym[]}
export interface Reading {id:string;title:string;topic:string;text:string;questions:Exercise[]}
export interface Module {id:string;title:string;level:string;topics:string[];theme:string;reading:string;listening:string[];writing:string}
export interface CardState {repetitions:number;interval:number;ease:number;due:string;learned:boolean}
export interface Mistake {id:string;exercise:Exercise;given:string;consecutive:number;count:number}
export type QuestType='review'|'new'|'theory'|'practice'|'listening'|'speaking'|'writing'|'mistakes'|'verbs'|'minigame'|'book';
export const QUEST_TYPES:QuestType[]=['review','new','theory','practice','listening','speaking','writing','mistakes','verbs','minigame','book'];
export interface Quest {id:string;type:QuestType;title:string;target:number;progress:number;xp:number;claimed:boolean;topic:string}
export interface Day {xp:number;minutes:number;correct:number;total:number}
export interface Settings {minutes:number;newWords:number;accent:'en-GB'|'en-US';rate:number;dark:boolean;sound:boolean}
/** Sentence part colour role: s = subject, a = auxiliary, v = main verb, o = object/complement, x = everything else. */
export type SentenceRole='s'|'a'|'v'|'o'|'x';
export interface TenseExample {parts:[string,SentenceRole][];ru:string}
export interface Tense {id:string;time:'past'|'present'|'future';aspect:'simple'|'continuous'|'perfect'|'perfect-continuous';name:string;ru:string;/** Matching grammar topic id, null when the course has none. */topic:string|null;formula:FormulaParts;uses:string[];signals:string[];examples:TenseExample[]}
/** Alternatives in a form are separated by «/», e.g. «burnt/burned». */
export interface IrregularVerb {id:string;v1:string;v2:string;v3:string;ru:string}
