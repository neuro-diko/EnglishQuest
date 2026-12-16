import type {TutorReply} from '../../lib/tutor';
export type Variant='academic'|'general';
export type ExamSkill='Reading'|'Listening'|'Writing'|'Speaking';
export interface ExamQuestion{id:string;prompt:string;answer:string[];explanation:string;kind:'choice'|'gap'|'tfng'|'matching';options?:string[];maxWords?:number}
export interface ExamSection{id:string;title:string;text?:string;script?:string;questions:ExamQuestion[]}
export interface ExamSet{id:string;variant:Variant|'both';skill:'Reading'|'Listening';title:string;minutes:number;full:boolean;sections:ExamSection[]}
export interface WritingTask{id:string;variant:Variant|'both';task:1|2;title:string;prompt:string;minutes:number;minWords:number;data?:{headers:string[];rows:string[][]};sample:string;plan:string[]}
export interface SpeakingTopic{id:string;title:string;part1:string[];cue:string;points:string[];part3:string[]}
export interface ExamProfile{variant:Variant;target:number;date:string;minutes:number}
export interface Attempt{id:string;contentId:string;variant:Variant;skill:ExamSkill;mode:'practice'|'exam';started:number;deadline:number|null;submitted:number|null;answers:Record<string,string>;text:string;status:'draft'|'submitted';correct:number|null;total:number|null;band:number|null;feedback:TutorReply|null;rewarded:boolean}
export interface TutorTurn{role:'ai'|'user';text:string;feedback?:TutorReply}
export interface TutorThread{id:string;at:number;mode:string;turns:TutorTurn[]}
/** One saved calculator result. Raw scores are kept for Listening/Reading; bands are stored so later table edits do not rewrite history. */
export interface CalcEntry{id:string;at:number;variant:Variant;listeningRaw:number|null;readingRaw:number|null;bands:{listening:number|null;reading:number|null;writing:number|null;speaking:number|null};overall:number|null;target:number|null}
/** Cambridge IELTS practice-test book (Cambridge University Press & Assessment). `cover` = optional image path; null → generated cover. */
export interface CambridgeBook{id:string;number:number;title:string;year:number;editions:'separate'|'combined';url:string;urlKind:'book'|'series';cover:string|null;description:string}
export type BookSkill='L'|'R'|'W'|'S';
/** One section of one test: done flag + raw score (L/R, 0–40) or band (W/S). */
export interface BookEntry{done:boolean;score:number|null;rewarded:boolean;at:number}
