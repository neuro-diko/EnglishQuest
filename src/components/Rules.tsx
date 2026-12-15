import type {Topic} from '../types';import {topics} from '../content';
/** Full rule for a topic: explanation, formula (+/−/?), time markers, exceptions, mistakes, examples with translation, comparison. */
export function FormulaBlock({t}:{t:Topic}){return t.formulaParts?<table className="formula-table"><caption>Формула</caption><tbody><tr><th scope="row" aria-label="Утверждение">+</th><td lang="en">{t.formulaParts.positive}</td></tr><tr><th scope="row" aria-label="Отрицание">−</th><td lang="en">{t.formulaParts.negative}</td></tr><tr><th scope="row" aria-label="Вопрос">?</th><td lang="en">{t.formulaParts.question}</td></tr></tbody></table>:<div className="formula">{t.formula}</div>}
export function RuleExtras({t}:{t:Topic}){const other=t.compareWith?.topic?topics.find(x=>x.id===t.compareWith!.topic):undefined;return <>
 {!!t.markers?.length&&<><h3>Маркеры времени и сигналы</h3><ul className="rule-markers">{t.markers.map(m=><li key={m}>{m}</li>)}</ul></>}
 {!!t.exceptions?.length&&<><h3>Исключения и особые случаи</h3><ul>{t.exceptions.map(m=><li key={m}>{m}</li>)}</ul></>}
 {t.compareWith&&<div className="rule-compare"><h3>Сравни: {t.compareWith.title}{other?` (тема «${other.title}»)`:''}</h3><p>{t.compareWith.text}</p>{!!t.compareWith.examples?.length&&<ul className="rule-examples">{t.compareWith.examples.map(e=><li key={e.en}><span lang="en">{e.en}</span> — {e.ru}</li>)}</ul>}</div>}</>}
export function RuleBody({t,compact=false}:{t:Topic;compact?:boolean}){return <div className="rule-body"><p className="rule-explanation">{t.explanation}</p><FormulaBlock t={t}/>
 {!!t.markers?.length&&<><h3>Маркеры времени и сигналы</h3><ul className="rule-markers">{t.markers.map(m=><li key={m}>{m}</li>)}</ul></>}
 {!!t.exceptions?.length&&<><h3>Исключения и особые случаи</h3><ul>{t.exceptions.map(m=><li key={m}>{m}</li>)}</ul></>}
 {t.mistakes.length>0&&<><h3>Частые ошибки</h3><ul>{t.mistakes.map(m=><li key={m}>{m}</li>)}</ul></>}
 {t.examples.length>0&&<><h3>Примеры</h3><ul className="rule-examples">{(compact?t.examples.slice(0,4):t.examples).map(e=><li key={e.en}><span lang="en">{e.en}</span> — {e.ru}</li>)}</ul></>}
 <RuleExtras t={{...t,markers:[],exceptions:[]}}/></div>}
