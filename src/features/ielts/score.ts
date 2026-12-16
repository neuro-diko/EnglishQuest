import {BAND_TABLES, RAW_MAX, type BandTableId} from './bandTables';
import type {Variant} from './types';

/** Pure IELTS score helpers. Every function returns null for invalid input instead of guessing. */
export type CalcSkill = 'listening' | 'reading' | 'writing' | 'speaking';
export const CALC_SKILLS: CalcSkill[] = ['listening', 'reading', 'writing', 'speaking'];
export const SKILL_NAMES: Record<CalcSkill, string> = {listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking'};
/** 0, 0.5 … 9 — the values a Writing / Speaking band can take. */
export const BAND_STEPS = Array.from({length: 19}, (_, i) => i / 2);

/** Integer 0–40. Strings, NaN, fractions and out-of-range numbers are invalid. */
export function isValidRaw(raw: unknown): raw is number {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= RAW_MAX;
}
/** 0–9 in steps of 0.5. */
export function isValidBand(band: unknown): band is number {
  return typeof band === 'number' && Number.isFinite(band) && band >= 0 && band <= 9 && Number.isInteger(band * 2);
}
export function readingTable(variant: Variant): BandTableId {
  return variant === 'general' ? 'generalReading' : 'academicReading';
}
/** Raw score → band using the editable table; null for invalid raw or a table that does not cover it. */
export function rawToBand(raw: unknown, table: BandTableId): number | null {
  if (!isValidRaw(raw)) return null;
  const row = BAND_TABLES[table].find(([min, max]) => raw >= min && raw <= max);
  return row ? row[2] : null;
}
export const listeningBand = (raw: unknown) => rawToBand(raw, 'listening');
export const readingBand = (raw: unknown, variant: Variant) => rawToBand(raw, readingTable(variant));

/**
 * Official overall rounding: fractional part < .25 → down to .0; .25 to < .75 → .5; ≥ .75 → next whole band.
 * 6.125 → 6, 6.25 → 6.5, 6.625 → 6.5, 6.75 → 7.
 */
export function roundOverall(mean: number): number | null {
  if (typeof mean !== 'number' || !Number.isFinite(mean) || mean < 0 || mean > 9) return null;
  const whole = Math.floor(mean);
  // Means of half bands are exact multiples of 1/8; the epsilon only guards against float noise from other callers.
  const fraction = Math.round((mean - whole) * 1e9) / 1e9;
  return fraction < 0.25 ? whole : fraction < 0.75 ? whole + 0.5 : whole + 1;
}
/** Overall band from exactly four valid section bands; null if any is missing or invalid. */
export function overallBand(bands: readonly unknown[]): number | null {
  if (bands.length !== 4 || !bands.every(isValidBand)) return null;
  return roundOverall((bands as number[]).reduce((sum, b) => sum + b, 0) / 4);
}

export interface CalcInput {variant: Variant; listening: number | null; reading: number | null; writing: number | null; speaking: number | null}
export interface CalcResult {bands: Record<CalcSkill, number | null>; overall: number | null}
/** Listening/Reading are raw 0–40, Writing/Speaking are bands. */
export function calculate(input: CalcInput): CalcResult {
  const bands = {
    listening: listeningBand(input.listening),
    reading: readingBand(input.reading, input.variant),
    writing: isValidBand(input.writing) ? input.writing : null,
    speaking: isValidBand(input.speaking) ? input.speaking : null,
  };
  return {bands, overall: overallBand(CALC_SKILLS.map(s => bands[s]))};
}
/** How many bands are still missing to the target (0 if reached); null when either side is unknown. */
export function bandGap(current: number | null, target: number | null): number | null {
  if (!isValidBand(current) || !isValidBand(target)) return null;
  return Math.max(0, target - current);
}
/** Lowest raw score that reaches the band in the given table (for «нужно ещё N ответов»). */
export function rawForBand(band: number, table: BandTableId): number | null {
  const rows = BAND_TABLES[table].filter(([, , b]) => b >= band);
  return rows.length ? Math.min(...rows.map(([min]) => min)) : null;
}
/** Parse a text field: '' → null, otherwise a number (possibly invalid, validated by the helpers above). */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
