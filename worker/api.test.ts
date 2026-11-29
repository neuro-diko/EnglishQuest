import {describe,it,expect,vi} from 'vitest';
vi.stubGlobal('fetch',vi.fn(async()=>new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'audio/mpeg'}})));
import {handleApi,validateSpeech,publicError} from './api.mjs';
const env={ELEVENLABS_API_KEY:'test-only-key'};
describe('ElevenLabs proxy',()=>{
it('не сообщает ключ в статусе',async()=>{const r=await handleApi(new Request('https://quest.test/api/audio/status'),env);expect(await r.json()).toEqual({connected:true,conversations:false,model:'eleven_v4'})});
it('отклоняет сторонний origin',async()=>{const r=await handleApi(new Request('https://quest.test/api/audio/speech',{method:'POST',headers:{Origin:'https://other.test'}}),env);expect(r.status).toBe(403)});
it('не вызывает платную озвучку без подключения',async()=>{expect((await handleApi(new Request('https://quest.test/api/audio/speech'),{})).status).toBe(503)});
it('проверяет длину и voice ID',()=>{expect(validateSpeech({text:''})).toBeTruthy();expect(validateSpeech({text:'a'.repeat(3501)})).toBeTruthy();expect(validateSpeech({text:'hello',voiceId:'../etc'})).toBeTruthy();expect(validateSpeech({text:'Hello!',voiceId:'voice12345'})).toBeNull()});
it('возвращает аудио без утечки ключа',async()=>{const r=await handleApi(new Request('https://quest.test/api/audio/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'Hello!'})}),env);expect(r.headers.get('content-type')).toBe('audio/mpeg');expect((await r.arrayBuffer()).byteLength).toBe(3)});
it('не возвращает детали ошибок и секреты',()=>expect(publicError({statusCode:401,message:'secret-key'})).not.toContain('secret-key'));
});
describe('private tutor sessions',()=>{
it('exposes readiness without credentials',async()=>{const response=await handleApi(new Request('https://quest.test/api/tutor/status'),{...env,ELEVENLABS_TUTOR_AGENT_ID:'private-id'});expect(await response.json()).toEqual({text:true,voice:false})});
it('does not allow the browser to choose arbitrary agents',async()=>{const r=await handleApi(new Request('https://quest.test/api/tutor/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({agentId:'some-other-agent'})}),env);expect(r.status).toBe(400)});
it('reports missing teacher setup clearly',async()=>{const r=await handleApi(new Request('https://quest.test/api/tutor/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),env);expect(r.status).toBe(503)});
it('only signs the server-configured teacher',async()=>{vi.mocked(fetch).mockResolvedValueOnce(Response.json({signed_url:'wss://signed.test'}));const r=await handleApi(new Request('https://quest.test/api/tutor/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({voice:true})}),{...env,ELEVENLABS_TUTOR_VOICE_AGENT_ID:'voice-owner-only'});expect(await r.json()).toEqual({signedUrl:'wss://signed.test'});expect(vi.mocked(fetch).mock.calls.at(-1)?.[0]).toContain('agent_id=voice-owner-only')});
});
