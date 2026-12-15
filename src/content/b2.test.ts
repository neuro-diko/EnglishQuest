import {describe,it,expect} from 'vitest';import {topics,modules} from '.';import {checkAnswer,correct,normalize} from '../lib/game';
const b2=topics.filter(t=>t.level==='B2');
describe('B2 topics',()=>{
 it('exist with 20 exercises, full rule fields and module',()=>{expect(b2.length).toBeGreaterThanOrEqual(2);for(const t of b2){expect(t.exercises,t.id).toHaveLength(20);expect(t.formulaParts&&t.markers?.length&&t.exceptions?.length&&t.compareWith,t.id).toBeTruthy();expect(t.mistakes.length,t.id).toBeGreaterThanOrEqual(2)}});
 it('items are self-consistent',()=>{for(const t of b2)for(const e of t.exercises){expect(new Set(t.exercises.map(x=>x.id)).size).toBe(20);if(e.type==='choice'||e.type==='gap')expect(checkAnswer(e,e.answer[0]),e.id).toBe(true);if(e.type==='choice'||e.type==='gap')expect(checkAnswer(e,(e.options??[]).find(o=>!e.answer.includes(o))!),e.id+' distractor must be wrong').toBe(false);if(e.type==='order')expect(correct(e.options!.join(' '),e.answer),e.id).toBe(true);if(e.type==='error')expect(normalize(e.prompt)===normalize(e.answer[0]),e.id).toBe(false);if(e.type==='translate')expect(/[а-я]/i.test(e.prompt),e.id).toBe(true)}});
});
