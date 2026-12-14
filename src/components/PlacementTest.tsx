import {useEffect,useMemo,useState} from 'react';import {Link,useNavigate} from 'react-router-dom';import {ArrowLeft,ArrowRight,BookOpen,Trophy} from 'lucide-react';
import Exercise from './Exercise';import {placementBank,topics,modules} from '../content';
import {startPlacement,currentQuestion,answerPlacement,placementOutcome,CEFR,MAIN_BLOCK,type PlacementState} from '../lib/placement';
import {buildRoute,nextCourseActivity} from '../lib/course';import {useProgress} from '../store';import type {Exercise as Item} from '../types';

const topicName=(id:string)=>topics.find(t=>t.id===id)?.title??({'to-be':'Глагол to be',pronouns:'Местоимения','there-is':'There is / there are',can:'Can / can\'t',cleft:'Cleft sentences',subjunctive:'Subjunctive','participle-clauses':'Participle clauses','advanced-modals':'Модальные глаголы (C1)','unreal-past':'Unreal past (It\'s time…, I\'d rather…)'} as Record<string,string>)[id]??id;
const LEVEL_TEXT:Record<string,string>={'A1 (start)':'Начнём с самых основ — так база будет крепкой.',A1:'Базовые фразы и простые времена уже понятны. Дальше — уверенный A2.',A2:'Ты справляешься с повседневными темами. Следующая цель — B1.',B1:'Самостоятельный уровень: можно говорить на знакомые темы. Дальше — B2.',B2:'Уверенный уровень. Впереди тонкости C1.',C1:'Продвинутый уровень: тест пройден до самого верха.'};

/** Adaptive placement: blocks of 8 per level from A1 to C1 (lib/placement.ts). */
export default function PlacementTest(){
 const navigate=useNavigate();const apply=useProgress(s=>s.applyPlacement);
 const [state,setState]=useState<PlacementState|null>(null);const [saved,setSaved]=useState(false);
 const q=state?currentQuestion(state,placementBank):null;
 const item=useMemo<Item|null>(()=>q?{id:q.id,topic:q.topic,type:q.type,prompt:q.prompt,audio:q.audio,options:q.options,answer:q.answer,explanation:q.explanation}:null,[q]);
 const outcome=state?.done?placementOutcome(state):null;
 useEffect(()=>{if(outcome&&!saved){apply(outcome);setSaved(true)}},[outcome,saved,apply]);
 const s=useProgress();const route=outcome?buildRoute(outcome,s.lessons):[];const next=outcome?nextCourseActivity(s):null;
 return <div className="session-page"><Link className="back" to="/"><ArrowLeft size={18}/>В кабинет</Link><h1>Определяем твой уровень</h1>
 {!state?<div className="panel session-intro"><div className="big-icon lavender"><BookOpen size={30}/></div><h2>Адаптивный тест A1–C1</h2>
  <p>Начинаем с A1. На каждом уровне — {MAIN_BLOCK} вопросов: грамматика, лексика и аудирование. Если уровень даётся легко, тест переходит выше; если трудно — останавливается. Иногда понадобятся 4 уточняющих вопроса.</p>
  <p>Отвечай без подсказок и словаря: верные ответы тест не показывает, чтобы не подсказывать в следующих вопросах. Обычно это занимает 5–15 минут. Результат — ориентир для маршрута, а не сертификат.</p>
  <button className="btn" onClick={()=>setState(startPlacement(placementBank))}>Начать тест<ArrowRight size={18}/></button></div>
 :outcome?<div className="session-finish panel placement-result"><div className="big-icon mint"><Trophy size={42}/></div><h2>Твой уровень: {outcome.level}</h2><p>{LEVEL_TEXT[outcome.level]}</p>
  <div className="placement-levels">{CEFR.map(l=><span key={l} className={outcome.passed.includes(l)?'passed':l===outcome.stoppedAt?'stopped':'untested'}>{l}</span>)}</div>
  <p>{outcome.correct} из {outcome.total} ответов верны.</p>
  {outcome.strong.length>0&&<p><b>Сильные темы:</b> {outcome.strong.map(topicName).join(', ')}</p>}
  {outcome.weak.length>0&&<p><b>Стоит подтянуть:</b> {outcome.weak.map(topicName).join(', ')}</p>}
  <p>Маршрут: {route.filter(r=>r.status==='mastered').length} тем освоено, {route.filter(r=>r.status==='review').length} — повторить, {route.filter(r=>r.status==='learn').length} — изучить. Старт: модуль «{modules[s.placementStart]?.title}» ({modules[s.placementStart]?.level}).</p>
  <p className="muted">Результат — ориентир для занятий, а не официальный сертификат.</p>
  <div className="actions">{next?<button className="btn" onClick={()=>navigate(next.url)}>Начать: {next.title}<ArrowRight size={18}/></button>:<Link className="btn" to="/path">К маршруту<ArrowRight size={18}/></Link>}<Link className="btn secondary" to="/path">Мой маршрут</Link><button className="btn secondary" onClick={()=>{setState(null);setSaved(false)}}>Пройти заново</button></div></div>
 :item&&state?<div className="panel"><Exercise key={state.answers.length} item={item} index={state.pos} total={state.block.length} record={false} feedback={false} label={`Уровень ${CEFR[state.level]}${state.stage==='extra'?' · уточняющие':''} · вопрос ${state.pos+1} из ${state.block.length}`} onAnswer={ok=>setState(st=>st&&answerPlacement(st,placementBank,ok))} onNext={()=>{}}/></div>:null}
 </div>}
