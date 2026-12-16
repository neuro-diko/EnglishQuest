import {levelRank,type PlacementOutcome} from './placement';
import type {Module,Topic} from '../types';
import {modules,topics} from '../content';
import type {Progress} from '../store';
export interface CourseStep{url:string;title:string;moduleId:string}
export function nextCourseActivity(s:Pick<Progress,'placementStart'|'lessons'|'moduleScores'|'moduleParts'>):CourseStep|null{
 for(const m of modules.slice(s.placementStart)){
  if(s.moduleScores[m.id])continue;
  const topic=m.topics.find(t=>!s.lessons.includes(t));
  if(topic)return {url:`/session?mode=lesson&topic=${topic}&module=${m.id}`,title:topics.find(t=>t.id===topic)?.title??topic,moduleId:m.id};
  for(const part of ['reading','listening','writing'])if(!s.moduleParts[m.id]?.includes(part))return {url:`/session?mode=${part}&module=${m.id}`,title:({reading:'Чтение',listening:'Аудирование',writing:'Письмо'} as Record<string,string>)[part]+' · '+m.title,moduleId:m.id};
  return {url:`/session?mode=module&module=${m.id}`,title:'Итоговый тест · '+m.title,moduleId:m.id};
 }
 return null;
}
export function earnsLesson(mode:string,questionCount:number,correctCount:number){return ['lesson','practice'].includes(mode)&&questionCount>=5&&correctCount/questionCount>=.8}

export type TopicStatus='mastered'|'review'|'learn';
export interface RouteTopic{id:string;title:string;level:string;status:TopicStatus;reason:string}
/**
 * Personal route from the placement result, in CEFR order (stable within a level).
 * - completed lesson → mastered;
 * - topic at or below the placed level: weak in the test → review, otherwise mastered;
 * - topic above the placed level → learn (also when one answer happened to be right).
 */
export function buildRoute(p:Pick<PlacementOutcome,'level'|'breakdown'>|null,lessons:string[],list:Pick<Topic,'id'|'title'|'level'>[]=topics):RouteTopic[]{
 const placed=p?levelRank(p.level):levelRank('A1 (start)');
 return list.map((t,i)=>({t,i})).sort((a,b)=>levelRank(a.t.level)-levelRank(b.t.level)||a.i-b.i).map(({t})=>{
  const score=p?.breakdown[t.id];
  if(lessons.includes(t.id))return {id:t.id,title:t.title,level:t.level,status:'mastered' as const,reason:'Тема пройдена'};
  if(levelRank(t.level)<=placed){if(score?.status==='weak')return {id:t.id,title:t.title,level:t.level,status:'review' as const,reason:`В тесте: ${score.correct} из ${score.total}`};return {id:t.id,title:t.title,level:t.level,status:'mastered' as const,reason:score?`В тесте: ${score.correct} из ${score.total}`:'Ниже твоего уровня'}}
  return {id:t.id,title:t.title,level:t.level,status:'learn' as const,reason:score?.status==='weak'?`В тесте: ${score.correct} из ${score.total}`:'Новая тема'};
 });
}
/** First module that still has a topic to review or learn; all mastered → last module. */
export function startModule(route:RouteTopic[],list:Module[]=modules){const todo=new Set(route.filter(r=>r.status!=='mastered').map(r=>r.id));const i=list.findIndex(m=>m.topics.some(t=>todo.has(t)));return i>=0?i:Math.max(0,list.length-1)}
/** Modules whose level matches the learner's level (± the next step) — highlighted on the home screen. */
export function modulesForLevel(level:string,list:Module[]=modules){const r=levelRank(level);return list.filter(m=>{const k=levelRank(m.level);return k>=r-1&&k<=r+2})}
export type RouteFilter='todo'|TopicStatus|'all';
/** Home-screen filter: «todo» = review first, then learn (CEFR order kept inside each group). */
export function filterRoute(route:RouteTopic[],f:RouteFilter):RouteTopic[]{if(f==='all')return route;if(f==='todo')return [...route.filter(r=>r.status==='review'),...route.filter(r=>r.status==='learn')];return route.filter(r=>r.status===f)}
export function routeCounts(route:RouteTopic[]){return {mastered:route.filter(r=>r.status==='mastered').length,review:route.filter(r=>r.status==='review').length,learn:route.filter(r=>r.status==='learn').length}}
/** Next CEFR steps after the learner's level, e.g. "A2" → ["A2","B1","B2"]; C1 → ["C1"]. */
export function levelPath(level:string,steps=2):string[]{const base=['A1','A2','B1','B2','C1'];const clean=level.replace(/[^ABC12]/g,'').slice(0,2);const i=Math.max(0,base.indexOf(clean));return base.slice(i,i+1+steps)}
/** Rule panel is a learning aid: on in lessons/daily/module/practice/mistakes, never in the placement test. */
export function rulesVisible(mode:string){return !['placement','diagnostic','diagnostic-plus'].includes(mode)}
