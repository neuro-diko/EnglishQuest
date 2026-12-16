import {topics} from '../content';
type Stat={correct:number;total:number};
// Словарные задания пишутся под темами 'vocab' и 'vocabulary', а разговоры под 'conversation'. Склеиваем их, чтобы в статистике не было двух строк «Лексика».
// Темы, которые есть только в тесте уровня (A1 и C1), без урока в курсе. Без подписи они попадали бы в строку «Лексика».
export const PLACEMENT_ONLY:Record<string,string>={'to-be':'To be','pronouns':'Pronouns','there-is':'There is / there are','can':'Can / can’t','cleft':'Cleft sentences','subjunctive':'Subjunctive','participle-clauses':'Participle clauses','advanced-modals':'Advanced modals','unreal-past':'Unreal past'};
export const topicLabel=(id:string)=>topics.find(t=>t.id===id)?.title??PLACEMENT_ONLY[id]??(id==='conversation'?'Разговорная практика':'Лексика');
/** Topic accuracy grouped by visible label (duplicate rows merged). */
export function mergeTopicStats(stats:Record<string,Stat>):Record<string,Stat>{return Object.entries(stats).reduce<Record<string,Stat>>((acc,[id,v])=>{const label=topicLabel(id),was=acc[label]??{correct:0,total:0};acc[label]={correct:was.correct+v.correct,total:was.total+v.total};return acc},{})}
