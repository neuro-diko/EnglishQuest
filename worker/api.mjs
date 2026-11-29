const limits=new Map();
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function validateSpeech(body){
  if(!body||typeof body.text!=='string'||!body.text.trim()||body.text.length>3500)return 'Нужен текст от 1 до 3500 символов.';
  if(body.voiceId!==undefined&&(typeof body.voiceId!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(body.voiceId)))return 'Некорректный голос.';
  return null;
}
export function publicError(error){const status=error?.statusCode??error?.status;return status===401||status===403?'ElevenLabs: проверь подключение аккаунта и доступ к этой функции.':status===429?'ElevenLabs: достигнут лимит запросов или закончился доступный объём.':status===402?'На аккаунте ElevenLabs недостаточно доступного объёма.':'ElevenLabs сейчас не отвечает. Попробуй ещё раз или выбери голос браузера.'}
export async function handleApi(request,env){
  const url=new URL(request.url),path=url.pathname;
  // Sites dispatch protects the owner-private Site; no provider credentials reach the browser.
  const origin=request.headers.get('Origin');
  if(origin&&origin!==url.origin)return json({error:'Запрос разрешён только с EnglishQuest.'},403);
  if(request.headers.get('Sec-Fetch-Site')==='cross-site')return json({error:'Внешний запрос отклонён.'},403);
  if(path==='/api/tutor/status'&&request.method==='GET')return json({text:!!env.ELEVENLABS_API_KEY&&!!env.ELEVENLABS_TUTOR_AGENT_ID,voice:!!env.ELEVENLABS_API_KEY&&!!env.ELEVENLABS_TUTOR_VOICE_AGENT_ID});
  if(path==='/api/audio/status'&&request.method==='GET')return json({connected:!!env.ELEVENLABS_API_KEY,conversations:!!env.ELEVENLABS_AGENT_ID,model:'eleven_v4'});
  if(!env.ELEVENLABS_API_KEY)return json({error:'ElevenLabs ещё не подключён на хостинге. Голос браузера доступен без подключения.'},503);
  const provider=async(path,options={})=>{const response=await fetch('https://api.elevenlabs.io'+path,{...options,headers:{'xi-api-key':env.ELEVENLABS_API_KEY,...options.headers},signal:AbortSignal.timeout(40000)});if(!response.ok)throw {status:response.status};return response};
  try{
    if(path==='/api/audio/voices'&&request.method==='GET'){
      const result=await (await provider('/v2/voices?page_size=100')).json();
      return json({voices:result.voices.map(v=>({id:v.voice_id,name:v.name,accent:v.labels?.accent??'',gender:v.labels?.gender??'',language:v.labels?.language??'',preview:v.preview_url??null}))});
    }
    if(!['/api/audio/speech','/api/roleplay/session','/api/tutor/session'].includes(path))return json({error:'Такого действия нет.'},404);
    if(request.method!=='POST')return json({error:'Используй POST.'},405);
    if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Нужен JSON.'},415);
    if(Number(request.headers.get('content-length')??0)>16000)return json({error:'Запрос слишком большой.'},413);
    const raw=await request.text();if(raw.length>16000)return json({error:'Запрос слишком большой.'},413);
    let body;try{body=JSON.parse(raw)}catch{return json({error:'Не удалось прочитать запрос.'},400)}
    const user=request.headers.get('oai-authenticated-user-id')??'private-owner';const minute=Math.floor(Date.now()/60000);const key=user+':'+minute;const calls=limits.get(key)??0;
    if(calls>=30)return json({error:'Слишком много запросов. Подожди минуту.'},429);limits.set(key,calls+1);for(const k of limits.keys())if(!k.endsWith(':'+minute))limits.delete(k);
    if(path==='/api/tutor/session'){
      if(!body||typeof body!=='object'||Object.keys(body).some(k=>k!=='voice')||('voice' in body&&typeof body.voice!=='boolean'))return json({error:'Некорректный режим учителя.'},400);
      const id=body.voice?env.ELEVENLABS_TUTOR_VOICE_AGENT_ID:env.ELEVENLABS_TUTOR_AGENT_ID;
      if(!id)return json({error:'ИИ-учитель ещё не подключён. Попробуй позже.'},503);
      const session=await (await provider('/v1/convai/conversation/get-signed-url?agent_id='+encodeURIComponent(id))).json();
      return json({signedUrl:session.signed_url});
    }
    if(path==='/api/roleplay/session'){
      if(!env.ELEVENLABS_AGENT_ID)return json({error:'Разговорный агент ещё не подключён.'},503);
      const session=await (await provider('/v1/convai/conversation/get-signed-url?agent_id='+encodeURIComponent(env.ELEVENLABS_AGENT_ID))).json();
      return json({signedUrl:session.signed_url});
    }
    const invalid=validateSpeech(body);if(invalid)return json({error:invalid},400);
    const audio=await provider('/v1/text-to-speech/'+(body.voiceId||'JBFqnCBsd6RMkjVDRZzb')+'?output_format=mp3_44100_128',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:body.text.trim(),model_id:'eleven_v4',voice_settings:{stability:.5,similarity_boost:.75}})});
    return new Response(audio.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(error){return json({error:publicError(error)},502)}
}
