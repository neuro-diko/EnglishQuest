import {beforeEach, describe, it, expect, vi} from 'vitest';
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k)});
const {streakRisk} = await import('./game');
const {useProgress, initial, achievements} = await import('../store');
const {validateImport} = await import('./import');

const at = (day: string, hour: number) => new Date(`${day}T${String(hour).padStart(2, '0')}:30:00`);
const base = {streak: 4, lastActive: '2026-12-15', freezeWeek: null as string | null, minutes: 5, goal: 20};

describe('стрик под угрозой', () => {
  it('вечером, если вчера занимался и цель не выполнена — минуты до цели', () => {
    expect(streakRisk(at('2026-12-16', 18), base)).toBe(15);
    expect(streakRisk(at('2026-12-16', 23), {...base, minutes: 19})).toBe(1);
  });
  it('до 18:00 молчит', () => expect(streakRisk(at('2026-12-16', 17), base)).toBeNull());
  it('цель уже выполнена или сегодня день засчитан — молчит', () => {
    expect(streakRisk(at('2026-12-16', 20), {...base, minutes: 20})).toBeNull();
    expect(streakRisk(at('2026-12-16', 20), {...base, lastActive: '2026-12-16'})).toBeNull();
  });
  it('нет серии — нечего терять', () => {
    expect(streakRisk(at('2026-12-16', 20), {...base, streak: 0})).toBeNull();
    expect(streakRisk(at('2026-12-16', 20), {...base, lastActive: null})).toBeNull();
  });
  it('пропущен один день: напоминает, только если заморозка этой недели свободна', () => {
    const gap = {...base, lastActive: '2026-12-14'};
    expect(streakRisk(at('2026-12-16', 20), gap)).toBe(15);
    expect(streakRisk(at('2026-12-16', 20), {...gap, freezeWeek: '2026-12-14'})).toBeNull();
    expect(streakRisk(at('2026-12-16', 20), {...base, lastActive: '2026-12-10'})).toBeNull();
  });
});

describe('баннер и новые достижения', () => {
  beforeEach(() => {useProgress.setState(initial()); useProgress.getState().ensureDay();});
  it('скрытие баннера запоминается на сегодняшний день и попадает в экспорт', () => {
    useProgress.getState().hideStreakBanner();
    const s = useProgress.getState();
    expect(s.streakBannerDay).toBe(s.day);
    expect(validateImport({version: 1, progress: JSON.parse(JSON.stringify(s))}).streakBannerDay).toBe(s.day);
    expect(() => validateImport({version: 1, progress: {...JSON.parse(JSON.stringify(s)), streakBannerDay: 'вчера'}})).toThrow();
  });
  const earned = (id: string) => achievements.find(a => a[0] === id)![3](useProgress.getState());
  it('новые значки есть в общем списке и открываются от своих действий', () => {
    const ids = achievements.map(a => a[0]);
    for (const id of ['calculator', 'book-first', 'book-test', 'verbs50', 'speed15', 'tenses', 'minigames']) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['calculator', 'book-first', 'book-test', 'verbs50', 'speed15', 'tenses', 'minigames']) expect(earned(id), id).toBe(false);
    const s = useProgress.getState();
    s.feat('calculator'); s.feat('bookSkills'); s.feat('bookTests'); s.feat('miniGames', 10); s.feat('speedBest', 15);
    for (let i = 0; i < 50; i++) s.markVerb('v' + i, true);
    for (let i = 0; i < 12; i++) s.seeTense('t' + i);
    for (const id of ['calculator', 'book-first', 'book-test', 'verbs50', 'speed15', 'tenses', 'minigames']) expect(earned(id), id).toBe(true);
  });
  it('новые типы квестов засчитываются', () => {
    const day = useProgress.getState().day;
    useProgress.setState({quests: [{id: day + '-verbs', type: 'verbs', title: '', target: 10, progress: 0, xp: 40, claimed: false, topic: 'present'}, {id: day + '-minigame', type: 'minigame', title: '', target: 3, progress: 0, xp: 30, claimed: false, topic: 'present'}, {id: day + '-book', type: 'book', title: '', target: 1, progress: 0, xp: 30, claimed: false, topic: 'present'}]});
    const s = useProgress.getState();
    s.quest('verbs', 12); s.quest('minigame', 3); s.quest('book');
    expect(useProgress.getState().quests.every(q => q.claimed)).toBe(true);
    expect(useProgress.getState().bonusDay).toBe(day);
  });
});
