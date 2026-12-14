// Прокси EnglishQuest → Google Gemini (Interactions API). Ключ: Netlify env GEMINI_API_KEY.
const ALLOWED = ['https://neuro-diko.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
const hits = new Map();

export default async (request, context) => {
  const origin = request.headers.get('Origin') ?? '';
  const self = new URL(request.url).origin;
  const allowed = origin === self || ALLOWED.includes(origin);
  const cors = {
    'Access-Control-Allow-Origin': allowed ? origin : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'Cache-Control': 'no-store',
  };
  const json = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: {...cors, 'Content-Type': 'application/json'}});
  if (request.method === 'OPTIONS') return new Response(null, {status: allowed ? 204 : 403, headers: cors});
  if (!allowed) return json({error: 'Запрос разрешён только с сайта EnglishQuest.'}, 403);
  if (request.method !== 'POST') return json({error: 'Используй POST.'}, 405);

  const key = Netlify.env.get('GEMINI_API_KEY');
  if (!key) return json({error: 'ИИ-учитель ещё не подключён.'}, 503);

  // Ограничения против чужого использования ключа. Заголовок Origin можно подделать вне браузера,
  // поэтому держим лимиты на IP (в минуту и в сутки) и общий лимит этого экземпляра функции.
  const now = Date.now();
  const minute = Math.floor(now / 60000);
  const day = Math.floor(now / 86400000);
  const ip = context?.ip ?? 'anon';
  const bump = id => { const n = (hits.get(id) ?? 0) + 1; hits.set(id, n); return n; };
  if (hits.size > 5000) for (const k of hits.keys()) { const [kind, , t] = k.split('|'); if ((kind === 'm' || kind === 'g') && Number(t) !== minute || kind === 'd' && Number(t) !== day) hits.delete(k); }
  if (bump(`m|${ip}|${minute}`) > 12) return json({error: 'Слишком много сообщений подряд. Подожди минуту.'}, 429);
  if (bump(`d|${ip}|${day}`) > 300) return json({error: 'На сегодня лимит сообщений ИИ-учителю исчерпан. Попробуй завтра.'}, 429);
  if (bump(`g||${minute}`) > 120) return json({error: 'ИИ-учитель сейчас перегружен. Попробуй через минуту.'}, 503);

  const raw = await request.text();
  if (raw.length > 60000) return json({error: 'Слишком длинный запрос.'}, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({error: 'Не удалось прочитать запрос.'}, 400); }
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-40) : [];
  if (!messages.length || messages.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string'))
    return json({error: 'Некорректные сообщения.'}, 400);
  if (messages[0].role !== 'user') messages.unshift({role: 'user', content: 'Hello'});
  const input = messages.map(m => ({type: m.role === 'user' ? 'user_input' : 'model_output', content: [{type: 'text', text: m.content.slice(0, 24000)}]}));

  for (const model of MODELS) {
    try {
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {'x-goog-api-key': key, 'Content-Type': 'application/json'},
        body: JSON.stringify({model, input, generation_config: {temperature: 0.5, max_output_tokens: 4096}}),
        signal: AbortSignal.timeout(45000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error('gemini', model, response.status, JSON.stringify(data).slice(0, 300));
        if (response.status === 429 || response.status >= 500) continue;
        return json({error: 'ИИ-учитель сейчас недоступен. Попробуй через минуту.'}, 502);
      }
      const text = (data.steps ?? []).filter(s => s.type === 'model_output').flatMap(s => s.content ?? [])
        .filter(c => c.type === 'text').map(c => c.text).join('').trim();
      if (text) return json({text, model});
    } catch (error) {
      console.error('gemini', model, String(error));
    }
  }
  return json({error: 'ИИ-учитель сейчас перегружен. Попробуй через минуту.'}, 503);
};

export const config = {path: '/ai/chat'};
