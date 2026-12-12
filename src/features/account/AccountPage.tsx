import { FormEvent, useEffect, useState } from 'react';
import { accountRedirectUrl, enabledProviders, requireSupabase, supabase } from '../../lib/supabase';
import './account.css';

type Reminder = {
  enabled: boolean;
  reminder_time: string;
  time_zone: string;
};

export default function AccountPage() {
  const [email, setEmail] = useState('');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [reminder, setReminder] = useState<Reminder>({
    enabled: false,
    reminder_time: '18:00',
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  });
  const [notice, setNotice] = useState(() => {
    const failure = sessionStorage.getItem('eq-auth-error');
    if (!failure) return '';
    sessionStorage.removeItem('eq-auth-error');
    return /expired|invalid/i.test(failure)
      ? 'Ссылка для входа устарела или уже использована. Запроси новую — она придёт за минуту.'
      : `Не получилось войти: ${failure}`;
  });
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    enabledProviders().then((providers) => setGoogleEnabled(Boolean(providers.google)));
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const client = supabase;
    client.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      setSignedInEmail(data.user.email ?? null);
      const { data: preferences } = await client
        .from('learning_reminders')
        .select('enabled, reminder_time, time_zone')
        .maybeSingle();
      if (active && preferences) setReminder(preferences as Reminder);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSignedInEmail(session?.user.email ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function sendMagicLink(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const client = requireSupabase();
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: accountRedirectUrl() },
      });
      if (error) throw error;
      setNotice('Письмо со ссылкой уже в пути. Открой почту (проверь «Спам») и нажми на ссылку — откроется EnglishQuest, и ты войдёшь.');
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setNotice(/rate limit|security purposes|too many/i.test(message)
        ? 'Сейчас слишком много запросов на вход. Подожди немного и попробуй ещё раз — или открой ссылку из последнего письма, если оно уже пришло.'
        : /invalid.*email|email.*invalid/i.test(message)
          ? 'Похоже, в адресе почты опечатка. Проверь и попробуй ещё раз.'
          : 'Не удалось отправить письмо. Попробуй ещё раз через минуту.');
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    setNotice('');
    try {
      const { error } = await requireSupabase().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: accountRedirectUrl() },
      });
      if (error) throw error;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Не удалось начать вход через Google.');
      setBusy(false);
    }
  }

  async function saveReminder(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const client = requireSupabase();
      const { data } = await client.auth.getUser();
      if (!data.user) throw new Error('Сначала войди в аккаунт.');
      const { error } = await client.from('learning_reminders').upsert({
        user_id: data.user.id,
        email: data.user.email,
        enabled: reminder.enabled,
        reminder_time: reminder.reminder_time,
        time_zone: reminder.time_zone,
      });
      if (error) throw error;
      setNotice(reminder.enabled ? 'Готово! Напомним о занятии в выбранное время.' : 'Напоминания выключены.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Не удалось сохранить настройки.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await requireSupabase().auth.signOut();
    setSignedInEmail(null);
    setNotice('Ты вышел из аккаунта.');
  }

  if (!supabase) {
    return <div className="eq-account"><h1>Аккаунт ученика</h1><p>Владелец сайта ещё не подключил Supabase.</p></div>;
  }

  return (
    <div className="eq-account">
      <header className="eq-account__intro">
        <span className="eq-account__eyebrow">ТВОЙ УЧЕБНЫЙ РИТМ</span>
        <h1>{signedInEmail ? 'Рада видеть тебя снова!' : 'Продолжим английский?'}</h1>
        <p>{signedInEmail ? 'Твой прогресс сохраняется в аккаунте — продолжай с телефона или компьютера.' : 'Войди, чтобы прогресс не потерялся, был на всех твоих устройствах и чтобы мы мягко напоминали о занятиях.'}</p>
      </header>

      {!signedInEmail ? (
        <section className="eq-account__panel">
          {googleEnabled && (
            <>
              <button className="eq-account__google" type="button" disabled={busy} onClick={signInWithGoogle}>
                Продолжить с Google
              </button>
              <div className="eq-account__divider"><span>или по email</span></div>
            </>
          )}
          <form onSubmit={sendMagicLink} className="eq-account__form">
            <label htmlFor="eq-email">Твоя почта</label>
            <input id="eq-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            <button type="submit" disabled={busy}>{busy ? 'Отправляем…' : 'Получить ссылку для входа'}</button>
          </form>
          <small>Пароль придумывать не нужно — отправим безопасную ссылку на почту.</small>
        </section>
      ) : (
        <section className="eq-account__panel">
          <p className="eq-account__signed">Вошёл как <strong>{signedInEmail}</strong></p>
          <p className="eq-account__sync">✓ Прогресс, словарь и IELTS-попытки синхронизируются автоматически.</p>
          <form onSubmit={saveReminder} className="eq-account__form">
            <label className="eq-account__toggle">
              <input type="checkbox" checked={reminder.enabled} onChange={(e) => setReminder({ ...reminder, enabled: e.target.checked })} />
              <span><strong>Напоминать о занятии</strong><small>Одно письмо в день в выбранное время.</small></span>
            </label>
            <label htmlFor="eq-time">Время по твоему часовому поясу</label>
            <input id="eq-time" type="time" value={reminder.reminder_time} onChange={(e) => setReminder({ ...reminder, reminder_time: e.target.value })} />
            <label htmlFor="eq-zone">Часовой пояс</label>
            <input id="eq-zone" value={reminder.time_zone} onChange={(e) => setReminder({ ...reminder, time_zone: e.target.value })} placeholder="Asia/Almaty" required />
            <button type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить напоминание'}</button>
          </form>
          <button className="eq-account__signout" type="button" onClick={signOut}>Выйти</button>
        </section>
      )}
      {notice && <p className="eq-account__notice" role="status">{notice}</p>}
      <p className="eq-account__privacy">Твою почту видим только мы: она нужна для входа и напоминаний, мы никому её не передаём и не шлём рекламу. Прогресс хранится в защищённой базе, доступ к нему есть только у тебя. Удалить аккаунт — напиши владельцу EnglishQuest.</p>
    </div>
  );
}
