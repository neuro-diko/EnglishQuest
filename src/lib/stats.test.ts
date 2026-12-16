import {describe,it,expect} from 'vitest';
import {mergeTopicStats,topicLabel,PLACEMENT_ONLY} from './stats';
import {topics,placementBank} from '../content';
describe('topic stats',()=>{
 it('merges vocab/vocabulary into one «Лексика» row and keeps conversation separate',()=>{const r=mergeTopicStats({vocab:{correct:1,total:2},vocabulary:{correct:2,total:3},conversation:{correct:1,total:1}});expect(r['Лексика']).toEqual({correct:3,total:5});expect(r['Разговорная практика']).toEqual({correct:1,total:1})});
 it('every grammar topic of the placement bank has a real title (placement results are not lumped into «Лексика»)',()=>{const ids=new Set(placementBank.filter(q=>q.skill==='grammar').map(q=>q.topic));for(const id of ids)expect(topics.some(t=>t.id===id)||id in PLACEMENT_ONLY,id).toBe(true);expect(topicLabel('cleft')).toBe('Cleft sentences');expect(topicLabel(topics[0].id)).toBe(topics[0].title)});
});
