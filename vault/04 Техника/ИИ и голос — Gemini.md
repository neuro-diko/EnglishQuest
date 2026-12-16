---
type: факт
status: актуально
date: 2026-12-16
source: "src/gemini/llm.ts, netlify/edge-functions/, .github/workflows/pages.yml, коммиты ee46662, fd9df2e, 2f2d8c0; слова Диаса в чате"
---


# ИИ и голос — Gemini

Учитель Quest работает на Gemini. Клиент `src/gemini/llm.ts` шлёт сообщения на `${VITE_AI_BASE}/ai/chat`. Это Edge Function Netlify (`netlify/edge-functions/ai-chat.js`), ключ Google хранится только на сервере. Озвучка — `ai-speech.js`, Gemini TTS с 8 голосами.

Сайт на GitHub Pages статический, поэтому ИИ-запросы идут на отдельный адрес из `VITE_AI_BASE` (переменная в настройках GitHub Actions). Скорее всего, это сайт на Netlify — не проверили.

Голос: по умолчанию голос браузера (`browserTts`, выбор лучшего голоса в `lib/bestVoice.ts`). Живой голос Gemini — по желанию, бесплатно 10 в день, отдаётся короткими кусками с предзагрузкой.

ElevenLabs больше не нужен для учителя. Что осталось от него в коде — [[Открытые вопросы]].

Связано: [[ИИ-учитель Quest]], [[2026-12-12 ИИ-учитель на Gemini вместо ElevenLabs]].
