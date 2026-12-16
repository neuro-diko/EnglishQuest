import {beforeEach, describe, it, expect, vi} from 'vitest';
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k)});
const {useIelts, initialIelts, validIelts} = await import('./store');
const {useProgress, initial} = await import('../../store');
const {cambridgeBooks, popularIds, bookKey, parseBookKey, entryBand, bookStats, editionsOf, validBookLog, bookProgress} = await import('./bookLogic');

beforeEach(() => {useIelts.setState(initialIelts()); useProgress.setState(initial()); useProgress.getState().ensureDay();});

describe('серия Cambridge IELTS', () => {
  it('книги 1–21 без пропусков, новые сверху', () => {
    expect(cambridgeBooks.map(b => b.number)).toEqual(Array.from({length: 21}, (_, i) => 21 - i));
    expect(new Set(cambridgeBooks.map(b => b.id)).size).toBe(21);
  });
  it('«Популярные» — пять последних томов', () => {
    expect([...popularIds].sort()).toEqual(['c17', 'c18', 'c19', 'c20', 'c21']);
  });
  it('1–10 — один том, 11+ — отдельные Academic и General Training', () => {
    for (const b of cambridgeBooks) expect(editionsOf(b), b.id).toEqual(b.number >= 11 ? ['academic', 'general'] : ['academic']);
  });
  it('ссылки только на официальный cambridge.org, без PDF и аудио', () => {
    for (const b of cambridgeBooks) {
      const u = new URL(b.url);
      expect(['www.cambridge.org', 'cambridge.org', 'www.cambridgeenglish.org', 'ielts.org', 'www.ielts.org'], b.id).toContain(u.hostname);
      expect(u.protocol).toBe('https:');
      expect(b.url, b.id).not.toMatch(/\.(pdf|mp3|zip)(\?|$)/i);
    }
  });
});

describe('ключи и баллы секций', () => {
  it('ключ туда и обратно', () => {
    const k = bookKey('c21', 'general', 3, 'R');
    expect(k).toBe('c21:general:3:R');
    expect(parseBookKey(k)).toEqual({bookId: 'c21', edition: 'general', test: 3, skill: 'R'});
    expect(parseBookKey('c21:general:5:R')).toBeNull();
    expect(parseBookKey('x:academic:1:L')).toBeNull();
  });
  it('Reading пересчитывается по таблице издания, Listening — общей', () => {
    expect(entryBand('c21:academic:1:R', {score: 30})).toBe(7);
    expect(entryBand('c21:general:1:R', {score: 30})).toBe(6);
    expect(entryBand('c21:general:1:L', {score: 30})).toBe(7);
    expect(entryBand('c21:general:1:W', {score: 6.5})).toBe(6.5);
    expect(entryBand('c21:general:1:W', {score: null})).toBeNull();
  });
});

describe('трекер в хранилище', () => {
  const log = () => useIelts.getState().logBook;
  it('первая отметка секции: +10 XP, квест и счётчик, повторная — без награды', () => {
    log()(bookKey('c21', 'academic', 1, 'L'), {score: 30});
    expect(useProgress.getState().xp).toBe(10);
    expect(useProgress.getState().feats.bookSkills).toBe(1);
    log()(bookKey('c21', 'academic', 1, 'L'), {done: false, score: null});
    log()(bookKey('c21', 'academic', 1, 'L'), {score: 31});
    expect(useProgress.getState().xp).toBe(10);
  });
  it('целый тест (4 навыка) даёт бонус один раз', () => {
    for (const s of ['L', 'R', 'W', 'S'] as const) log()(bookKey('c20', 'general', 2, s), {done: true});
    expect(useProgress.getState().feats.bookTests).toBe(1);
    const xp = useProgress.getState().xp;
    expect(xp).toBe(4 * 10 + 20);
    log()(bookKey('c20', 'general', 2, 'S'), {done: false});
    log()(bookKey('c20', 'general', 2, 'S'), {done: true});
    expect(useProgress.getState().feats.bookTests).toBe(1);
    expect(useProgress.getState().xp).toBe(xp);
  });
  it('неверный балл не сохраняется', () => {
    log()(bookKey('c21', 'academic', 1, 'L'), {score: 41});
    log()(bookKey('c21', 'academic', 1, 'W'), {score: 6.3});
    log()('bad-key', {done: true});
    expect(useIelts.getState().bookLog).toEqual({});
  });
  it('статистика: начатые книги, тесты целиком, средний band', () => {
    log()(bookKey('c21', 'academic', 1, 'L'), {score: 30}); // 7
    log()(bookKey('c21', 'academic', 2, 'L'), {score: 23}); // 6
    log()(bookKey('c19', 'general', 1, 'R'), {score: 30}); // 6 (GT)
    log()(bookKey('c19', 'general', 1, 'W'), {done: true}); // без балла
    const st = bookStats(useIelts.getState().bookLog);
    expect(st.booksStarted).toBe(2);
    expect(st.testsDone).toBe(0);
    expect(st.sectionsDone).toBe(4);
    expect(st.average).toEqual({L: 6.5, R: 6, W: null, S: null});
    expect(bookProgress(useIelts.getState().bookLog, 'c21', 'academic')).toBe(2);
  });
  it('экспорт с трекером проходит проверку, старый без него — тоже; мусор отклоняется', () => {
    log()(bookKey('c21', 'academic', 1, 'L'), {score: 30});
    expect(validIelts(JSON.parse(JSON.stringify(useIelts.getState())))).toBe(true);
    const old = {version: 1, profile: null, attempts: [], truth: false, threads: [], completed: [], issues: []};
    expect(validIelts(old)).toBe(true);
    useIelts.getState().restore(old as never);
    expect(useIelts.getState().bookLog).toEqual({});
    expect(validBookLog({'c21:academic:1:L': {done: true, score: 41, rewarded: true, at: 1}})).toBe(false);
    expect(validBookLog({'c21:academic:1:W': {done: true, score: 6.5, rewarded: true, at: 1}})).toBe(true);
    expect(validBookLog({'evil': {done: true, score: null, rewarded: true, at: 1}})).toBe(false);
  });
});
