import {create} from 'zustand';
import {useProgress} from '../store';
import {splitSpeech,speechLanguage} from './speechText';
import {bestVoice} from './bestVoice';
import {getTts,claudeVoice} from '../claude/bridge';
declare const __CLAUDE__:boolean;
export type AudioProvider='elevenlabs'|'browser';
type Status='idle'|'loading'|'playing'|'paused'|'ended'|'error';
interface AudioState {text:string;status:Status;error:string;current:number;duration:number;part:number;parts:number;needsGesture:boolean;provider:AudioProvider;voiceId:string;connected:boolean;conversationReady:boolean;voices:{id:string;name:string;accent:string;language:string}[]}
let saved:Partial<AudioState>&{live?:boolean}={};try{saved=JSON.parse(localStorage.getItem('englishquest-audio')??'{}')}catch{}
export const useAudio=create<AudioState>(()=>({text:'',status:'idle',error:'',current:0,duration:0,part:1,parts:1,needsGesture:false,provider:__GEMINI__?(saved.provider==='elevenlabs'&&saved.live===true?'elevenlabs':'browser'):saved.provider==='browser'?'browser':'elevenlabs',voiceId:typeof saved.voiceId==='string'&&(!__GEMINI__||/^[A-Z][a-z]+$/.test(saved.voiceId))?saved.voiceId:__GEMINI__?'Kore':'JBFqnCBsd6RMkjVDRZzb',connected:false,conversationReady:false,voices:[]}));
// Дневной лимит Gemini TTS сбрасывается в полночь по тихоокеанскому времени: до неё живой голос не дёргаем, даже после перезагрузки.
const PAUSE_KEY='englishquest-live-voice-pause';
let hostedPauseUntil=(()=>{try{return Number(localStorage.getItem(PAUSE_KEY))||0}catch{return 0}})();
function nextPacificMidnight(now=Date.now()){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));const n=(t:string)=>Number(p.find(x=>x.type===t)?.value);return now+((24-n('hour'))*3600-n('minute')*60-n('second'))*1000}
function pauseHosted(daily:boolean){hostedPauseUntil=daily?nextPacificMidnight():Date.now()+120000;if(daily)try{localStorage.setItem(PAUSE_KEY,String(hostedPauseUntil))}catch{}}
let audio:HTMLAudioElement|null=null,objectUrl:string|null=null,controller:AbortController|null=null,generation=0;
function getAudio(){if(audio)return audio;audio=new Audio();return audio}
export function configureAudio(value:Partial<Pick<AudioState,'provider'|'voiceId'>>){stopSpeech();useAudio.setState(value);const s=useAudio.getState();try{localStorage.setItem('englishquest-audio',JSON.stringify({provider:s.provider,voiceId:s.voiceId,live:s.provider==='elevenlabs'}))}catch{}}
export async function audioStatus(){try{const r=await fetch('/api/audio/status',{headers:{Accept:'application/json'}});if(!r.ok)return;const data=await r.json();useAudio.setState({connected:!!data.connected,conversationReady:!!data.conversations})}catch{}}
export async function loadVoices(){const r=await fetch('/api/audio/voices',{headers:{Accept:'application/json'}});const data=await r.json();if(!r.ok)throw Error(data.error??'Не удалось загрузить голоса.');useAudio.setState({voices:data.voices.filter((v:{language:string})=>!v.language||['en','english'].includes(v.language.toLowerCase()))})}
export function stopSpeech(){generation++;controller?.abort();controller=null;if(audio){audio.onended=null;audio.ontimeupdate=null;audio.ondurationchange=null;audio.onerror=null;audio.pause();audio.currentTime=0}if('speechSynthesis'in window)window.speechSynthesis.cancel();if(__CLAUDE__)void getTts().then(t=>{try{t?.stop()}catch{}});useAudio.setState({status:'idle',current:0,needsGesture:false});}
export function dismissPlayer(){stopSpeech();useAudio.setState({text:''})}
export function setAudioRate(rate:number){useProgress.getState().setSettings({rate});if(audio)audio.playbackRate=rate;if(useAudio.getState().provider==='browser'&&['playing','paused'].includes(useAudio.getState().status))void playSpeech(useAudio.getState().text)}
export function seekAudio(seconds:number){if(audio&&Number.isFinite(seconds))audio.currentTime=Math.max(0,Math.min(seconds,audio.duration||0))}
export function pauseSpeech(){const s=useAudio.getState();if(s.provider==='browser')window.speechSynthesis?.pause();else if(__CLAUDE__)void getTts().then(t=>{try{t?.pause()}catch{}});else audio?.pause();useAudio.setState({status:'paused'})}
export async function resumeSpeech(){const s=useAudio.getState();try{if(s.provider==='browser')window.speechSynthesis?.resume();else if(__CLAUDE__){const t=await getTts();t?.resume()}else await audio?.play();useAudio.setState({status:'playing',needsGesture:false})}catch{useAudio.setState({status:'error',error:'Браузер приостановил звук. Нажми «Воспроизвести аудио».'})}}
function shortChunks(text:string,max:number){const parts=text.match(/[^.!?…\n]+[.!?…]*\s*/g)??[text];const out:string[]=[];let cur='';for(const p of parts){if((cur+p).length>max&&cur){out.push(cur.trim());cur=''}cur+=p}if(cur.trim())out.push(cur.trim());return out}
export async function playSpeech(text:string){
 stopSpeech();const turn=generation;const state=useAudio.getState();const chunks=__GEMINI__&&state.provider!=='browser'?splitSpeech(text).flatMap(c=>shortChunks(c,240)):splitSpeech(text);if(!chunks.length)return;const prefetched=new Map<number,Promise<Response>>();
 useAudio.setState({text,status:'loading',error:'',duration:0,part:1,parts:chunks.length,needsGesture:false});
 controller=new AbortController();const signal=controller.signal;const requestSpeech=(t:string)=>fetch('/api/audio/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:t,voiceId:state.voiceId}),signal});let deviceVoice=__GEMINI__&&Date.now()<hostedPauseUntil;
 async function part(index:number):Promise<void>{
  if(turn!==generation||signal.aborted)return;
  useAudio.setState({status:'loading',current:0,duration:0,part:index+1});
  const current=chunks[index],settings=useProgress.getState().settings;
  const ended=()=>{if(turn!==generation||signal.aborted)return;if(index+1<chunks.length)void part(index+1);else useAudio.setState({status:'ended'})};
  if(state.provider==='browser'||deviceVoice){
   if(!('speechSynthesis'in window)){useAudio.setState({status:'error',error:'Этот браузер не поддерживает озвучку.'});return}
   const utterance=new SpeechSynthesisUtterance(current);utterance.lang=speechLanguage(current,settings.accent);utterance.rate=settings.rate;const voice=bestVoice(utterance.lang);if(voice){utterance.voice=voice;utterance.lang=voice.lang}
   utterance.onstart=()=>{if(turn===generation)useAudio.setState({status:'playing'})};utterance.onend=ended;utterance.onerror=e=>{if(turn===generation&&e.error!=='canceled'&&e.error!=='interrupted')useAudio.setState({status:'error',error:'Голос устройства недоступен. Выбери ElevenLabs или установи нужный голос.'})};window.speechSynthesis.speak(utterance);return;
  }
  if(__CLAUDE__){
   const tts=await getTts();if(turn!==generation||signal.aborted)return;
   if(!tts){useAudio.setState({status:'error',error:'Голос Claude здесь недоступен. Выбери «голос браузера» в настройках.'});return}
   useAudio.setState({status:'playing'});
   try{await tts.speak(current,{voice:claudeVoice(state.voiceId),rate:Math.min(1.5,Math.max(.7,settings.rate)),language:/[а-яё]/i.test(current)?'ru':'en'});ended()}
   catch(e){if(turn!==generation||signal.aborted)return;const code=(e as {code?:string})?.code;if(code==='viewer_stopped'||code==='interrupted')return;useAudio.setState({status:'error',error:code==='rate_limited'?'Слишком часто — подожди немного.':code==='not_granted'?'Голос Claude выключен. Выбери голос браузера в настройках.':'Нажми «Воспроизвести аудио», чтобы Claude прочитал текст.',needsGesture:true})}
   return;
  }
  try{
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(state.voiceId+'|eleven_v4|'+current)))).map(v=>v.toString(16).padStart(2,'0')).join('');
   const cacheKey=new Request(new URL('/__audio_cache__/'+digest,location.origin));let cache:Cache|undefined;try{cache=await caches.open('englishquest-audio-v1')}catch{}
   let response=await cache?.match(cacheKey);
   if(!response){response=await (prefetched.get(index)??requestSpeech(current));prefetched.delete(index);if(!response.ok){let message=__GEMINI__?'Живой голос сейчас недоступен.':'Не удалось получить озвучку ElevenLabs.',daily=false;try{const body=await response.json();message=body.error??message;daily=response.status===429&&body.daily===true}catch{}throw Object.assign(Error(message),{daily})}if(!response.headers.get('content-type')?.startsWith('audio/'))throw Error('Сервер вернул ответ без аудио.');try{await cache?.put(cacheKey,response.clone())}catch{}}
   const blob=await response.blob();if(turn!==generation||signal.aborted)return;
   const player=getAudio();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);player.src=objectUrl;player.playbackRate=useProgress.getState().settings.rate;
   player.onended=ended;player.ontimeupdate=()=>{if(turn===generation)useAudio.setState({current:player.currentTime})};player.ondurationchange=()=>{if(turn===generation)useAudio.setState({duration:Number.isFinite(player.duration)?player.duration:0})};player.onerror=()=>{if(turn===generation)useAudio.setState({status:'error',error:'Аудио не удалось воспроизвести. Попробуй повторить.'})};
   await player.play();if(turn===generation&&!signal.aborted)useAudio.setState({status:'playing'});if(__GEMINI__&&index+1<chunks.length&&!prefetched.has(index+1)){const next=prefetched.set(index+1,requestSpeech(chunks[index+1])).get(index+1)!;next.catch(()=>{})}
  }catch(error){if(turn!==generation||signal.aborted)return;if(__GEMINI__&&!(error instanceof Error&&error.name==='NotAllowedError')){deviceVoice=true;pauseHosted((error as {daily?:boolean})?.daily===true);void part(index);return}useAudio.setState({status:'error',needsGesture:error instanceof Error&&error.name==='NotAllowedError',error:error instanceof Error&&error.name==='NotAllowedError'?'Браузер заблокировал автоматический звук. Нажми «Воспроизвести аудио» в плеере.':error instanceof Error?error.message:'Озвучка недоступна. Проверь интернет.'})}
 }
 await part(0);
}
