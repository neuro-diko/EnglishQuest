import {describe,it,expect} from 'vitest';
import {buildRoute,startModule,modulesForLevel,filterRoute,routeCounts,levelPath} from './course';
import {topics,modules} from '../content';
import {levelRank} from './placement';
const out=(level:string,breakdown:Record<string,{correct:number;total:number;status:'strong'|'weak'}>={})=>({level,breakdown});
describe('personal route from placement',()=>{
 it('keeps CEFR order',()=>{const r=buildRoute(out('B1'),[]);for(let i=1;i<r.length;i++)expect(levelRank(r[i].level)).toBeGreaterThanOrEqual(levelRank(r[i-1].level))});
 it('covers every topic once',()=>{const r=buildRoute(out('A2'),[]);expect(new Set(r.map(x=>x.id)).size).toBe(topics.length)});
 it('below/at level → mastered, above → learn',()=>{const r=buildRoute(out('A2'),[]);expect(r.find(x=>x.id==='present')!.status).toBe('mastered');expect(r.find(x=>x.id==='passive')!.status).toBe('learn')});
 it('weak topic at level → review',()=>{const r=buildRoute(out('B1',{articles:{correct:1,total:3,status:'weak'}}),[]);expect(r.find(x=>x.id==='articles')!.status).toBe('review');expect(r.find(x=>x.id==='articles')!.reason).toContain('1 из 3')});
 it('weak topic above level stays learn',()=>{const r=buildRoute(out('A2',{passive:{correct:0,total:2,status:'weak'}}),[]);expect(r.find(x=>x.id==='passive')!.status).toBe('learn')});
 it('completed lesson → mastered even above level',()=>{const r=buildRoute(out('A1 (start)'),['passive']);expect(r.find(x=>x.id==='passive')!.status).toBe('mastered')});
 it('no placement → everything from A1 is learn',()=>{const r=buildRoute(null,[]);expect(r.every(x=>x.status==='learn')).toBe(true)});
 it('C1 → all mastered, start at last module',()=>{const r=buildRoute(out('C1'),[]);expect(routeCounts(r).learn+routeCounts(r).review).toBe(0);expect(startModule(r)).toBe(modules.length-1)});
 it('start module = first module with something to do',()=>{const r=buildRoute(out('A2',{articles:{correct:0,total:2,status:'weak'}}),[]);expect(modules[startModule(r)].topics).toContain('articles')});
 it('filters: todo = review before learn',()=>{const r=buildRoute(out('B1',{articles:{correct:0,total:2,status:'weak'}}),[]);const t=filterRoute(r,'todo');expect(t[0].id).toBe('articles');expect(t.every(x=>x.status!=='mastered')).toBe(true);expect(filterRoute(r,'all')).toHaveLength(r.length);expect(filterRoute(r,'mastered').every(x=>x.status==='mastered')).toBe(true)});
 it('modules for level are near the level',()=>{const m=modulesForLevel('B1');expect(m.length).toBeGreaterThan(0);expect(m.every(x=>Math.abs(levelRank(x.level)-levelRank('B1'))<=2)).toBe(true);expect(m.some(x=>x.level==='A2')).toBe(false)});
 it('level path',()=>{expect(levelPath('A2')).toEqual(['A2','B1','B2']);expect(levelPath('C1')).toEqual(['C1']);expect(levelPath('A1 (start)')[0]).toBe('A1');expect(levelPath('B1+')).toEqual(['B1','B2','C1'])});
});
