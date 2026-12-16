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
export interface Quest {id:string;type:'review'|'new'|'theory'|'practice'|'listening'|'speaking'|'writing'|'mistakes';title:string;target:number;progress:number;xp:number;claimed:boolean;topic:string}
export interface Day {xp:number;minutes:number;correct:number;total:number}
export interface Settings {minutes:number;newWords:number;accent:'en-GB'|'en-US';rate:number;dark:boolean;sound:boolean}
