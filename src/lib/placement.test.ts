import {beforeEach,describe,it,expect,vi} from 'vitest';
const memory=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)});
const {useProgress,initial,unlockedModule,migrateProgress}=await import('../store');const {modules,placementBank}=await import('../content');
const P=await import('./placement');const {rngFrom}=await import('./shuffle');const {validateImport}=await import('./import');const {CONFIG}=await import('../config');
const {simulate,startPlacement,answerPlacement,currentQuestion,decide,drawBlock,placementOutcome,CEFR,START_LABEL}=P;
type Q=import('./placement').PlacementQuestion;
beforeEach(()=>{useProgress.setState(initial());useProgress.getState().ensureDay()});

describe('placement bank',()=>{
 it('has ≥15 questions per level with grammar, vocabulary and listening',()=>{for(const l of CEFR){const qs=placementBank.filter(q=>q.level===l);expect(qs.length,l).toBeGreaterThanOrEqual(15);for(const sk of ['grammar','vocabulary','listening'])expect(qs.some(q=>q.skill===sk),l+sk).toBe(true)}});
 it('items are well-formed: unique ids, one answer among 3–4 unique options, listening has audio',()=>{expect(new Set(placementBank.map(q=>q.id)).size).toBe(placementBank.length);for(const q of placementBank){expect(q.answer,q.id).toHaveLength(1);expect(q.options,q.id).toContain(q.answer[0]);expect(new Set(q.options).size,q.id).toBe(q.options.length);expect(q.options.length,q.id).toBeGreaterThanOrEqual(3);expect(q.topic,q.id).toBeTruthy();expect(q.explanation.length,q.id).toBeGreaterThan(10);if(q.skill==='listening'){expect(q.type).toBe('listening');expect(q.audio,q.id).toBeTruthy()}}});
});

describe('adaptive flow',()=>{
 it('all correct → goes through every level up to C1 (never ends early)',()=>{const r=simulate(placementBank,()=>true,'all');expect(r.outcome.level).toBe('C1');expect(r.outcome.passed).toEqual([...CEFR]);expect(r.asked).toHaveLength(8*CEFR.length);expect(r.outcome.stoppedAt).toBeNull();expect(new Set(r.asked.map(q=>q.level))).toEqual(new Set(CEFR))});
 it('all wrong → stops after the first block of 8 with "A1 (start)"',()=>{const r=simulate(placementBank,()=>false,'none');expect(r.asked).toHaveLength(8);expect(r.asked.every(q=>q.level==='A1')).toBe(true);expect(r.outcome.level).toBe(START_LABEL);expect(r.outcome.stoppedAt).toBe('A1')});
 it('borderline (5/8) → 4 clarifying questions at the same level, then decides on 12',()=>{
  // A1 perfect; at A2 answer 5 of the 8 main questions, then all 4 clarifying → 9/12 = 75% → pass
  let a2=0;const pass=simulate(placementBank,q=>q.level==='A1'||(q.level==='A2'&&a2++!==1&&a2!==3&&a2!==5),'border');
  const a2Asked=pass.asked.filter(q=>q.level==='A2');expect(a2Asked).toHaveLength(12);expect(pass.outcome.passed).toContain('A2');
  // same, but only 2 of 4 clarifying right → 7/12 → stop at A2, result A1
  let n=0;const stop=simulate(placementBank,q=>{if(q.level==='A1')return true;if(q.level!=='A2')return true;n++;return n<=5||n===9||n===10},'border2');
  expect(stop.asked.filter(q=>q.level==='A2')).toHaveLength(12);expect(stop.outcome.level).toBe('A1');expect(stop.outcome.stoppedAt).toBe('A2');expect(stop.asked.some(q=>q.level==='B1')).toBe(false)});
 it('6/8 passes directly, 3/8 stops directly',()=>{let i=0;const six=simulate(placementBank,q=>q.level!=='A1'?false:(i++%8)<6,'six');expect(six.outcome.passed).toEqual(['A1']);expect(six.asked.filter(q=>q.level==='A1')).toHaveLength(8);let j=0;const three=simulate(placementBank,()=>(j++)<3,'three');expect(three.asked).toHaveLength(8);expect(three.outcome.level).toBe(START_LABEL)});
 it('decide(): thresholds',()=>{expect(decide(6,8,'main')).toBe('pass');expect(decide(5,8,'main')).toBe('extra');expect(decide(4,8,'main')).toBe('extra');expect(decide(3,8,'main')).toBe('stop');expect(decide(9,12,'extra')).toBe('pass');expect(decide(8,12,'extra')).toBe('stop')});
 it('never repeats a question within a run',()=>{for(const seed of ['a','b','c','d']){let k=0;const r=simulate(placementBank,()=>(k++)%3!==0,seed);expect(new Set(r.asked.map(q=>q.id)).size).toBe(r.asked.length)}});
 it('same seed → same questions; different seed → different selection',()=>{const a=simulate(placementBank,()=>true,'seed-1').asked.map(q=>q.id);const b=simulate(placementBank,()=>true,'seed-1').asked.map(q=>q.id);const c=simulate(placementBank,()=>true,'seed-2').asked.map(q=>q.id);expect(a).toEqual(b);expect(a).not.toEqual(c)});
 it('blocks mix skills (5 grammar / 2 vocabulary / 1 listening when available)',()=>{const ids=drawBlock(placementBank,'B1','main',new Set(),rngFrom('mix'));const qs=ids.map(id=>placementBank.find(q=>q.id===id)!);expect(qs).toHaveLength(8);expect(qs.filter(q=>q.skill==='grammar')).toHaveLength(5);expect(qs.filter(q=>q.skill==='vocabulary')).toHaveLength(2);expect(qs.filter(q=>q.skill==='listening')).toHaveLength(1)});
 it('small bank: falls back gracefully when a level runs out',()=>{const tiny:Q[]=Array.from({length:9},(_,i)=>({id:'t'+i,level:'A1',skill:'grammar',topic:'present',type:'choice',prompt:'?',options:['a','b'],answer:['a'],explanation:'x'}));let s=startPlacement(tiny,'x');for(let i=0;i<8;i++)s=answerPlacement(s,tiny,i<5);expect(s.stage).toBe('extra');expect(s.block).toHaveLength(1);s=answerPlacement(s,tiny,true);expect(s.done).toBe(true);expect(currentQuestion(s,tiny)).toBeNull()});
});

describe('outcome & breakdown',()=>{
 it('per-topic breakdown marks strong and weak topics',()=>{const r=simulate(placementBank,q=>q.topic!=='articles','topics');const o=r.outcome;for(const [t,v] of Object.entries(o.breakdown)){expect(v.total).toBeGreaterThan(0);if(t==='articles')expect(v.status).toBe('weak')}if(o.breakdown.articles)expect(o.weak).toContain('articles');expect(o.strong).not.toContain('vocabulary');expect(o.correct+r.asked.filter(q=>q.topic==='articles').length).toBe(o.total)});
 it('applyPlacement saves level + breakdown and starts the route at the first non-mastered module',()=>{const all=simulate(placementBank,()=>true,'store-all').outcome;useProgress.getState().applyPlacement(all);let s=useProgress.getState();expect(s.englishLevel).toBe('C1');expect(s.placement?.level).toBe('C1');expect(s.diagnosed).toBe(true);expect(s.placementStart).toBe(modules.length-1);
  const none=simulate(placementBank,()=>false,'store-none').outcome;useProgress.setState(initial());useProgress.getState().applyPlacement(none);s=useProgress.getState();expect(s.englishLevel).toBe(START_LABEL);expect(s.placementStart).toBe(0);expect(unlockedModule(1,s)).toBe(false)});
 it('B1 result starts at the first B1+ module (or earlier when an A2/B1 topic is weak)',()=>{let n=0;const b1=simulate(placementBank,q=>['A1','A2','B1'].includes(q.level)?true:(n++%8)<2,'b1').outcome;expect(b1.level).toBe('B1');useProgress.getState().applyPlacement({...b1,breakdown:{},weak:[],strong:[]});const s=useProgress.getState();expect(modules[s.placementStart].level).toBe('B1+');useProgress.setState(initial());useProgress.getState().applyPlacement({...b1,breakdown:{articles:{correct:0,total:2,status:'weak'}}});expect(modules[useProgress.getState().placementStart].topics).toContain('articles')});
 it('outcome survives export/import validation',()=>{useProgress.getState().applyPlacement(simulate(placementBank,()=>true,'io').outcome);const st=useProgress.getState();const progress=Object.fromEntries(Object.entries(st).filter(([,v])=>typeof v!=='function'));const p=validateImport({version:CONFIG.version,progress});expect(p.englishLevel).toBe('C1');expect(p.placement?.level).toBe('C1')});
 it('placementOutcome on a fresh state = A1 (start)',()=>{expect(placementOutcome(startPlacement(placementBank,'z')).level).toBe(START_LABEL)});
});

describe('persisted store migration',()=>{
 it('v0 state (old diagnostic, no placement field) keeps level/route and gets defaults',()=>{const old={...initial(),englishLevel:'B1',placementStart:7,diagnosed:true,diagnosticScore:80} as Record<string,unknown>;delete old.placement;const m=migrateProgress(old,0);expect(m.englishLevel).toBe('B1');expect(m.placementStart).toBe(7);expect(m.placement).toBeNull();expect(m.settings.minutes).toBe(20)});
 it('garbage input migrates to a clean initial state',()=>{const m=migrateProgress(null,0);expect(m).toEqual(initial())});
});
