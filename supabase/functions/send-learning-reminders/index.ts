// Ежедневные напоминания EnglishQuest. Запускается раз в минуту из pg_cron.
// Письма уходят через Gmail (SMTP_USER / SMTP_PASS — пароль приложения Google).
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.9.16';

const WINDOW_MINUTES = 30; // если запуск пропущен, письмо всё равно уйдёт в течение получаса

type Row = { user_id: string; email: string; reminder_time: string; time_zone: string; last_sent_local_date: string | null };

const messages = [
  { subject: '🦉 Quest скучает. Пять минут английского?', title: 'Пять минут — и день засчитан', text: 'Не нужно садиться на час. Одно задание, пара слов в словаре — и ты уже ближе к цели, чем вчера.' },
  { subject: '☕ Английский к чаю?', title: 'Маленький шаг на сегодня', text: 'Налей чай, открой EnglishQuest и сделай один квест. Мозг любит короткие и регулярные тренировки.' },
  { subject: '🐻 Твой путь ждёт следующую станцию', title: 'Продолжим путешествие?', text: 'Ты остановился на полпути — самое время сделать ещё один шаг. Следующее задание уже готово.' },
  { subject: '💬 Alex из кафе спрашивает, где ты', title: 'Пора поболтать по-английски', text: 'Пара реплик в «Разговорах» — и фразы начнут сами всплывать в голове, когда они нужны.' },
  { subject: '🎯 Минутка для IELTS', title: 'Один шаг к твоему баллу', text: 'Сегодня можно разобрать одно задание или потренировать Speaking с ИИ-учителем. Регулярность решает больше, чем марафоны.' },
];

function localParts(now: Date, zone: string) {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const h = Number(p.find((x) => x.type === 'hour')?.value), m = Number(p.find((x) => x.type === 'minute')?.value);
  return { date, minutes: h * 60 + m };
}

function html(title: string, text: string, streak: number, siteUrl: string) {
  const streakLine = streak > 0
    ? `<p style="margin:0 0 22px;padding:12px 14px;border-radius:12px;background:#fff4e5;color:#9a5b00;font-weight:bold">🔥 Твой стрик: ${streak} ${streak % 10 === 1 && streak % 100 !== 11 ? 'день' : streak % 10 >= 2 && streak % 10 <= 4 && (streak % 100 < 10 || streak % 100 >= 20) ? 'дня' : 'дней'}. Не дай ему погаснуть!</p>`
    : '';
  return `<div style="background:#f4f2fb;padding:32px 12px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:520px;margin:auto;background:#fff;border-radius:20px;padding:36px 32px;color:#1d2433">
<p style="margin:0 0 24px"><img src="https://neuro-diko.github.io/EnglishQuest/brand/logo-horizontal.png" alt="EnglishQuest" width="182" height="40" style="display:block;border:0;height:40px;width:auto"></p>
<h1 style="font-size:24px;line-height:1.25;margin:0 0 14px">${title}</h1>
<p style="font-size:15px;line-height:1.7;color:#566176;margin:0 0 22px">${text}</p>${streakLine}
<p style="margin:0 0 28px"><a href="${siteUrl}" style="display:inline-block;background:#1F5BFF;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;font-size:15px">Продолжить занятие →</a></p>
<p style="font-size:12px;line-height:1.6;color:#8790a0;margin:0">Ты получаешь это письмо, потому что включил напоминания в EnglishQuest. Выключить их можно в разделе «Аккаунт» на сайте.</p>
</div></div>`;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('REMINDER_JOB_SECRET');
  if (!secret || request.headers.get('x-reminder-job-secret') !== secret) return new Response('Unauthorized', { status: 401 });

  const env = (k: string) => Deno.env.get(k) ?? '';
  const siteUrl = env('SITE_URL') || 'https://neuro-diko.github.io/EnglishQuest/';
  if (!env('SUPABASE_URL') || !env('SUPABASE_SERVICE_ROLE_KEY') || !env('SMTP_USER') || !env('SMTP_PASS')) return new Response('Missing server configuration', { status: 500 });

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const { data: rows, error } = await db.from('learning_reminders').select('user_id,email,reminder_time,time_zone,last_sent_local_date').eq('enabled', true);
  if (error) return new Response(error.message, { status: 500 });

  const now = new Date();
  const due = (rows as Row[] ?? []).filter((row) => {
    try {
      const local = localParts(now, row.time_zone);
      const [h, m] = String(row.reminder_time).split(':').map(Number);
      const diff = local.minutes - (h * 60 + m);
      return diff >= 0 && diff < WINDOW_MINUTES && row.last_sent_local_date !== local.date;
    } catch { return false; }
  });
  if (!due.length) return Response.json({ sent: 0 });

  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') } });
  const { data: progress } = await db.from('user_progress').select('user_id,data').in('user_id', due.map((r) => r.user_id));
  const streakOf = (id: string) => Number((progress ?? []).find((p) => p.user_id === id)?.data?.progress?.state?.streak ?? 0) || 0;

  let sent = 0;
  for (const row of due) {
    try {
      const local = localParts(now, row.time_zone);
      const pick = messages[(Number(local.date.replaceAll('-', '')) + row.user_id.charCodeAt(0)) % messages.length];
      const streak = streakOf(row.user_id);
      await transport.sendMail({
        from: `"EnglishQuest" <${env('SMTP_USER')}>`,
        to: row.email,
        subject: streak >= 2 ? `🔥 ${streak} дн. подряд — продолжим?` : pick.subject,
        html: html(pick.title, pick.text, streak, siteUrl),
      });
      await db.from('learning_reminders').update({ last_sent_local_date: local.date, updated_at: new Date().toISOString() }).eq('user_id', row.user_id);
      sent += 1;
    } catch (err) {
      console.error('Reminder skipped for user', row.user_id, String(err));
    }
  }
  return Response.json({ sent });
});
