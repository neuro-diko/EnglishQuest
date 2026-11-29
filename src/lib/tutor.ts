import type {Conversation} from '@elevenlabs/client';
export interface TutorReply {kind:'message'|'feedback'|'greeting';reply:string;corrections:{quote:string;fix:string;why:string}[];next:string;criteria:{name:string;band:number|null;reason:string}[]}
export interface TutorContext {style:'truth'|'calm';mode:string;variant:string;goal:string;context:string}
export function parseTutorReply(raw:string):TutorReply{
 const data:unknown=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));
 if(!data||typeof data!=='object')throw Error('Не удалось прочитать разбор учителя.');
 const v=data as Record<string,unknown>;if(!['greeting','message','feedback'].includes(String(v.kind))||typeof v.reply!=='string'||!v.reply.trim())throw Error('Ответ учителя пришёл в неверном формате.');
 const text=(x:unknown,n=3000)=>typeof x==='string'?x.slice(0,n):'';
 const corrections=(Array.isArray(v.corrections)?v.corrections:[]).filter(x=>x&&typeof x.quote==='string'&&typeof x.fix==='string'&&typeof x.why==='string').slice(0,5).map(x=>({quote:text(x.quote),fix:text(x.fix),why:text(x.why)}));
 const criteria=(Array.isArray(v.criteria)?v.criteria:[]).filter(x=>x&&typeof x.name==='string'&&typeof x.reason==='string'&&(x.band===null||typeof x.band==='number'&&Number.isFinite(x.band)&&x.band>=0&&x.band<=9&&Number.isInteger(x.band*2))).slice(0,4).map(x=>({name:text(x.name,100),band:x.band as number|null,reason:text(x.reason)}));
 return {kind:v.kind as TutorReply['kind'],reply:text(v.reply,6000),corrections,next:text(v.next,1200),criteria};
}
export async function teacherSession(voice:boolean,context:TutorContext,callbacks:{onMessage:(raw:string,source:'ai'|'user')=>void;onDisconnect:()=>void;onError:()=>void}){
 if(voice&&!navigator.mediaDevices?.getUserMedia)throw Error('Микрофон доступен на HTTPS и в браузерах с поддержкой записи звука.');
 const r=await fetch('/api/tutor/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({voice})});const value=await r.json();if(!r.ok)throw Error(value.error??'Учитель пока недоступен.');
 const {Conversation}=await import('@elevenlabs/client');
 return Conversation.startSession({signedUrl:value.signedUrl,textOnly:!voice,onConversationCreated:conversation=>{if(voice)conversation.setMicMuted(true)},connectionType:'websocket',dynamicVariables:{style:context.style,mode:context.mode.slice(0,80),variant:context.variant.slice(0,80),goal:context.goal.slice(0,200),context:context.context.slice(0,14000)},onMessage:m=>callbacks.onMessage(m.message,m.source),onDisconnect:callbacks.onDisconnect,onError:callbacks.onError});
}
export async function askTeacher(prompt:string,context:TutorContext,signal?:AbortSignal):Promise<TutorReply>{
 let session:Awaited<ReturnType<typeof Conversation.startSession>>|null=null;
 return new Promise<TutorReply>((resolve,reject)=>{
  let settled=false;const timer=setTimeout(()=>finish(Error('Проверка задержалась. Текст сохранён — попробуй ещё раз.')),65000);
  const abort=()=>finish(Error('Проверка отменена.'));
  function finish(error?:Error,result?:TutorReply){if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);void session?.endSession();error?reject(error):resolve(result!)}
  if(signal?.aborted){finish(Error('Проверка отменена.'));return}signal?.addEventListener('abort',abort,{once:true});
  teacherSession(false,context,{onMessage:(raw,source)=>{if(source!=='ai')return;try{const reply=parseTutorReply(raw);if(reply.kind!=='greeting')finish(undefined,reply)}catch{finish(Error('Учитель вернул неполный разбор. Попробуй проверить ещё раз.'))}},onDisconnect:()=>finish(Error('Связь прервалась. Текст сохранён.')),onError:()=>finish(Error('Не удалось получить проверку. Текст сохранён.'))}).then(s=>{session=s;if(settled){void s.endSession();return}s.sendUserMessage(prompt.slice(0,16000))}).catch(e=>finish(e instanceof Error?e:Error('Учитель недоступен.')));
 });
}
