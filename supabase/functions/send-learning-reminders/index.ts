import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

  const secret = Deno.env.get('REMINDER_JOB_SECRET');
  if (!secret || request.headers.get('x-reminder-job-secret') !== secret) {
    return new Response('Unauthorized', { status: 401, headers: cors });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const resendKey = Deno.env.get('RESEND_API_KEY');
  const fromEmail = Deno.env.get('REMINDER_FROM_EMAIL');
  const siteUrl = Deno.env.get('SITE_URL') ?? 'https://englishquest.example';
  if (!supabaseUrl || !serviceKey || !resendKey || !fromEmail) {
    return new Response('Missing server configuration', { status: 500, headers: cors });
  }

  const db = createClient(supabaseUrl, serviceKey);
  const { data: preferences, error } = await db.from('learning_reminders')
    .select('user_id,email,reminder_time,time_zone,last_sent_local_date')
    .eq('enabled', true);
  if (error) return new Response(error.message, { status: 500, headers: cors });

  const now = new Date();
  let sent = 0;
  for (const row of preferences ?? []) {
    try {
      const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: row.time_zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: row.time_zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
      const localTime = `${parts.find((part) => part.type === 'hour')?.value}:${parts.find((part) => part.type === 'minute')?.value}`;
      if (localTime !== String(row.reminder_time).slice(0, 5) || row.last_sent_local_date === localDate) continue;

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: fromEmail,
          to: [row.email],
          subject: 'Твой английский ждёт маленького шага ✨',
          html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#20283a"><p style="font-size:34px">🌱</p><h1 style="font-size:25px">Пять минут — и ты уже ближе к цели</h1><p style="line-height:1.7;color:#566176">Твой английский прогресс строится из небольших шагов. Загляни сегодня на урок, выполни одно задание или продолжи IELTS-практику.</p><p style="margin:28px 0"><a href="${siteUrl}" style="background:#6754d9;color:#fff;text-decoration:none;padding:13px 18px;border-radius:10px;font-weight:bold">Продолжить занятие →</a></p><p style="font-size:12px;color:#8790a0">Это напоминание включено в настройках аккаунта. Отключить его можно в любое время.</p></div>`,
        }),
      });
      if (!response.ok) continue;
      const { error: updateError } = await db.from('learning_reminders').update({ last_sent_local_date: localDate, updated_at: new Date().toISOString() }).eq('user_id', row.user_id);
      if (!updateError) sent += 1;
    } catch (err) {
      console.error('Reminder skipped for user', row.user_id, err);
    }
  }
  return new Response(JSON.stringify({ sent }), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
