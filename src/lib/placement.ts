/**
 * Adaptive CEFR placement test (pure logic, no React / store).
 *
 * Flow: start at A1. Each level gets a main block of 8 random questions.
 *  - ≥75% (6+/8) → level passed, go to the next level (up to C1; a perfect run never stops early);
 *  - <50% (≤3/8) → stop;
 *  - otherwise (4–5/8) → 4 clarifying questions at the same level, then decide on all 12: ≥75% (9+/12) pass, else stop.
 * Result = last passed level, or "A1 (start)" when even A1 was not passed.
 *
 * Why A1 and not A2: the route must be able to say "start from zero" honestly. A strong learner
 * spends ~2 minutes on the A1 block, while starting at A2 would leave "failed A2" ambiguous
 * (is it A1 or below?). The cost is small, the result is cleaner.
 */
import {rngFrom,shuffle,type Rng} from './shuffle';

export const CEFR=['A1','A2','B1','B2','C1'] as const;
export type Cefr=typeof CEFR[number];
export type PlacementSkill='grammar'|'vocabulary'|'listening';
export const START_LABEL='A1 (start)';

export interface PlacementQuestion {id:string;level:Cefr;skill:PlacementSkill;topic:string;type:'choice'|'listening';prompt:string;audio?:string;options:string[];answer:string[];explanation:string}
export interface PlacementAnswer {id:string;level:Cefr;skill:PlacementSkill;topic:string;ok:boolean}
export interface PlacementState {
 seed:string;
 /** index in CEFR of the level being tested */
 level:number;
 stage:'main'|'extra';
 /** ids of the current block, in order */
 block:string[];
 /** position inside the current block */
 pos:number;
 answers:PlacementAnswer[];
 passed:Cefr[];
 done:boolean;
 /** draws made so far, to keep the RNG stream reproducible */
 draws:number;
}
export interface TopicScore {correct:number;total:number;status:'strong'|'weak'}
export interface PlacementOutcome {
 /** last passed CEFR level, or START_LABEL */
 level:string;
 passed:Cefr[];
 /** level where the test stopped (first not-passed), null if C1 passed */
 stoppedAt:Cefr|null;
 correct:number;total:number;
 breakdown:Record<string,TopicScore>;
 strong:string[];weak:string[];
 date?:string;
}

export const MAIN_BLOCK=8,EXTRA_BLOCK=4,PASS=.75,STOP=.5;
/** Skill mix per block: the remaining slots fall back to any skill if a level runs short. */
const MIX:Record<'main'|'extra',[PlacementSkill,number][]>={main:[['grammar',5],['vocabulary',2],['listening',1]],extra:[['grammar',2],['vocabulary',1],['listening',1]]};

/** Random block: stratified by skill, no repeats of anything already asked, final order shuffled. */
export function drawBlock(bank:PlacementQuestion[],level:Cefr,stage:'main'|'extra',exclude:Set<string>,rng:Rng):string[]{
 const pool=bank.filter(q=>q.level===level&&!exclude.has(q.id));const size=stage==='main'?MAIN_BLOCK:EXTRA_BLOCK;const picked:PlacementQuestion[]=[];
 for(const [skill,n] of MIX[stage])picked.push(...shuffle(pool.filter(q=>q.skill===skill),rng).slice(0,n));
 if(picked.length<size)picked.push(...shuffle(pool.filter(q=>!picked.includes(q)),rng).slice(0,size-picked.length));
 return shuffle(picked.slice(0,size),rng).map(q=>q.id);
}

/** RNG for draw number `n` of a run: reproducible from the seed alone. */
const rngFor=(seed:string,n:number)=>rngFrom(`${seed}:${n}`);

export function startPlacement(bank:PlacementQuestion[],seed:string=String(Date.now())):PlacementState{
 return {seed,level:0,stage:'main',block:drawBlock(bank,CEFR[0],'main',new Set(),rngFor(seed,0)),pos:0,answers:[],passed:[],done:false,draws:1};
}

export function currentQuestion(state:PlacementState,bank:PlacementQuestion[]):PlacementQuestion|null{
 if(state.done)return null;const id=state.block[state.pos];return bank.find(q=>q.id===id)??null;
}

/** Decision after a block. `correct`/`total` cover the main block, or main+extra after the clarifying block. */
export function decide(correct:number,total:number,stage:'main'|'extra'):'pass'|'stop'|'extra'{
 const r=total?correct/total:0;if(r>=PASS)return 'pass';if(stage==='extra'||r<STOP)return 'stop';return 'extra';
}

export function answerPlacement(state:PlacementState,bank:PlacementQuestion[],ok:boolean):PlacementState{
 const q=currentQuestion(state,bank);if(!q)return state;
 const answers=[...state.answers,{id:q.id,level:q.level,skill:q.skill,topic:q.topic,ok}];
 const pos=state.pos+1;if(pos<state.block.length)return {...state,answers,pos};
 const level=CEFR[state.level];const atLevel=answers.filter(a=>a.level===level);const correct=atLevel.filter(a=>a.ok).length;
 const verdict=decide(correct,atLevel.length,state.stage);const asked=new Set(answers.map(a=>a.id));
 if(verdict==='extra'){
  const block=drawBlock(bank,level,'extra',asked,rngFor(state.seed,state.draws));
  if(block.length)return {...state,answers,stage:'extra',block,pos:0,draws:state.draws+1};
  // bank exhausted: decide on what we have
  return {...state,answers,done:true};
 }
 if(verdict==='stop')return {...state,answers,done:true};
 const passed=[...state.passed,level];const next=state.level+1;
 if(next>=CEFR.length)return {...state,answers,passed,done:true};
 const block=drawBlock(bank,CEFR[next],'main',asked,rngFor(state.seed,state.draws));
 if(!block.length)return {...state,answers,passed,done:true};
 return {...state,answers,passed,level:next,stage:'main',block,pos:0,draws:state.draws+1};
}

/** Per-topic score: strong = at least 2/3 right (a single right answer counts as strong). */
export function topicBreakdown(answers:PlacementAnswer[]):Record<string,TopicScore>{
 const out:Record<string,TopicScore>={};
 for(const a of answers){const t=out[a.topic]??{correct:0,total:0,status:'weak' as const};t.correct+=Number(a.ok);t.total++;out[a.topic]=t}
 for(const t of Object.values(out))t.status=t.correct/t.total>=2/3?'strong':'weak';
 return out;
}

export function placementOutcome(state:PlacementState):PlacementOutcome{
 const breakdown=topicBreakdown(state.answers);const last=state.passed[state.passed.length-1];
 const stoppedAt=state.passed.length>=CEFR.length?null:CEFR[state.passed.length];
 const grammar=Object.entries(breakdown).filter(([t])=>t!=='vocabulary'&&t!=='listening');
 return {level:last??START_LABEL,passed:state.passed,stoppedAt,correct:state.answers.filter(a=>a.ok).length,total:state.answers.length,breakdown,
  strong:grammar.filter(([,v])=>v.status==='strong').map(([t])=>t),weak:grammar.filter(([,v])=>v.status==='weak').map(([t])=>t)};
}

/** Run a whole test with an answer oracle — used by tests and for simulations. */
export function simulate(bank:PlacementQuestion[],answer:(q:PlacementQuestion,i:number)=>boolean,seed='sim'){
 let s=startPlacement(bank,seed);let i=0;const asked:PlacementQuestion[]=[];
 for(let q=currentQuestion(s,bank);q&&i<500;q=currentQuestion(s,bank)){asked.push(q);s=answerPlacement(s,bank,answer(q,i++))}
 return {state:s,asked,outcome:placementOutcome(s)};
}

/** Order of CEFR-like labels used across the app, incl. module levels with "+". */
const RANK=['A1 (start)','A1','A2','A2+','B1','B1+','B2','B2+','C1','C2'];
export function levelRank(level:string){const i=RANK.indexOf(level);if(i>=0)return i;const base=RANK.indexOf(level.replace(/[^ABC12+]/g,''));return base>=0?base:0}
