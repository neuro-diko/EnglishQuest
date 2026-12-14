import type {Word,WordMeaning} from '../types';
import {rngFrom,sample,type Rng} from './shuffle';
import {words as allWords} from '../content';

/** Main translation: meanings[0] when present, else the legacy `translation` field. */
export function mainTranslation(w:Pick<Word,'translation'|'meanings'>){return w.meanings?.[0]?.translation??w.translation}

/** All meanings, falling back to a single meaning built from the legacy fields. */
export function meaningsOf(w:Word):WordMeaning[]{return w.meanings?.length?w.meanings:[{translation:w.translation,partOfSpeech:'',example:w.example}]}

/**
 * Options for a "what does X mean?" question: the main translation + 3 distractors
 * with different translations (same theme preferred), unordered — the UI shuffles them.
 */
export function wordOptions(w:Word,pool:Word[]=allWords,rng:Rng=rngFrom(w.id)):string[]{
 const answer=mainTranslation(w);
 const other=(list:Word[])=>[...new Set(list.filter(x=>x.id!==w.id).map(mainTranslation).filter(t=>t&&t!==answer))];
 const same=other(pool.filter(x=>x.theme===w.theme));
 const picked=sample(same,3,rng);
 if(picked.length<3)picked.push(...sample(other(pool).filter(t=>!picked.includes(t)),3-picked.length,rng));
 return [answer,...picked];
}
