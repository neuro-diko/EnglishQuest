import {describe,it,expect} from 'vitest';import {topics} from '.';import {wrongNote} from '../components/Exercise';
const items=topics.flatMap(t=>t.exercises.map(e=>({t,e})));
describe('item-specific explanations',()=>{
 it('every choice item explains each wrong option',()=>{for(const {e} of items.filter(x=>x.e.type==='choice')){const wrong=(e.options??[]).filter(o=>!e.answer.includes(o));expect(wrong.length,e.id).toBeGreaterThan(0);for(const o of wrong)expect((e.wrongExplanations?.[o]??'').length,`${e.id}: ${o}`).toBeGreaterThan(15)}});
 it('wrongExplanations keys are real wrong options (never the right answer)',()=>{for(const {e} of items)for(const k of Object.keys(e.wrongExplanations??{})){expect(e.options,e.id).toContain(k);expect(e.answer,e.id).not.toContain(k)}});
 it('no template explanations left (formula + topic summary)',()=>{for(const {t,e} of items){expect(e.explanation.startsWith(t.formula),e.id).toBe(false);expect(e.explanation.length,e.id).toBeGreaterThan(10)}});
 it('every exercise has an item-specific why',()=>{for(const {e} of items)expect((e.why??'').length,e.id).toBeGreaterThan(15)});
 it('wrongNote finds the picked option',()=>{const e=items.find(x=>x.e.id==='present-0-gap')!.e;expect(wrongNote(e,'is working')).toContain('временн');expect(wrongNote(e,'works')).toBe('');expect(wrongNote({},'x')).toBe('')});
});
