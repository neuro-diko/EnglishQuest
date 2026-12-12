// В артефакте нет сервера: перехватываем /api/* и отвечаем через возможности Claude.
import {getSample, getTts, CLAUDE_VOICES} from './bridge';
declare const __GEMINI__: boolean;
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), {status, headers: {'Content-Type': 'application/json'}});
const original = window.fetch.bind(window);
const AI_BASE = ((import.meta.env.VITE_AI_BASE as string | undefined) ?? '').replace(/\/$/, '');
const GEMINI_VOICES = [['Kore','Kore · спокойный женский'],['Aoede','Aoede · лёгкий женский'],['Leda','Leda · молодой женский'],['Zephyr','Zephyr · яркий женский'],['Puck','Puck · бодрый мужской'],['Charon','Charon · низкий мужской'],['Fenrir','Fenrir · энергичный мужской'],['Orus','Orus · уверенный мужской']].map(([id, name]) => ({id, name, accent: 'american', gender: '', language: 'en'}));
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  let path = raw;
  try { path = new URL(raw, location.href).pathname; } catch {}
  const i = path.indexOf('/api/');
  if (i === -1) return original(input as RequestInfo, init);
  path = path.slice(i);
  const [sample, tts] = await Promise.all([getSample(), __GEMINI__ ? Promise.resolve(null) : getTts()]);
  if (__GEMINI__) {
    if (path === '/api/audio/status') return json({connected: true, conversations: true, model: 'gemini-tts'});
    if (path === '/api/audio/voices') return json({voices: GEMINI_VOICES});
    if (path === '/api/audio/speech') {
      // Живой голос ждём не больше 15 секунд, дальше сайт читает голосом устройства.
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      init?.signal?.addEventListener('abort', () => ctrl.abort(), {once: true});
      try { return await original(AI_BASE + '/ai/speech', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: init?.body, signal: ctrl.signal}); }
      finally { clearTimeout(timer); }
    }
  }
  switch (path) {
    case '/api/audio/status': return json({connected: !!tts, conversations: !!sample, model: __GEMINI__ ? 'browser' : 'claude'});
    case '/api/tutor/status': return json({text: !!sample, voice: false});
    case '/api/audio/voices': return tts ? json({voices: CLAUDE_VOICES}) : json({error: 'Здесь используется голос браузера.'}, 503);
    case '/api/tutor/session': {
      if (!sample) return json({error: __GEMINI__ ? 'ИИ-учитель сейчас недоступен.' : 'ИИ-учитель доступен, когда сайт открыт в Claude.'}, 503);
      let voice = false; try { voice = !!JSON.parse(String(init?.body ?? '{}')).voice; } catch {}
      return json({signedUrl: voice ? 'claude:tutor-voice' : 'claude:tutor'});
    }
    case '/api/roleplay/session':
      return sample ? json({signedUrl: 'claude:roleplay'}) : json({error: __GEMINI__ ? 'Разговоры сейчас недоступны.' : 'Разговоры доступны, когда сайт открыт в Claude.'}, 503);
    case '/api/audio/speech':
      return json({error: __GEMINI__ ? 'Озвучка идёт голосом браузера.' : 'В версии для Claude готовые MP3 не создаются. Озвучка идёт голосом Claude напрямую; запись IELTS Listening доступна на сайте Netlify.'}, 501);
    default: return json({error: 'Такого действия нет.'}, 404);
  }
};
