import { hasSitePassword } from '../lib/site-auth.mjs';

export default function gate(request) {
  const password = Netlify.env.get('SITE_PASSWORD');
  if (!password || hasSitePassword(request, password)) return;
  return new Response('Нужен пароль EnglishQuest', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="EnglishQuest", charset="UTF-8"', 'Cache-Control': 'no-store' },
  });
}

export const config = { path: '/*' };
