// Netlify Edge Function: тот же API, что был в ChatGPT Sites Worker (worker/api.mjs).
// Секреты задаются в Netlify → Project configuration → Environment variables (scope: Functions).
import { handleApi } from '../../worker/api.mjs';
import { hasSitePassword } from '../lib/site-auth.mjs';

const json=(value,status)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

export default async (request, context) => {
  const env = Netlify.env.toObject();
  // Защищено, если на сайте включён вход Netlify (context.user) или задан SITE_PASSWORD.
  const protectedSite = env.SITE_PASSWORD
    ? hasSitePassword(request, env.SITE_PASSWORD)
    : Boolean(context?.user);
  const path = new URL(request.url).pathname;
  const isStatus = request.method==='GET' && (path==='/api/audio/status' || path==='/api/tutor/status');
  // Ключ ElevenLabs тратит твой баланс: без пароля сайта живые функции не включаются.
  if (!protectedSite && !isStatus) return json({error:'Живые функции выключены: включи защиту сайта (вход Netlify или SITE_PASSWORD).'},503);
  if (!protectedSite && isStatus) return json(path==='/api/tutor/status'?{text:false,voice:false}:{connected:false,conversations:false,model:'eleven_v4'},200);
  return handleApi(request, env);
};

export const config = { path: '/api/*' };
