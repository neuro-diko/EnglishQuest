import {describe,it,expect} from 'vitest';
import {correct,checkGap,checkAnswer,normalize,expansions,clean} from './game';
describe('correct(): forgiving but strict on grammar',()=>{
 it('ignores case, extra spaces and trailing punctuation',()=>{expect(correct('  Is   Cooking!! ',['is cooking'])).toBe(true);expect(correct('is cooking.',['is cooking'])).toBe(true);expect(correct('is cooking?',['is cooking'])).toBe(true)});
 it('treats ’ ‘ ` and \' as the same apostrophe',()=>{for(const a of ["didn't","didn’t","didn`t","didn‘t"])expect(correct(a,['did not']),a).toBe(true)});
 it('accepts contracted and full forms in both directions',()=>{expect(correct("he's cooking",['he is cooking'])).toBe(true);expect(correct('he is cooking',["he's cooking"])).toBe(true);expect(correct("she's left",['she has left'])).toBe(true);expect(correct("I'd gone",['I had gone'])).toBe(true);expect(correct("I'd go",['I would go'])).toBe(true);expect(correct("they'll come",['they will come'])).toBe(true);expect(correct("we've seen",['we have seen'])).toBe(true);expect(correct("won't",['will not'])).toBe(true);expect(correct("can't",['cannot'])).toBe(true);expect(correct('can not',['cannot'])).toBe(true)});
 it('does not accept wrong forms',()=>{expect(correct('cooks',['is cooking'])).toBe(false);expect(correct("he's cooked",['he is cooking'])).toBe(false);expect(correct('',['is cooking'])).toBe(false);expect(correct('is',['is cooking'])).toBe(false)});
 it('keeps legacy canonical normalize',()=>{expect(normalize("mustn't")).toBe('must not');expect(normalize("I’m here.")).toBe('i am here');expect(clean('«Hello», he said.')).toBe('hello he said')});
 it('expansions branch on ambiguous \'s and \'d',()=>{expect(expansions("it's gone")).toEqual(new Set(['it is gone','it has gone']));expect(expansions("you'd")).toEqual(new Set(['you had','you would']))});
});
describe('gap answers compared in sentence context',()=>{
 const p='He ____ (cook) dinner at the moment.';
 it('accepts the blank, a bare contraction, or the blank with the subject repeated',()=>{for(const a of ['is cooking',"'s cooking","he's cooking",'he is cooking','He’s cooking'])expect(checkGap(p,a,['is cooking']),a).toBe(true)});
 it('rejects wrong forms even with the subject',()=>{for(const a of ['cooks','he cooks',"he's cook",'she is cooking'])expect(checkGap(p,a,['is cooking']),a).toBe(false)});
 it('works for negatives and questions',()=>{expect(checkGap('She ____ (not / like) coffee.',"doesn't like",['does not like'])).toBe(true);expect(checkGap('____ (she / arrive) yet?',"Has she arrived",['Has she arrived'])).toBe(true)});
 it('checkAnswer dispatches by type',()=>{expect(checkAnswer({type:'gap',prompt:p,answer:['is cooking']},"he's cooking")).toBe(true);expect(checkAnswer({type:'translate',prompt:'Он готовит.',answer:['He is cooking.']},"He's cooking")).toBe(true)});
});
