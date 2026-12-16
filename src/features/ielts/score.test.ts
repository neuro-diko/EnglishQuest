import {describe, it, expect} from 'vitest';
import {BAND_TABLES, type BandTableId} from './bandTables';
import {rawToBand, roundOverall, overallBand, calculate, bandGap, isValidRaw, isValidBand, readingBand, listeningBand, rawForBand, parseNumber} from './score';
import {approximateBand} from './logic';

const TABLES = Object.keys(BAND_TABLES) as BandTableId[];

describe('таблицы пересчёта', () => {
  it.each(TABLES)('%s покрывает 0–40 без пропусков и пересечений', id => {
    for (let raw = 0; raw <= 40; raw++) {
      const rows = BAND_TABLES[id].filter(([min, max]) => raw >= min && raw <= max);
      expect(rows, `${id} raw ${raw}`).toHaveLength(1);
    }
  });
  it.each(TABLES)('%s: band не убывает с ростом raw, шаг 0.5, от 0 до 9', id => {
    let prev = -1;
    for (let raw = 0; raw <= 40; raw++) {
      const band = rawToBand(raw, id)!;
      expect(isValidBand(band)).toBe(true);
      expect(band).toBeGreaterThanOrEqual(prev);
      prev = band;
    }
    expect(rawToBand(0, id)).toBe(0);
    expect(rawToBand(40, id)).toBe(9);
  });
  it.each(TABLES)('%s: каждая граница строки даёт band этой строки, соседний raw — соседний band', id => {
    for (const [min, max, band] of BAND_TABLES[id]) {
      expect(rawToBand(min, id)).toBe(band);
      expect(rawToBand(max, id)).toBe(band);
      if (min > 0) expect(rawToBand(min - 1, id)).toBeLessThan(band);
      if (max < 40) expect(rawToBand(max + 1, id)).toBeGreaterThan(band);
    }
  });
  it('совпадает с опорными точками ielts.org', () => {
    expect([16, 23, 30, 35].map(listeningBand)).toEqual([5, 6, 7, 8]);
    expect([15, 23, 30, 35].map(r => readingBand(r, 'academic'))).toEqual([5, 6, 7, 8]);
    expect([15, 23, 30, 35].map(r => readingBand(r, 'general'))).toEqual([4, 5, 6, 7]);
  });
  it('General Training требует больше верных ответов, чем Academic', () => {
    for (let raw = 1; raw < 40; raw++) expect(readingBand(raw, 'general')!).toBeLessThanOrEqual(readingBand(raw, 'academic')!);
    expect(rawForBand(7, 'generalReading')).toBe(34);
    expect(rawForBand(7, 'academicReading')).toBe(30);
    expect(rawForBand(9.5, 'listening')).toBeNull();
  });
  it('тренировочные попытки используют те же таблицы', () => {
    for (let raw = 0; raw <= 40; raw++) {
      expect(approximateBand(raw, 40, 'Listening', 'academic')).toBe(listeningBand(raw));
      expect(approximateBand(raw, 40, 'Reading', 'general')).toBe(readingBand(raw, 'general'));
      expect(approximateBand(raw, 40, 'Reading', 'academic')).toBe(readingBand(raw, 'academic'));
    }
  });
});

describe('неверный ввод', () => {
  it.each([-1, 41, 20.5, NaN, Infinity, '20', null, undefined, {}])('raw %s → null', raw => {
    expect(isValidRaw(raw)).toBe(false);
    expect(rawToBand(raw, 'listening')).toBeNull();
  });
  it.each([-0.5, 9.5, 6.25, 6.3, NaN, '7', null])('band %s невалиден', band => expect(isValidBand(band)).toBe(false));
  it('overall требует четыре валидных балла', () => {
    expect(overallBand([6, 6, 6])).toBeNull();
    expect(overallBand([6, 6, 6, null])).toBeNull();
    expect(overallBand([6, 6, 6, 6.3])).toBeNull();
    expect(overallBand([6, 6, 6, 10])).toBeNull();
    expect(overallBand([6, 6, 6, 6, 6])).toBeNull();
  });
  it('roundOverall отклоняет числа вне 0–9', () => {
    expect(roundOverall(-0.1)).toBeNull();
    expect(roundOverall(9.1)).toBeNull();
    expect(roundOverall(NaN)).toBeNull();
  });
  it('parseNumber: пусто → null, мусор → NaN, запятая как точка', () => {
    expect(parseNumber('  ')).toBeNull();
    expect(parseNumber('6,5')).toBe(6.5);
    expect(Number.isNaN(parseNumber('abc'))).toBe(true);
  });
});

describe('официальное округление overall', () => {
  it.each([
    [6.125, 6], [6.25, 6.5], [6.375, 6.5], [6.5, 6.5], [6.625, 6.5], [6.75, 7], [6.875, 7],
    [6, 6], [0, 0], [0.125, 0], [8.75, 9], [9, 9], [8.875, 9], [4.24, 4], [4.74, 4.5],
  ])('%s → %s', (mean, expected) => expect(roundOverall(mean)).toBe(expected));
  it('из примеров IELTS: 6.5/6.5/5/7 → 6.5; 4/3.5/4/4 → 4; 6.5/6.5/5.5/6 → 6', () => {
    expect(overallBand([6.5, 6.5, 5, 7])).toBe(6.5); // 6.25
    expect(overallBand([4, 3.5, 4, 4])).toBe(4); // 3.875
    expect(overallBand([6.5, 6.5, 5.5, 6])).toBe(6); // 6.125
  });
});

describe('калькулятор', () => {
  it('считает все четыре навыка и overall', () => {
    const r = calculate({variant: 'academic', listening: 30, reading: 27, writing: 6, speaking: 6.5});
    expect(r.bands).toEqual({listening: 7, reading: 6.5, writing: 6, speaking: 6.5});
    expect(r.overall).toBe(6.5); // 26/4 = 6.5
  });
  it('переключатель GT меняет только Reading', () => {
    const a = calculate({variant: 'academic', listening: 30, reading: 30, writing: 6, speaking: 6});
    const g = calculate({variant: 'general', listening: 30, reading: 30, writing: 6, speaking: 6});
    expect(a.bands.reading).toBe(7);
    expect(g.bands.reading).toBe(6);
    expect(a.bands.listening).toBe(g.bands.listening);
  });
  it('без одного навыка overall не выдумывается', () => {
    const r = calculate({variant: 'academic', listening: 30, reading: null, writing: 6, speaking: 6});
    expect(r.bands.reading).toBeNull();
    expect(r.overall).toBeNull();
  });
  it('разрыв до цели', () => {
    expect(bandGap(6, 7)).toBe(1);
    expect(bandGap(7.5, 7)).toBe(0);
    expect(bandGap(null, 7)).toBeNull();
    expect(bandGap(6, 7.3)).toBeNull();
  });
});
