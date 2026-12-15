import type {Word} from '../types';import {meaningsOf} from '../lib/words';
export const POS_LABEL:Record<string,string>={n:'сущ.',v:'гл.',adj:'прил.',adv:'нареч.',prep:'предл.',phr:'фраз. гл.',expr:'выраж.',pron:'мест.',conj:'союз',num:'числ.',det:'опред.',int:'межд.',name:'имя'};
/** Dictionary details: all meanings (main first) with part of speech and example, synonyms, related words, homonyms. */
export function WordDetails({w,skipMain=false}:{w:Word;skipMain?:boolean}){const all=meaningsOf(w);const list=skipMain?all.slice(1):all;return <div className="word-details">
 {list.length>0&&<ol className="word-meanings" start={skipMain?2:1}>{list.map((m,i)=><li key={i}>{m.partOfSpeech&&<i className="pos">{POS_LABEL[m.partOfSpeech]??m.partOfSpeech}</i>} <b>{m.translation}</b>{m.example&&<span lang="en"> — {m.example}</span>}</li>)}</ol>}
 {!!w.synonyms?.length&&<p><span className="word-label">Синонимы:</span> <span lang="en">{w.synonyms.join(', ')}</span></p>}
 {!!w.related?.length&&<p><span className="word-label">Связанные слова:</span> <span lang="en">{w.related.join(', ')}</span></p>}
 {!!w.homonyms?.length&&<p><span className="word-label">Не путай:</span> {w.homonyms.map(h=><span key={h.word}><b lang="en">{h.word}</b> — {h.note}. </span>)}</p>}
</div>}
export function hasDetails(w:Word){return meaningsOf(w).length>1||!!w.synonyms?.length||!!w.related?.length||!!w.homonyms?.length}
