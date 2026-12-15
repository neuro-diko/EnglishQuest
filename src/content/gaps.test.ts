import {describe,it,expect} from 'vitest';import {topics} from '.';import {checkGap} from '../lib/game';
const gaps=topics.flatMap(t=>t.exercises).filter(e=>e.type==='gap');
/** Contracted variants a learner might type for a canonical full-form answer. */
function contracted(prompt:string,a:string):string[]{const out:string[]=[];const neg=a.replace(/\bwill not\b/i,"won't").replace(/\bcannot\b/i,"can't").replace(/\b(is|are|was|were|do|does|did|have|has|had|should|must|would|could) not\b/i,"$1n't");if(neg!==a)out.push(neg);
 const subj=prompt.split('____')[0].trim().split(/\s+/).pop()??'';const m=a.match(/^(am|is|are|has|have|will|would|had)\b(.*)$/i);if(m&&/^(I|you|he|she|it|we|they)$/i.test(subj)){const c={am:"'m",is:"'s",are:"'re",has:"'s",have:"'ve",will:"'ll",would:"'d",had:"'d"}[m[1].toLowerCase()]!;if(!(m[1].toLowerCase()==='am'&&subj.toLowerCase()!=='i'))out.push(`${subj}${c}${m[2]}`)}return out}
describe('gap items',()=>{
 it('every gap has a bracket hint',()=>{for(const e of gaps)expect(/____\s*\([^)]+\)/.test(e.prompt),e.id).toBe(true)});
 // A base-form hint may equal the answer only when the point is «don't change the form» (Did you enjoy / used to visit / if I arrive).
 it('hint gives the answer away only for deliberate «keep the base form» items',()=>{const keep=new Set(['past-5-gap','used-to-5-gap','first-conditional-1-gap','first-conditional-3-gap']);for(const e of gaps){const h=e.prompt.match(/\(([^)]+)\)/)![1].toLowerCase().trim();if(e.answer.map(a=>a.toLowerCase()).includes(h))expect(keep.has(e.id),e.id).toBe(true)}});
 it('every listed answer passes the checker',()=>{for(const e of gaps)for(const a of e.answer)expect(checkGap(e.prompt,a,e.answer),`${e.id}: ${a}`).toBe(true)});
 it('contracted forms of every answer are accepted',()=>{let n=0;for(const e of gaps)for(const a of e.answer)for(const c of contracted(e.prompt,a)){n++;expect(checkGap(e.prompt,c,e.answer),`${e.id}: ${c}`).toBe(true)}expect(n).toBeGreaterThan(10)});
});
