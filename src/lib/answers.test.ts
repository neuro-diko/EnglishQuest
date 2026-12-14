import {describe,it,expect} from 'vitest';import {correct,normalize} from './game';import {topics,words} from '../content';
const ex=(id:string)=>topics.flatMap(t=>t.exercises).find(e=>e.id===id)!;
describe('multi-answer checking',()=>{
 it('accepts every listed correct answer, case/punctuation-insensitive',()=>{const e=ex('second-conditional-7-gap');expect(correct('were',e.answer)).toBe(true);expect(correct('Was',e.answer)).toBe(true);expect(correct('is',e.answer)).toBe(false);const r=ex('relative-1-gap');expect(correct('that',r.answer)).toBe(true);expect(correct('which.',r.answer)).toBe(true);expect(correct('who',r.answer)).toBe(false)});
 it('accepts contractions of modal negatives',()=>{expect(normalize("mustn't")).toBe('must not');expect(correct("mustn't",ex('modals-3-gap').answer)).toBe(true);expect(correct("can't",ex('modals-3-gap').answer)).toBe(true);expect(correct("shouldn't",ex('modals-9-gap').answer)).toBe(true);expect(correct("haven't finished",ex('perfect-past-5-gap').answer)).toBe(true)});
 it('the reported ambiguous item: hint narrows it, the intended answer still passes',()=>{const e=ex('present-3-gap');expect(e.prompt).toContain('(cook)');expect(correct('is cooking',e.answer)).toBe(true);expect(correct('is having',e.answer)).toBe(false)});
});
describe('grammar content after feedback pass',()=>{
 const items=topics.flatMap(t=>t.exercises.filter(e=>e.type==='choice'||e.type==='gap'));
 it('every choice/gap item has a specific explanation',()=>{for(const e of items){expect(e.why,e.id).toBeTruthy();expect(e.why!.length,e.id).toBeGreaterThan(20)}});
 it('choice answers are among the options',()=>{for(const e of items.filter(e=>e.type==='choice'))expect(e.options,e.id).toContain(e.answer[0])});
 it('gap prompts keep exactly one blank and no duplicate answers',()=>{for(const e of items.filter(e=>e.type==='gap')){expect(e.prompt.match(/____/g)?.length,e.id).toBe(1);expect(new Set(e.answer.map(normalize)).size,e.id).toBe(e.answer.length)}});
 it('verb-form gaps show a hint in brackets',()=>{const verbGaps=['present-1-gap','past-1-gap','past-continuous-9-gap','future-1-gap','perfect-5-gap','passive-1-gap','gerund-9-gap','first-conditional-1-gap','second-conditional-3-gap','reported-5-gap'];for(const id of verbGaps)expect(ex(id).prompt,id).toMatch(/____ \([^)]+\)/)});
});
describe('vocabulary translations',()=>{
 it('stomach includes both senses',()=>{expect(words.find(w=>w.word==='stomach')?.translation).toBe('желудок, живот')});
 it('translations in the core list stay unique so choice/match options are unambiguous',()=>{const core=words.filter(w=>/^w\d+$/.test(w.id));expect(new Set(core.map(w=>w.translation)).size).toBe(core.length)});
});
