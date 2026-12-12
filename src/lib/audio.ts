import {create} from 'zustand';
import {useProgress} from '../store';
import {splitSpeech,speechLanguage} from './speechText';
import {getTts,claudeVoice} from '../claude/bridge';
declare const __CLAUDE__:boolean;
export type AudioProvider='elevenlabs'|'browser';
type Status='idle'|'loading'|'playing'|'paused'|'ended'|'error';
interface AudioState {text:string;status:Status;error:string;current:number;duration:number;part:number;parts:number;needsGesture:boolean;provider:AudioProvider;voiceId:string;connected:boolean;conversationReady:boolean;voices:{id:string;name:string;accent:string;language:string}[]}
let saved:Partial<AudioState>={};try{saved=JSON.parse(localStorage.getItem('englishquest-audio')??'{}')}catch{}
export const useAudio=create<AudioState>(()=>({text:'',status:'idle',error:'',current:0,duration:0,part:1,parts:1,needsGesture:false,provider:saved.provider==='browser'?'browser':'elevenlabs',voiceId:typeof saved.voiceId==='string'&&(!__GEMINI__||/^[A-Z][a-z]+$/.test(saved.voiceId))?saved.voiceId:__GEMINI__?'Kore':'JBFqnCBsd6RMkjVDRZzb',connected:false,conversationReady:false,voices:[]}));
let hostedPauseUntil=0;
let audio:HTMLAudioElement|null=null,objectUrl:string|null=null,controller:AbortController|null=null,generation=0;
function getAudio(){if(audio)return audio;audio=new Audio();return audio}
export function configureAudio(value:Partial<Pick<AudioState,'provider'|'voiceId'>>){stopSpeech();useAudio.setState(value);const s=useAudio.getState();try{localStorage.setItem('englishquest-audio',JSON.stringify({provider:s.provider,voiceId:s.voiceId}))}catch{}}
export async function audioStatus(){try{const r=await fetch('/api/audio/status',{headers:{Accept:'application/json'}});if(!r.ok)return;const data=await r.json();useAudio.setState({connected:!!data.connected,conversationReady:!!data.conversations})}catch{}}
export async function loadVoices(){const r=await fetch('/api/audio/voices',{headers:{Accept:'application/json'}});const data=await r.json();if(!r.ok)throw Error(data.error??'Не удалось загрузить голоса.');useAudio.setState({voices:data.voices.filter((v:{language:string})=>!v.language||['en','english'].includes(v.language.toLowerCase()))})}
export function stopSpeech(){generation++;controller?.abort();controller=null;if(audio){audio.onended=null;audio.ontimeupdate=null;audio.ondurationchange=null;audio.onerror=null;audio.pause();audio.currentTime=0}if('speechSynthesis'in window)window.speechSynthesis.cancel();if(__CLAUDE__)void getTts().then(t=>{try{t?.stop()}catch{}});useAudio.setState({status:'idle',current:0,needsGesture:false});}
export function dismissPlayer(){stopSpeech();useAudio.setState({text:''})}
export function setAudioRate(rate:number){useProgress.getState().setSettings({rate});if(audio)audio.playbackRate=rate;if(useAudio.getState().provider==='browser'&&['playing','paused'].includes(useAudio.getState().status))void playSpeech(useAudio.getState().text)}
export function seekAudio(seconds:number){if(audio&&Number.isFinite(seconds))audio.currentTime=Math.max(0,Math.min(seconds,audio.duration||0))}
export function pauseSpeech(){const s=useAudio.getState();if(s.provider==='browser')window.speechSynthesis?.pause();else if(__CLAUDE__)void getTts().then(t=>{try{t?.pause()}catch{}});else audio?.pause();useAudio.setState({status:'paused'})}
export async function resumeSpeech(){const s=useAudio.getState();try{if(s.provider==='browser')window.speechSynthesis?.resume();else if(__CLAUDE__){const t=await getTts();t?.resume()}else await audio?.play();useAudio.setState({status:'playing',needsGesture:false})}catch{useAudio.setState({status:'error',error:'Браузер приостановил звук. Нажми «Воспроизвести аудио».'})}}
export async function playSpeech(text:string){
 stopSpeech();const turn=generation;const state=useAudio.getState();const chunks=splitSpeech(text);if(!chunks.length)return;
 useAudio.setState({text,status:'loading',error:'',duration:0,part:1,parts:chunks.length,needsGesture:false});
 controller=new AbortController();const signal=controller.signal;let deviceVoice=__GEMINI__&&Date.now()<hostedPauseUntil;
 async function part(index:number):Promise<void>{
  if(turn!==generation||signal.aborted)return;
  useAudio.setState({status:'loading',current:0,duration:0,part:index+1});
  const current=chunks[index],settings=useProgress.getState().settings;
  const ended=()=>{if(turn!==generation||signal.aborted)return;if(index+1<chunks.length)void part(index+1);else useAudio.setState({status:'ended'})};
  if(state.provider==='browser'||deviceVoice){
   if(!('speechSynthesis'in window)){useAudio.setState({status:'error',error:'Этот браузер не поддерживает озвучку.'});return}
   const utterance=new SpeechSynthesisUtterance(current);utterance.lang=speechLanguage(current,settings.accent);utterance.rate=settings.rate;const voice=window.speechSynthesis.getVoices().find(v=>v.lang===utterance.lang);if(voice)utterance.voice=voice;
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
   if(!response){response=await fetch('/api/audio/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:current,voiceId:state.voiceId}),signal});if(!response.ok){let message=__GEMINI__?'Живой голос сейчас недоступен.':'Не удалось получить озвучку ElevenLabs.';try{message=(await response.json()).error??message}catch{}throw Error(message)}if(!response.headers.get('content-type')?.startsWith('audio/'))throw Error('Сервер вернул ответ без аудио.');try{await cache?.put(cacheKey,response.clone())}catch{}}
   const blob=await response.blob();if(turn!==generation||signal.aborted)return;
   const player=getAudio();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);player.src=objectUrl;player.playbackRate=useProgress.getState().settings.rate;
   player.onended=ended;player.ontimeupdate=()=>{if(turn===generation)useAudio.setState({current:player.currentTime})};player.ondurationchange=()=>{if(turn===generation)useAudio.setState({duration:Number.isFinite(player.duration)?player.duration:0})};player.onerror=()=>{if(turn===generation)useAudio.setState({status:'error',error:'Аудио не удалось воспроизвести. Попробуй повторить.'})};
   await player.play();if(turn===generation&&!signal.aborted)useAudio.setState({status:'playing'});
  }catch(error){if(turn!==generation||signal.aborted)return;if(__GEMINI__&&!(error instanceof Error&&error.name==='NotAllowedError')){deviceVoice=true;hostedPauseUntil=Date.now()+120000;void part(index);return}useAudio.setState({status:'error',needsGesture:error instanceof Error&&error.name==='NotAllowedError',error:error instanceof Error&&error.name==='NotAllowedError'?'Браузер заблокировал автоматический звук. Нажми «Воспроизвести аудио» в плеере.':error instanceof Error?error.message:'Озвучка недоступна. Проверь интернет.'})}
 }
 await part(0);
}
