// Мост к возможностям Claude-артефакта (sample = ответы Claude, tts = голос Claude).
import {geminiSample, browserTts} from '../gemini/llm';
declare const __GEMINI__: boolean;
type Sample = ((input: unknown, opts?: Record<string, unknown>) => Promise<{text: string}>);
type Tts = {speak:(t:string,o?:Record<string,unknown>)=>Promise<void>;stop:()=>void;pause:()=>void;resume:()=>void;setRate:(r:number)=>void};
type ClaudeWin = {claude?: {use: (n: string) => Promise<unknown>}};
const use = (name: string): Promise<unknown> => {
  const c = (window as unknown as ClaudeWin).claude;
  if (!c?.use) return Promise.resolve(null);
  return c.use(name).catch(() => null);
};
let samplePromise: Promise<Sample | null> | null = null;
let ttsPromise: Promise<Tts | null> | null = null;
// window.claude may appear a moment after load — retry briefly.
async function waitFor<T>(name: string): Promise<T | null> {
  for (let i = 0; i < 40; i++) {
    if ((window as unknown as ClaudeWin).claude?.use) return (await use(name)) as T | null;
    await new Promise(r => setTimeout(r, 250));
  }
  return null;
}
export const getSample = () => (samplePromise ??= __GEMINI__ ? Promise.resolve(geminiSample as Sample) : waitFor<Sample>('sample'));
export const getTts = () => (ttsPromise ??= __GEMINI__ ? Promise.resolve(browserTts() as Tts | null) : waitFor<Tts>('tts'));
export const CLAUDE_VOICES = [
  {id: 'buttery', name: 'Claude · Buttery', accent: '', gender: '', language: 'en'},
  {id: 'airy', name: 'Claude · Airy', accent: '', gender: '', language: 'en'},
  {id: 'glassy', name: 'Claude · Glassy', accent: '', gender: '', language: 'en'},
  {id: 'rounded', name: 'Claude · Rounded', accent: '', gender: '', language: 'en'},
];
export const claudeVoice = (id: string) => (CLAUDE_VOICES.some(v => v.id === id) ? id : 'buttery');
