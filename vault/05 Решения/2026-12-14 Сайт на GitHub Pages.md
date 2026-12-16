---
type: решение
status: актуально
date: 2026-12-14
source: "слова Диаса в чате (дата примерная); .github/workflows/pages.yml"
---


# Основной сайт — GitHub Pages

## Решение
Сайт публикуется на GitHub Pages (`neuro-diko.github.io/EnglishQuest`) из GitHub Actions на каждый push в `main`: `npm test`, потом `npm run build:gemini`. Если тесты падают, сайт не обновляется.

## Почему
Причины в источниках не записаны. До этого был план на Netlify и артефакт Claude.

## Что из этого следует
- ИИ-функции ходят на отдельный адрес `VITE_AI_BASE`
- уточнить роль Netlify, см. [[Открытые вопросы]]

## Связано
[[Хостинг и сборки]]
