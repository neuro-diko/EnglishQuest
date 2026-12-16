import {describe,it,expect} from 'vitest';import {topics} from '.';import {rulesVisible} from '../lib/course';
describe('full rules for every topic',()=>{
 it('has explanation, formula +/−/?, markers, exceptions, comparison, examples with translation',()=>{for(const t of topics){expect(t.explanation.length,t.id).toBeGreaterThan(250);const f=t.formulaParts!;expect(f&&f.positive&&f.negative&&f.question,t.id).toBeTruthy();expect(t.markers?.length,t.id).toBeGreaterThanOrEqual(1);expect(t.exceptions?.length,t.id).toBeGreaterThanOrEqual(2);expect(t.compareWith?.text,t.id).toBeTruthy();for(const e of t.examples)expect(e.en&&e.ru,t.id).toBeTruthy()}});
 it('comparison links point to existing topics',()=>{for(const t of topics)if(t.compareWith?.topic)expect(topics.some(x=>x.id===t.compareWith!.topic),t.id).toBe(true)});
 it('rule panel: visible in lesson/daily/module, hidden in placement',()=>{for(const m of ['lesson','daily','module','practice','mistakes'])expect(rulesVisible(m)).toBe(true);for(const m of ['placement','diagnostic'])expect(rulesVisible(m)).toBe(false)});
});
