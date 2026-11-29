// В артефакте нет сервера: перехватываем /api/* и отвечаем через возможности Claude.
import {getSample, getTts, CLAUDE_VOICES} from './bridge';
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), {status, headers: {'Content-Type': 'application/json'}});
const original = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  let path = raw;
  try { path = new URL(raw, location.href).pathname; } catch {}
  const i = path.indexOf('/api/');
  if (i === -1) return original(input as RequestInfo, init);
  path = path.slice(i);
  const [sample, tts] = await Promise.all([getSample(), getTts()]);
  switch (path) {
    case '/api/audio/status': return json({connected: !!tts, conversations: !!sample, model: 'claude'});
    case '/api/tutor/status': return json({text: !!sample, voice: !!sample});
    case '/api/audio/voices': return tts ? json({voices: CLAUDE_VOICES}) : json({error: 'Голос Claude здесь недоступен. Выбери голос браузера.'}, 503);
    case '/api/tutor/session': {
      if (!sample) return json({error: 'ИИ-учитель доступен, когда сайт открыт в Claude.'}, 503);
      let voice = false; try { voice = !!JSON.parse(String(init?.body ?? '{}')).voice; } catch {}
      return json({signedUrl: voice ? 'claude:tutor-voice' : 'claude:tutor'});
    }
    case '/api/roleplay/session':
      return sample ? json({signedUrl: 'claude:roleplay'}) : json({error: 'Разговоры доступны, когда сайт открыт в Claude.'}, 503);
    case '/api/audio/speech':
      return json({error: 'В версии для Claude готовые MP3 не создаются. Озвучка идёт голосом Claude напрямую; запись IELTS Listening доступна на сайте Netlify.'}, 501);
    default: return json({error: 'Такого действия нет.'}, 404);
  }
};
