import {normalize,localDate} from '../../lib/game';import type {Attempt,ExamProfile,ExamQuestion,ExamSkill} from './types';
export const countWords=(text:string)=>text.trim()?text.trim().split(/\s+/).length:0;
export function questionCorrect(q:ExamQuestion,given:string){return (!q.maxWords||countWords(given)<=q.maxWords)&&q.answer.some(a=>normalize(a)===normalize(given))}
export function remaining(deadline:number|null,now=Date.now()){return deadline===null?null:Math.max(0,Math.ceil((deadline-now)/1000))}
// Approximate training conversion; official thresholds vary between test versions.
export function approximateBand(score:number,total:number,skill:'Listening'|'Reading',variant:string){if(total!==40)return null;const thresholds=skill==='Reading'&&variant==='general'?[[0,0],[1,1],[2,1.5],[3,2],[4,2.5],[6,3],[9,3.5],[15,4],[19,4.5],[23,5],[27,5.5],[30,6],[32,6.5],[34,7],[36,7.5],[37,8],[39,8.5],[40,9]]:[[0,0],[1,1],[2,1.5],[3,2],[4,2.5],[6,3],[8,3.5],[10,4],[13,4.5],[16,5],[20,5.5],[23,6],[27,6.5],[30,7],[33,7.5],[35,8],[37,8.5],[39,9]];return thresholds.filter(([n])=>score>=n).at(-1)?.[1]??0}
export function writingBand(criteria:{band:number|null}[],text:string,minWords:number){if(countWords(text)<minWords||criteria.length!==4||criteria.some(c=>c.band===null))return null;return Math.round(criteria.reduce((s,c)=>s+c.band!,0)/4*2)/2}
export function writingCombined(task1:number|null,task2:number|null){return task1===null||task2===null?null:Math.round((task1+2*task2)/3*2)/2}
export function dailyPlan(profile:ExamProfile|null,attempts:Attempt[],day=localDate()):{skill:ExamSkill;minutes:number;title:string;mode:'practice'|'exam'}[]{
 const duration=profile?.minutes??20,target=profile?.target??6.5,skills:ExamSkill[]=['Reading','Listening','Writing','Speaking'];
 const days=daysToExam(profile?.date??'',day),urgent=days!==null&&days>2&&days<=14,rest=days!==null&&days<=2&&days>=0;
 const rotation=Number(day.replaceAll('-',''))%4;
 const measured=skills.map((skill,i)=>{const latest=attempts.filter(a=>a.status==='submitted'&&a.skill===skill&&(!profile||a.variant===profile.variant)).sort((a,b)=>(b.submitted??0)-(a.submitted??0))[0];const estimate=latest?.band??(latest?.total?latest.correct!/latest.total*9:null);const gap=estimate===null?1:Math.max(.25,target-estimate);return {skill,gap,seen:!!latest,priority:gap*((skill==='Writing'||skill==='Speaking')&&target>=7?1.15:1),rotation:(i-rotation+4)%4}});
 const hasEvidence=measured.some(s=>s.seen);measured.sort((a,b)=>hasEvidence?b.priority-a.priority||a.rotation-b.rotation:a.rotation-b.rotation);
 const first=measured[0],second=measured[1];const share=urgent?.65:rest?.5:Math.min(.7,Math.max(.45,.5+(first.gap/(first.gap+second.gap)-.5)*.5));
 const title=rest?'Лёгкое повторение перед экзаменом':urgent?'Экзамен близко: практика с таймером':!hasEvidence?'Первая проба: узнаём твой уровень':days!==null&&days>60?'Укрепляем основу до экзамена':'Работаем над разрывом до цели '+target;
 return [{skill:first.skill,minutes:Math.ceil(duration*share),title,mode:urgent?'exam':'practice'},{skill:second.skill,minutes:duration-Math.ceil(duration*share),title:rest?'Повторяем знакомое':'Закрепляем второй навык',mode:'practice'}];
}
export function daysToExam(date:string,today=localDate()){if(!date)return null;const d=Date.parse(date+'T12:00:00'),t=Date.parse(today+'T12:00:00');return Number.isFinite(d)?Math.round((d-t)/86400000):null}

export function completeWritingCriteria(criteria:{name:string;band:number|null;reason:string}[],task:1|2){const expected=[task===1?'Task Achievement':'Task Response','Coherence and Cohesion','Lexical Resource','Grammatical Range and Accuracy'];return criteria.length===4&&expected.every(name=>criteria.filter(c=>c.name===name).length===1)}

export function safeWritingCriteria(criteria:{name:string;band:number|null;reason:string}[],task:1|2,text:string,minWords:number){const complete=completeWritingCriteria(criteria,task)&&countWords(text)>=minWords;return criteria.map(c=>({...c,band:complete?c.band:null}))}
