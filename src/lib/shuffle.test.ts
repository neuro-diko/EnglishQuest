import {describe,it,expect} from 'vitest';
import {shuffle,shuffleFor,mulberry32,rngFrom,sample,hashString} from './shuffle';
describe('shuffle',()=>{
 it('is a permutation and does not mutate input',()=>{const a=[1,2,3,4,5,6,7,8];const b=shuffle(a,mulberry32(1));expect(a).toEqual([1,2,3,4,5,6,7,8]);expect([...b].sort((x,y)=>x-y)).toEqual(a)});
 it('is deterministic for the same seed',()=>{const a=Array.from({length:20},(_,i)=>i);expect(shuffle(a,rngFrom('seed'))).toEqual(shuffle(a,rngFrom('seed')));expect(shuffle(a,rngFrom('seed'))).not.toEqual(shuffle(a,rngFrom('other')))});
 it('is not alphabetical: the correct option lands in every position across items',()=>{const pos=new Set<number>();for(let k=0;k<60;k++){const opts=['works','is working','work','worked'];pos.add(shuffleFor(opts,'item-'+k,7).findIndex(o=>o.v==='works'))}expect(pos).toEqual(new Set([0,1,2,3]))});
 it('is roughly uniform (Fisher–Yates, no sort bias)',()=>{const rng=mulberry32(42);const counts=[0,0,0];for(let k=0;k<3000;k++)counts[shuffle(['a','b','c'],rng).indexOf('a')]++;for(const c of counts)expect(c).toBeGreaterThan(850)});
 it('shuffleFor keeps original indexes and is stable per key+salt',()=>{const r1=shuffleFor(['x','y','z'],'q1',3),r2=shuffleFor(['x','y','z'],'q1',3);expect(r1).toEqual(r2);for(const {v,i} of r1)expect(['x','y','z'][i]).toBe(v)});
 it('sample returns distinct items',()=>{const s=sample([1,2,3,4,5],3,mulberry32(9));expect(new Set(s).size).toBe(3);expect(sample([1,2],5,mulberry32(1))).toHaveLength(2)});
 it('hashString is stable',()=>{expect(hashString('abc')).toBe(hashString('abc'));expect(hashString('abc')).not.toBe(hashString('abd'))});
});
