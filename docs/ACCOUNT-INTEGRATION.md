# Инструкция по подключению

Этот пакет рассчитан на текущий проект EnglishQuest на React + Vite. Он содержит готовые новые модули; страницу, меню и маршруты нужно соединить с ними вручную, подстраивая под существующую структуру приложения.

## 1. Зависимость и настройки сайта

В корне проекта выполни `npm install @supabase/supabase-js`. В `.env` добавь:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Значения находятся в Supabase → Project Settings → API. Публичный anon/publishable ключ можно использовать в клиенте при включённом RLS. Service role key никогда не добавляй в Vite `.env`.

## 2. Вставь страницы в приложение

1. Скопируй `src/lib/supabase.ts`, `src/features/account/AccountPage.tsx` и `account.css` в те же пути.
2. Добавь пункт «Аккаунт» в существующую навигацию и маршрут `/account`, который рендерит `<AccountPage />`. Приложение должно иметь SPA fallback для `/account`.
3. Скопируй `FastTrackCard.tsx` и его CSS. Импортируй компонент в существующую IELTS-страницу, добавь `<FastTrackCard onStart={() => {/* открыть существующую IELTS-практику */}} />` в верхнюю часть IELTS-раздела. Подключи кнопку к имеющемуся маршруту IELTS-подготовки.
4. В Supabase → Authentication → URL Configuration укажи адрес сайта в Site URL и добавь `https://YOUR_DOMAIN/account` в Redirect URLs (для локальной разработки добавь `http://localhost:5173/account`).
5. Для Google включи провайдера в Authentication → Sign In / Providers → Google и заполни OAuth client ID/secret из Google Cloud Console. В Google OAuth настройках добавь callback URL Supabase, показанный в карточке провайдера.

## 3. Таблица напоминаний

Примени SQL-файл миграции в Supabase SQL Editor или через CLI: `supabase/migrations/20261208090000_learning_reminders.sql`. RLS разрешает вошедшему пользователю читать и менять только собственные настройки. Форма позволяет выбрать время, часовой пояс и включить/выключить письма.

## 4. Отправка писем

Письма отправляются через Resend. Для продакшена подтверди домен отправителя в Resend и задай секреты Supabase:

```sh
supabase secrets set RESEND_API_KEY=re_... REMINDER_FROM_EMAIL="EnglishQuest <learn@your-domain.com>" SITE_URL="https://YOUR_DOMAIN" REMINDER_JOB_SECRET="случайная-длинная-строка"
supabase functions deploy send-learning-reminders
```

Edge Function требует `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` как серверные секреты проекта. Если CLI не подставляет их автоматически в окружение функции, задай также:

```sh
supabase secrets set SUPABASE_URL="https://YOUR_PROJECT.supabase.co" SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
```

Запускай функцию POST-запросом раз в минуту из Supabase Cron (pg_cron + pg_net) или внешнего планировщика. Передавай заголовки `Content-Type: application/json` и `x-reminder-job-secret: REMINDER_JOB_SECRET`. URL функции: `https://YOUR_PROJECT.supabase.co/functions/v1/send-learning-reminders`. Сервисный ключ и job secret храни только в защищённом хранилище планировщика, не в браузере/репозитории. Периодический вызов проверяет локальное время каждого ученика и отправляет максимум одно письмо в местную календарную дату.

Проверь в тестовой среде: регистрацию по ссылке, Google OAuth, сохранение времени, включение/выключение, получение одного письма и повторный запуск без дубликата. Пока домен Resend не подтверждён, письма могут иметь ограничения получателей.
