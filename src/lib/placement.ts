import type {Module} from '../types';

export interface PlacementResult {topic:string;ok:boolean;grammar?:boolean}
export interface Placement {
 /** index in modules where the route starts */
 start:number;
 /** CEFR label of the start module */
 level:string;
 /** every tested grammar topic answered correctly */
 allCorrect:boolean;
 /** index of the last module the check covered (-1 if none) */
 lastCovered:number;
 /** topics answered wrong, in route order */
 weakTopics:string[];
}

/**
 * Placement from per-topic results mapped onto the module route.
 * Start = first module that has a wrong answer for one of its topics.
 * If everything tested is correct, start at the highest covered module (its level is the ceiling of the check).
 * Non-grammar items (vocabulary, listening) are ignored when `grammar===false`.
 */
export function placementFrom(results:PlacementResult[],route:Module[],from=0):Placement{
 const graded=results.filter(r=>r.grammar!==false);
 let firstWrong=-1,lastCovered=-1;const weakTopics:string[]=[];
 route.forEach((m,i)=>{
  if(i<from)return;
  const rs=graded.filter(r=>m.topics.includes(r.topic));
  if(!rs.length)return;
  lastCovered=i;
  const wrong=rs.filter(r=>!r.ok);
  wrong.forEach(r=>{if(!weakTopics.includes(r.topic))weakTopics.push(r.topic)});
  if(wrong.length&&firstWrong<0)firstWrong=i;
 });
 const allCorrect=lastCovered>=0&&firstWrong<0;
 const start=firstWrong>=0?firstWrong:lastCovered>=0?lastCovered:from;
 return {start,level:route[start]?.level??'A2',allCorrect,lastCovered,weakTopics};
}
