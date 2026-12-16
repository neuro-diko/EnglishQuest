/** Hand a context to the existing AI teacher page (/teacher reads and clears it once on mount). */
export const TEACHER_CONTEXT_KEY = 'englishquest-teacher-context';
export interface TeacherEntry {mode: string; title: string; context: string; ask: string}
export function teacherContext(entry: TeacherEntry) {
  return JSON.stringify({mode: entry.mode, topic: entry.title, rule: entry.context.slice(0, 6000), ask: entry.ask});
}
export function prepareTeacher(entry: TeacherEntry) {
  try {sessionStorage.setItem(TEACHER_CONTEXT_KEY, teacherContext(entry));} catch {/* storage blocked: the teacher opens without a prefill */}
}
/** Prefilled question for a grammar rule. */
export const ruleQuestion = (title: string) => `Объясни правило «${title}» простыми словами: когда его использовать, 3 примера из жизни и частые ошибки русскоговорящих. В конце дай мне 3 коротких задания на проверку.`;
