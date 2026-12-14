import {beforeEach,describe,it,expect,vi} from 'vitest';
const memory=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)});
const {useProgress,initial,unlockedModule}=await import('../store');const {topics,modules,diagnostic,diagnosticPlus,extendedFrom}=await import('../content');const {placementFrom}=await import('./placement');const {validateImport}=await import('./import');const {CONFIG}=await import('../config');
const grammarIds=new Set(topics.flatMap(t=>t.exercises.map(e=>e.id)));
const run=(items:typeof diagnostic,wrong:(id:string,topic:string)=>boolean=()=>false)=>items.map(e=>({topic:e.topic,ok:!wrong(e.id,e.topic),grammar:grammarIds.has(e.id)}));
const idx=(id:string)=>modules.findIndex(m=>m.id===id);
beforeEach(()=>{useProgress.setState(initial());useProgress.getState().ensureDay()});

describe('placement from diagnostic',()=>{
 it('100% does not send the learner back to basic Articles',()=>{useProgress.getState().diagnose(run(diagnostic));const s=useProgress.getState();expect(s.diagnosticScore).toBe(100);expect(modules[s.placementStart].id).not.toBe('m5');expect(s.placementStart).toBe(extendedFrom-1);expect(s.englishLevel).toBe('B1');expect(modules[s.placementStart].level).toBe('B1')});
 it('starts at the first module whose topic was answered wrong',()=>{useProgress.getState().diagnose(run(diagnostic,(_,t)=>t==='modals'||t==='used-to'));const s=useProgress.getState();expect(s.placementStart).toBe(idx('m6'));expect(s.englishLevel).toBe('A2+');expect(unlockedModule(idx('m5'),s)).toBe(true);expect(unlockedModule(idx('m7'),s)).toBe(false)});
 it('a mistake in the very first topic starts from the beginning',()=>{useProgress.getState().diagnose(run(diagnostic,(_,t)=>t==='present'));expect(useProgress.getState().placementStart).toBe(0);expect(useProgress.getState().englishLevel).toBe('A2')});
 it('ignores vocabulary and listening items for placement',()=>{const r=run(diagnostic,id=>!grammarIds.has(id));const p=placementFrom(r,modules);expect(p.allCorrect).toBe(true);expect(p.start).toBe(extendedFrom-1)});
 it('is monotonic: all-correct never places lower than any single mistake',()=>{const all=placementFrom(run(diagnostic),modules).start;for(const t of new Set(diagnostic.map(e=>e.topic))){const p=placementFrom(run(diagnostic,(id,topic)=>grammarIds.has(id)&&topic===t),modules);expect(p.start).toBeLessThanOrEqual(all)}});
 it('reports weak topics in route order',()=>{const p=placementFrom(run(diagnostic,(_,t)=>t==='future'||t==='past'),modules);expect(p.weakTopics).toEqual(['past','future']);expect(p.allCorrect).toBe(false)});
 it('empty results fall back to A2 start',()=>{const p=placementFrom([],modules);expect(p.start).toBe(0);expect(p.level).toBe('A2')});
});

describe('extended B1+–B2 check',()=>{
 it('covers only modules the base check does not',()=>{const base=new Set(diagnostic.map(e=>e.topic));expect(diagnosticPlus.length).toBeGreaterThanOrEqual(8);for(const e of diagnosticPlus){expect(base.has(e.topic)).toBe(false);expect(e.type).toBe('choice')}});
 it('all correct places at the top module (B2)',()=>{const s=useProgress.getState();s.diagnose(run(diagnostic));s.diagnose(run(diagnosticPlus),true);const n=useProgress.getState();expect(n.placementStart).toBe(modules.length-1);expect(n.englishLevel).toBe(modules[modules.length-1].level);expect(n.diagnosticScore).toBe(100)});
 it('a mistake stops at that module and never lowers the base placement',()=>{const s=useProgress.getState();s.diagnose(run(diagnostic));s.diagnose(run(diagnosticPlus,(_,t)=>t==='relative'),true);expect(useProgress.getState().placementStart).toBe(idx('m13'));useProgress.setState({placementStart:idx('m14')});useProgress.getState().diagnose(run(diagnosticPlus,(_,t)=>t==='passive'),true);expect(useProgress.getState().placementStart).toBe(idx('m14'))});
 it('placement results survive export/import validation',()=>{const s=useProgress.getState();s.diagnose(run(diagnostic));s.diagnose(run(diagnosticPlus),true);const st=useProgress.getState();const progress=Object.fromEntries(Object.entries(st).filter(([,v])=>typeof v!=='function'));const p=validateImport({version:CONFIG.version,progress});expect(p.placementStart).toBe(modules.length-1);expect(p.englishLevel).toBe('B2')});
});
