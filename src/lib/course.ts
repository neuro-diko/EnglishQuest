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
