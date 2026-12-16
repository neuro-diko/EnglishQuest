import {beforeEach, describe, it, expect, vi} from 'vitest';
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k)});
const {useIelts, initialIelts, validIelts, CALC_LIMIT} = await import('./store');
const {useProgress, initial} = await import('../../store');

const entry = {variant: 'academic' as const, listeningRaw: 30, readingRaw: 27, bands: {listening: 7, reading: 6.5, writing: 6, speaking: 6.5}, overall: 6.5, target: 7};
beforeEach(() => {useIelts.setState(initialIelts()); useProgress.setState(initial());});

describe('история калькулятора', () => {
  it('сохраняет расчёт сверху и считает использование калькулятора', () => {
    useIelts.getState().saveCalc(entry);
    useIelts.getState().saveCalc({...entry, overall: 7});
    expect(useIelts.getState().calcHistory.map(e => e.overall)).toEqual([7, 6.5]);
    expect(useProgress.getState().feats.calculator).toBe(2);
  });
  it(`хранит не больше ${CALC_LIMIT}`, () => {
    for (let i = 0; i < CALC_LIMIT + 5; i++) useIelts.getState().saveCalc(entry);
    expect(useIelts.getState().calcHistory).toHaveLength(CALC_LIMIT);
  });
  it('удаляет только выбранную запись', () => {
    const id = useIelts.getState().saveCalc(entry);
    useIelts.getState().saveCalc(entry);
    useIelts.getState().removeCalc(id);
    expect(useIelts.getState().calcHistory).toHaveLength(1);
  });
});

describe('импорт IELTS', () => {
  it('принимает старый экспорт без новых полей и заполняет их по умолчанию', () => {
    const old = {version: 1, profile: null, attempts: [], truth: false, threads: [], completed: [], issues: []};
    expect(validIelts(old)).toBe(true);
    useIelts.getState().saveCalc(entry);
    useIelts.getState().restore(old as never);
    expect(useIelts.getState().calcHistory).toEqual([]);
    expect(useIelts.getState().calcTarget).toBeNull();
  });
  it('принимает собственный экспорт с историей', () => {
    useIelts.getState().saveCalc(entry);
    const data = JSON.parse(JSON.stringify(useIelts.getState()));
    expect(validIelts(data)).toBe(true);
  });
  it('отклоняет повреждённую историю', () => {
    const base = JSON.parse(JSON.stringify(initialIelts()));
    expect(validIelts({...base, calcHistory: [{...entry, id: 'a', at: 1, overall: 6.3}]})).toBe(false);
    expect(validIelts({...base, calcHistory: [{...entry, id: 'a', at: 1, listeningRaw: 41}]})).toBe(false);
    expect(validIelts({...base, calcHistory: [{...entry, id: 'a', at: 1}, {...entry, id: 'a', at: 2}]})).toBe(false);
    expect(validIelts({...base, calcHistory: 'x'})).toBe(false);
    expect(validIelts({...base, calcTarget: 12})).toBe(false);
  });
});
