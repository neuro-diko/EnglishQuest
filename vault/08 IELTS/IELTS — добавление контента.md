---
type: факт
status: актуально
date: 2026-12-16
source: "README.md, раздел «Добавление IELTS-контента»"
---


# IELTS — добавление контента

Файлы — `src/content/ielts/`: `exams.json`, `writing.json`, `speaking.json`, `lessons.json`, `vocabulary.json`. Типы — `src/features/ielts/types.ts`.

ID стабильны, новые материалы получают новые ID. Вопрос Reading/Listening: `id`, `kind`, `prompt`, `answer: string[]`, `explanation` на русском; для пропусков `maxWords`, для выбора `options`. У полного теста (`full: true`) ровно 40 вопросов: Reading — 3 секции, Listening — 4 по 10.

Ответ должен однозначно следовать из текста или скрипта. После правки — `npm test` и `npm run build`.
