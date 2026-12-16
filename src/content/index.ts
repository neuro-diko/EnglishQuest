import examVocabulary from './ielts/vocabulary.json';
import readingVocabulary from './reading-words.json';
import grammar from './grammar.json';import vocabulary from './words.json';import texts from './readings.json';import audio from './listening.json';import prompts from './writing.json';import route from './modules.json';
import type {Topic,Word,Reading,Exercise,Module,Tense,IrregularVerb} from '../types';import tenseList from './tenses.json';import verbList from './irregular-verbs.json';import bank from './placement.json';import type {PlacementQuestion} from '../lib/placement';
export const topics=grammar as Topic[];/** Legacy `translation` is kept; when a word only has meanings, translation is derived from meanings[0]. */
export function normalizeWord(w:Partial<Word>&Pick<Word,'id'|'word'>):Word{const translation=w.translation||w.meanings?.[0]?.translation||'';return {ipa:'',example:'',theme:'',...w,translation} as Word}
export const words=([...vocabulary,...readingVocabulary,...examVocabulary] as Partial<Word>[]).map(w=>normalizeWord(w as Word));export const readings=texts as Reading[];export const listening=audio as Exercise[];export const writing=prompts as Exercise[];export const modules=route as Module[];
export const allExercises=[...topics.flatMap(t=>t.exercises),...listening,...readings.flatMap(r=>r.questions),...writing];
export const themes=[...new Set(words.map(w=>w.theme))];
/** Adaptive placement bank (A1–C1), see lib/placement.ts. */
export const placementBank=bank as PlacementQuestion[];

export const tenses=tenseList as Tense[];
export const irregularVerbs=verbList as IrregularVerb[];
