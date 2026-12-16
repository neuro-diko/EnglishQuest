import {beforeEach, describe, it, expect, vi} from 'vitest';
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k)});
const {useProgress, initial} = await import('../store');
const {validateImport} = await import('./import');
const {TEACHER_CONTEXT_KEY, teacherContext, ruleQuestion} = await import('./tutorEntry');
const {teacherPrefill} = await import('../features/ielts/Tutor');

beforeEach(() => {useProgress.setState(initial()); useProgress.getState().ensureDay();});

describe('неправильные глаголы в прогрессе', () => {
  it('«Знаю» даёт XP один раз на глагол, даже после «Ещё раз»', () => {
    const s = useProgress.getState();
    s.markVerb('go', true);
    const xp = useProgress.getState().xp;
    expect(xp).toBe(2);
    s.markVerb('go', false);
    s.markVerb('go', true);
    expect(useProgress.getState().xp).toBe(xp);
    expect(useProgress.getState().verbs.go).toBe('known');
  });
  it('«Ещё раз» не даёт XP', () => {
    useProgress.getState().markVerb('see', false);
    expect(useProgress.getState().xp).toBe(0);
    expect(useProgress.getState().verbs.see).toBe('again');
  });
});

describe('лента времён', () => {
  it('запоминает открытые времена без дублей', () => {
    const s = useProgress.getState();
    s.seeTense('past-simple'); s.seeTense('past-simple'); s.seeTense('future-perfect');
    expect(useProgress.getState().tensesSeen).toEqual(['past-simple', 'future-perfect']);
  });
});

describe('импорт новых полей', () => {
  const exported = () => JSON.parse(JSON.stringify(useProgress.getState()));
  it('старый экспорт без feats/verbs/tensesSeen принимается и получает значения по умолчанию', () => {
    useProgress.getState().markVerb('go', true);
    const old = exported(); delete old.feats; delete old.verbs; delete old.tensesSeen;
    useProgress.getState().importProgress({version: 1, progress: old});
    expect(useProgress.getState().verbs).toEqual({});
    expect(useProgress.getState().tensesSeen).toEqual([]);
    expect(useProgress.getState().feats).toEqual({});
  });
  it('собственный экспорт с новыми полями проходит проверку', () => {
    useProgress.getState().markVerb('go', true); useProgress.getState().seeTense('past-simple');
    expect(validateImport({version: 1, progress: exported()}).verbs).toEqual({go: 'known'});
  });
  it('повреждённые новые поля отклоняются', () => {
    expect(() => validateImport({version: 1, progress: {...exported(), verbs: {go: 'maybe'}}})).toThrow();
    expect(() => validateImport({version: 1, progress: {...exported(), feats: {calculator: -1}}})).toThrow();
    expect(() => validateImport({version: 1, progress: {...exported(), tensesSeen: [1]}})).toThrow();
  });
});

describe('вход к ИИ-учителю из правила', () => {
  it('контекст правила подставляет свой вопрос', () => {
    const raw = teacherContext({mode: 'rule', title: 'Past Simple', context: 'V2', ask: ruleQuestion('Past Simple')});
    expect(TEACHER_CONTEXT_KEY).toBe('englishquest-teacher-context');
    expect(teacherPrefill(raw)).toContain('Past Simple');
  });
  it('старый контекст диктанта сохраняет прежний вопрос', () => {
    expect(teacherPrefill(JSON.stringify({mode: 'dictation', given: 'x'}))).toMatch(/^Разбери мой ответ/);
    expect(teacherPrefill('не json')).toMatch(/^Разбери мой ответ/);
  });
});
