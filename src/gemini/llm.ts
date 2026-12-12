import {bestVoice} from '../lib/bestVoice';
// Gemini через наш серверный прокси (Netlify Edge Function /ai/chat): ключ Google не попадает в браузер.
const BASE = ((import.meta.env.VITE_AI_BASE as string | undefined) ?? '').replace(/\/$/, '');
type Msg = {role: 'user' | 'assistant'; content: string};

export async function geminiSample(input: unknown, opts?: {signal?: AbortSignal}): Promise<{text: string}> {
  const response = await fetch(BASE + '/ai/chat', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({messages: input as Msg[]}),
    signal: opts?.signal as AbortSignal | undefined,
  });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(value.error ?? 'ИИ-учитель сейчас недоступен. Попробуй через минуту.');
  return {text: String(value.text ?? '')};
}

/** Озвучка голосом браузера (бесплатно, работает офлайн, если голос установлен). */
export function browserTts() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  let rate = 1;
  return {
    speak: (text: string) => new Promise<void>(resolve => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = rate;
      const voice = bestVoice('en-US');
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.onend = () => resolve();
      u.onerror = () => resolve();
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }),
    stop: () => speechSynthesis.cancel(),
    pause: () => speechSynthesis.pause(),
    resume: () => speechSynthesis.resume(),
    setRate: (r: number) => { rate = r; },
  };
}
