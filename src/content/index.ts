import examVocabulary from './ielts/vocabulary.json';
import readingVocabulary from './reading-words.json';
import grammar from './grammar.json';import vocabulary from './words.json';import texts from './readings.json';import audio from './listening.json';import prompts from './writing.json';import route from './modules.json';
import type {Topic,Word,Reading,Exercise,Module} from '../types';
export const topics=grammar as Topic[];export const words=[...vocabulary,...readingVocabulary,...examVocabulary] as Word[];export const readings=texts as Reading[];export const listening=audio as Exercise[];export const writing=prompts as Exercise[];export const modules=route as Module[];
export const allExercises=[...topics.flatMap(t=>t.exercises),...listening,...readings.flatMap(r=>r.questions),...writing];
export const themes=[...new Set(words.map(w=>w.theme))];
const baseTopics=topics.slice(0,14);
/** Index of the first module the base diagnostic does not cover; the extended check starts here. */
export const extendedFrom=Math.max(0,modules.findIndex(m=>m.topics.every(t=>!baseTopics.some(b=>b.id===t))));
export const diagnostic:Exercise[]=[...baseTopics.flatMap(t=>t.exercises.filter(e=>e.type==='choice').slice(0,1)),...words.filter((_,i)=>i%70===0).slice(0,5).map((w,i)=>({id:'diagnostic-word-'+w.id,topic:'vocabulary',type:'choice' as const,prompt:`Что означает «${w.word}»?`,answer:[w.translation],options:[w.translation,...words.slice(i*5+1,i*5+3).map(x=>x.translation)].sort(),explanation:w.example})),...listening.slice(0,5)];

/** Extended placement check (B1+–B2): two choice items per topic of the modules the base check does not cover. */
export const diagnosticPlus:Exercise[]=modules.slice(extendedFrom).flatMap(m=>m.topics).flatMap(id=>(topics.find(t=>t.id===id)?.exercises??[]).filter(e=>e.type==='choice').slice(0,2));
