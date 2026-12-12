// Анонимная статистика беты: случайный id браузера + раздел сайта. Без почты и личных данных.
import {supabase} from './supabase';
let last = '';
function visitor() {
  try {
    let id = localStorage.getItem('eq-visitor');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('eq-visitor', id); }
    return id;
  } catch { return 'no-storage-' + Math.random().toString(36).slice(2, 10); }
}
export async function trackView(path: string) {
  if (!supabase || /localhost|127\.0\.0\.1/.test(location.hostname)) return;
  const clean = path.split('?')[0].slice(0, 120) || '/';
  if (clean === last) return;
  last = clean;
  const {data} = await supabase.auth.getSession();
  await supabase.from('page_views').insert({visitor: visitor(), path: clean, signed_in: !!data.session});
}
