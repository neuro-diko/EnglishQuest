import type {TutorReply} from './tutor';
/** Bound each provider request without dropping words or splitting surrogate pairs. */
export function splitSpeech(text:string,limit=3000):string[]{
 if(limit<2)throw Error('Speech chunk limit must be at least 2');
 const chunks:string[]=[];let rest=text.trim();
 while(rest.length>limit){
  const head=rest.slice(0,limit+1);let cut=-1;
  for(const m of head.matchAll(/[.!?…]\s+|\n+/g))if(m.index!>=limit*.5&&m.index!<limit)cut=m.index!+m[0].length;
  if(cut<1||cut>limit)cut=head.lastIndexOf(' ',limit);
  if(cut<1)cut=limit;
  if(/[\uD800-\uDBFF]/.test(rest[cut-1]))cut--;
  chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();
 }
 if(rest)chunks.push(rest);return chunks;
}
export const QUEST_VOICE_SAMPLE='Я Quest, твой учитель английского. Пиши вопрос — я отвечу голосом. Let’s practise together.';
export function teacherSpeech(reply:TutorReply|string){
 if(typeof reply==='string')return reply;
 const parts=[reply.reply];
 for(const c of reply.corrections)if(c.fix&&!reply.reply.includes(c.fix))parts.push(`Правильно: ${c.fix}. ${c.why}`);
 if(reply.next&&!reply.reply.includes(reply.next))parts.push(reply.next);
 return parts.join('\n\n').replace(/[*#`]/g,'').slice(0,12000).trim();
}
export function speechLanguage(text:string,englishAccent:string){return /[а-яё]/i.test(text)?'ru-RU':englishAccent}
