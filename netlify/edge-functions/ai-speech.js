// Живой голос EnglishQuest: Gemini TTS → WAV. Ключ: Netlify env GEMINI_API_KEY.
const ALLOWED = ['https://neuro-diko.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const VOICES = ['Kore', 'Puck', 'Aoede', 'Charon', 'Leda', 'Fenrir', 'Zephyr', 'Orus'];
const hits = new Map();

function wav(pcm, rate = 24000) {
  const header = new ArrayBuffer(44), v = new DataView(header);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(header), 0); out.set(pcm, 44); return out;
}

export default async (request, context) => {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = origin === new URL(request.url).origin || ALLOWED.includes(origin);
  const cors = {'Access-Control-Allow-Origin': allowed ? origin : 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store'};
  const json = (value, status) => new Response(JSON.stringify(value), {status, headers: {...cors, 'Content-Type': 'application/json'}});
  if (request.method === 'OPTIONS') return new Response(null, {status: allowed ? 204 : 403, headers: cors});
  if (!allowed) return json({error: 'Запрос разрешён только с сайта EnglishQuest.'}, 403);
  if (request.method !== 'POST') return json({error: 'Используй POST.'}, 405);
  const key = Netlify.env.get('GEMINI_API_KEY');
  if (!key) return json({error: 'Живой голос ещё не подключён.'}, 503);

  const bucket = (context?.ip ?? 'anon') + ':' + Math.floor(Date.now() / 60000);
  const count = (hits.get(bucket) ?? 0) + 1; hits.set(bucket, count); if (hits.size > 5000) hits.clear();
  if (count > 15) return json({error: 'Слишком часто. Подожди минуту.'}, 429);

  let body; try { body = await request.json(); } catch { return json({error: 'Не удалось прочитать запрос.'}, 400); }
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 3500) return json({error: 'Нужен текст от 1 до 3500 символов.'}, 400);
  const voice = VOICES.includes(body?.voiceId) ? body.voiceId : 'Kore';

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', headers: {'x-goog-api-key': key, 'Content-Type': 'application/json'},
      body: JSON.stringify({model: 'gemini-2.5-flash-preview-tts', input: text, response_modalities: ['audio'], generation_config: {speech_config: [{voice, language: /[а-яё]/i.test(text) && !/[a-z]{3}/i.test(text) ? 'ru-RU' : 'en-US'}]}}),
      signal: AbortSignal.timeout(18000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { console.error('tts', response.status, JSON.stringify(data).slice(0, 300)); return json(response.status === 429 ? {error: 'Живой голос на сегодня устал. Включаем голос устройства.', daily: true} : {error: 'Живой голос сейчас недоступен.'}, response.status === 429 ? 429 : 502); }
    const audio = (data.steps ?? []).flatMap(s => s.content ?? []).find(c => c.type === 'audio' && c.data);
    if (!audio) return json({error: 'Живой голос не вернул аудио.'}, 502);
    const pcm = Uint8Array.from(atob(audio.data), c => c.charCodeAt(0));
    return new Response(wav(pcm), {status: 200, headers: {...cors, 'Content-Type': 'audio/wav'}});
  } catch (error) {
    console.error('tts', String(error));
    return json({error: 'Живой голос сейчас недоступен.'}, 502);
  }
};

export const config = {path: '/ai/speech'};
