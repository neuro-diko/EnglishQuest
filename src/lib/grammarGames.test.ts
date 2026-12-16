import {describe, it, expect} from 'vitest';
import {tenses, irregularVerbs, topics} from '../content';
import {sentenceText, tenseGrid, orderRounds, errorRounds, tilesFor, orderable, speedQuestion, verbFormCorrect, forms, regularised, verbDeck, speedXp} from './grammarGames';
import {correct} from './game';

describe('лента времён', () => {
  it('12 времён: 3 времени × 4 аспекта, без дублей', () => {
    expect(tenses).toHaveLength(12);
    expect(new Set(tenses.map(t => t.id)).size).toBe(12);
    const grid = tenseGrid(tenses);
    expect(grid.flat().every(Boolean)).toBe(true);
    expect(new Set(grid.flat().map(t => t.id)).size).toBe(12);
  });
  it('у каждого времени формула +/−/?, применение, 3 примера с переводом и слова-сигналы', () => {
    for (const t of tenses) {
      expect(t.formula.positive && t.formula.negative && t.formula.question, t.id).toBeTruthy();
      expect(t.uses.length, t.id).toBeGreaterThan(0);
      expect(t.signals.length, t.id).toBeGreaterThan(2);
      expect(t.examples, t.id).toHaveLength(3);
      for (const e of t.examples) {
        expect(e.ru.trim(), t.id).not.toBe('');
        expect(e.parts.some(([, r]) => r === 's'), `${t.id}: подлежащее`).toBe(true);
        expect(e.parts.some(([, r]) => r === 'v'), `${t.id}: глагол`).toBe(true);
        expect(e.parts.every(([text, r]) => text.length > 0 && ['s', 'a', 'v', 'o', 'x'].includes(r))).toBe(true);
      }
    }
  });
  it('ссылки на темы ведут на существующие темы', () => {
    for (const t of tenses) if (t.topic) expect(topics.some(x => x.id === t.topic), t.id).toBe(true);
  });
  it('собирает текст предложения без пробела перед знаками', () => {
    expect(sentenceText([['She', 's'], ['works', 'v'], ['.', 'x']])).toBe('She works.');
    expect(sentenceText([['Have', 'a'], ['you', 's'], ['seen', 'v'], ['snow', 'o'], ['?', 'x']])).toBe('Have you seen snow?');
  });
});

describe('мини-игры после правила', () => {
  it('в каждой теме есть раунды «Собери» и «Исправь ошибку» из реальных предложений темы', () => {
    for (const t of topics) {
      const order = orderRounds(t, 5, 1);
      const errors = errorRounds(t);
      expect(order.length, t.id).toBeGreaterThanOrEqual(2);
      expect(errors.length, t.id).toBeGreaterThanOrEqual(1);
      for (const e of order) {
        const sentences = [...t.examples.map(x => x.en), ...t.exercises.map(x => x.answer[0])];
        expect(sentences.some(s => correct(s, e.answer)), `${e.id} — реальное предложение темы`).toBe(true);
        // Placing all tiles in the original order must be accepted by the shared checker.
        expect(correct(e.options!.join(' '), e.answer), e.id).toBe(true);
      }
      for (const e of errors) expect(e.type).toBe('error');
    }
  });
  it('раунды детерминированы при одинаковой соли', () => {
    expect(orderRounds(topics[0], 5, 7)).toEqual(orderRounds(topics[0], 5, 7));
  });
  it('плитки не выдают последний знак, длинные/спорные примеры не берутся', () => {
    expect(tilesFor('I am reading a book now.')).toEqual(['I', 'am', 'reading', 'a', 'book', 'now']);
    expect(orderable('I like it.')).toBe(false);
    expect(orderable('He goes / is going to work.')).toBe(false);
    expect(orderable('She has lived here since 2019.')).toBe(true);
  });
});

describe('неправильные глаголы', () => {
  it('около 100 частых глаголов, у всех три формы и перевод, id уникальны', () => {
    expect(irregularVerbs.length).toBeGreaterThanOrEqual(100);
    expect(new Set(irregularVerbs.map(v => v.id)).size).toBe(irregularVerbs.length);
    for (const v of irregularVerbs) expect(v.v1 && v.v2 && v.v3 && v.ru, v.id).toBeTruthy();
  });
  it('принимает любую из альтернативных форм, регистр не важен', () => {
    expect(forms('burnt/burned')).toEqual(['burnt', 'burned']);
    expect(verbFormCorrect(' Burned ', 'burnt/burned')).toBe(true);
    expect(verbFormCorrect('burn', 'burnt/burned')).toBe(false);
    expect(verbFormCorrect('', 'went')).toBe(false);
  });
  it('типичная ошибка-«регуляризация»', () => {
    expect(regularised('go')).toBe('goed');
    expect(regularised('make')).toBe('maked');
    expect(regularised('fly')).toBe('flied');
  });
  it('вопрос скоростного раунда: 4 разных варианта и ровно один верный', () => {
    for (let seed = 1; seed < 300; seed++) {
      const q = speedQuestion(irregularVerbs, seed);
      expect(new Set(q.options.map(o => o.toLowerCase())).size, `seed ${seed}`).toBe(4);
      expect(q.options.filter(o => verbFormCorrect(o, q.verb[q.ask])), `seed ${seed}`).toHaveLength(1);
    }
    expect(speedQuestion(irregularVerbs, 42)).toEqual(speedQuestion(irregularVerbs, 42));
  });
  it('колода: «ещё раз» первыми, фильтры «учу» / «знаю»', () => {
    const v = irregularVerbs.slice(0, 4);
    const state = {[v[0].id]: 'known', [v[2].id]: 'again'} as Record<string, 'known' | 'again'>;
    expect(verbDeck(v, state, 'all')[0].id).toBe(v[2].id);
    expect(verbDeck(v, state, 'all').at(-1)!.id).toBe(v[0].id);
    expect(verbDeck(v, state, 'learn').map(x => x.id)).not.toContain(v[0].id);
    expect(verbDeck(v, state, 'known').map(x => x.id)).toEqual([v[0].id]);
  });
  it('XP за раунд ограничен', () => {
    expect(speedXp(-3)).toBe(0);
    expect(speedXp(12)).toBe(12);
    expect(speedXp(99)).toBe(30);
  });
});
