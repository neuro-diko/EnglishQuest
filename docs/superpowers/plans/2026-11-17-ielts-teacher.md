# EnglishQuest IELTS Teacher Implementation Plan

> **For agentic workers:** Native implementation in this session. Use the existing design and verify each deliverable; request a fresh final review.

**Goal:** Add IELTS Academic/General preparation and a prominent AI teacher, fix automatic course progression, and explain dictation mistakes.
**Architecture:** Preserve existing course progress. A separate IELTS store/content bank handles exam work; server-only ElevenLabs teacher sessions provide live coaching. Pure functions handle routing, scoring, timers and planning.
**Tech Stack:** Existing React/TypeScript/Zustand/Vite/Worker/Vitest, no new runtime framework.
**Spec:** ../specs/2026-11-17-ielts-teacher-design.md, extended by the user's 17 November request for a visible `/truth` tough coach, automatic lesson progression, and dictation grammar explanations.

## Global Constraints
- Preserve site identity, private access, local progress and old exports.
- Strict coach is user requested, switchable; criticize effort/errors, not personal worth or protected traits. No invented pronunciation scores.
- Never read or expose local credentials. Live services use existing ElevenLabs runtime secrets.
- Academic and General have distinct Reading/Writing; no fabricated official bands or empty feature buttons.

## Review Focus
- Finishing a lesson, practice or daily quest must persist completion and lead to the next course activity without manual reconstruction.
- Enter/route changes cannot duplicate answers or retain the previous lesson state.
- Dictation must not expose its answer before submission; comparison and explanation must distinguish spelling, missing words and grammar.
- Reload/background time must not restart timed work; network failure must preserve writing drafts.
- Missing AI scores/audio must never be rendered as zero or a real IELTS result.

### Task 1: Course continuation and dictation
Files: src/lib/course.ts, src/lib/dictation.ts, corresponding tests; Session.tsx, Exercise.tsx, store.ts.
- [x] Add regression tests for completion and next-step selection, practice credit, word-level dictation comparison.
- [x] Implement nextCourseActivity(progress), idempotent lesson completion in matching practice, end-of-session continuation and route-key reset.
- [x] Add offline immediate dictation diff/rules and optional teacher explanation after checking.
- [x] Run tests and build.

### Task 2: IELTS content and local state
Files: src/content/ielts/*, src/features/ielts/types.ts, store.ts, logic.ts, logic.test.ts.
- [x] Define typed original Reading/Listening sets, Writing tasks, Speaking topics, lessons, vocabulary and games.
- [x] Implement persisted profile/drafts/attempts/issues/plan with bounded history and idempotent XP.
- [x] Test scoring, timer/expiry, band limits, plan dates, schemas and content invariants; build.

### Task 3: Teacher integration and visible entry
Files: worker/tutor-config.mjs, worker/api.mjs/tests, scripts/provision-tutor.mjs, src/features/ielts/Tutor.tsx, src/lib/tutor.ts; App.tsx, Dashboard.tsx.
- [x] Separate private teacher session endpoint and schema-validated coaching replies. Keep existing roleplay agent unchanged.
- [x] Implement voice/text sessions, user-triggered microphone, `/truth` toggle and prominent home/nav entry; include dictation context.
- [x] Persist limited local threads/results; preserve errors and timeout behavior.
- [x] Run tests/build; perform bounded live smoke if existing authorization covers it.

### Task 4: IELTS screens and exam flows
Files: src/features/ielts/*.tsx, styles; App.tsx, Pages.tsx, README, AGENTS.
- [x] Profile, daily plan, exercises, timed/draft attempts, writing feedback, speaking examiner, history/comparison, vocabulary/games.
- [x] Extend export/import/reset atomically without breaking v1. Add deterministic local completion and XP bridges.
- [x] Verify content assertions, integration tests and build.

### Task 5: Review and publication
- [x] Browser QA at 375/768/1440, dark, keyboard, dictation, route transition, empty/failed/expired state.
- [x] Fresh review, fix findings, full tests/build; package/push via Sites helper and deploy same private project.
- [x] Report deployed URL, implemented behavior and remaining evaluation/audio limitations accurately.

## Verification notes
57 Vitest tests pass; production build and Worker ESM validation pass. Native browser QA verified one completed lesson → next topic, inline/post-check dictation hints, live Quest JSON teaching and requested /truth profanity, profile variant switching, timed Reading draft after reload, and Writing submission. Listening audio bulk generation and real microphone input are deliberately left to explicit owner controls; no synthetic acoustic score. Initial content asset review and fresh source review found no remaining source blockers after corrections.
