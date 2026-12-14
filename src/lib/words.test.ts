import {it,expect} from 'vitest';
import {wordOptions,mainTranslation,meaningsOf} from './words';
import {words} from '../content';
it('word options: answer + 3 distinct distractors, deterministic per word',()=>{for(const w of words.slice(0,50)){const o=wordOptions(w);expect(o[0]).toBe(mainTranslation(w));expect(new Set(o).size).toBe(4);expect(wordOptions(w)).toEqual(o)}});
it('meanings fall back to legacy translation',()=>{const w={id:'x',word:'x',ipa:'',translation:'икс',example:'An x.',theme:'t'};expect(mainTranslation(w)).toBe('икс');expect(meaningsOf(w)[0].translation).toBe('икс');expect(mainTranslation({...w,meanings:[{translation:'книга',partOfSpeech:'noun'}]})).toBe('книга')});
