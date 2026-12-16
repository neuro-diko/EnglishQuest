import rawBooks from '../../content/ielts/cambridge-books.json';
import type {BookEntry, BookSkill, CambridgeBook, Variant} from './types';
import {isValidBand, isValidRaw, listeningBand, readingBand} from './score';

export const cambridgeBooks = (rawBooks as CambridgeBook[]).slice().sort((a, b) => b.number - a.number);
export const BOOK_SKILLS: BookSkill[] = ['L', 'R', 'W', 'S'];
export const BOOK_SKILL_NAMES: Record<BookSkill, string> = {L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking'};
export const TESTS = [1, 2, 3, 4] as const;
/** «Популярные» = the five newest numbers in the list. */
export const popularIds = new Set(cambridgeBooks.slice(0, 5).map(b => b.id));
/** Books 1–10 are one combined volume: tracked as Academic. */
export const editionsOf = (b: CambridgeBook): Variant[] => (b.editions === 'separate' ? ['academic', 'general'] : ['academic']);

export const bookKey = (bookId: string, edition: Variant, test: number, skill: BookSkill) => `${bookId}:${edition}:${test}:${skill}`;
const KEY = /^c(\d{1,2}):(academic|general):([1-4]):([LRWS])$/;
export function parseBookKey(key: string) {
  const m = KEY.exec(key);
  if (!m) return null;
  return {bookId: 'c' + m[1], edition: m[2] as Variant, test: Number(m[3]), skill: m[4] as BookSkill};
}
export const validScore = (skill: BookSkill, score: unknown) => score === null || (skill === 'L' || skill === 'R' ? isValidRaw(score) : isValidBand(score));
/** Band for one logged section: L/R converted with the calculator tables (Reading by edition), W/S as entered. */
export function entryBand(key: string, entry: Pick<BookEntry, 'score'>): number | null {
  const k = parseBookKey(key);
  if (!k || entry.score === null) return null;
  if (k.skill === 'L') return listeningBand(entry.score);
  if (k.skill === 'R') return readingBand(entry.score, k.edition);
  return isValidBand(entry.score) ? entry.score : null;
}
/** A section counts as logged when it is ticked or has a score. */
export const logged = (e: BookEntry | undefined) => !!e && (e.done || e.score !== null);

export interface BookStats {booksStarted: number; testsDone: number; sectionsDone: number; average: Record<BookSkill, number | null>; counts: Record<BookSkill, number>}
export function bookStats(log: Record<string, BookEntry>): BookStats {
  const books = new Set<string>(), tests = new Map<string, Set<BookSkill>>();
  const sums = {L: 0, R: 0, W: 0, S: 0}, counts = {L: 0, R: 0, W: 0, S: 0};
  let sectionsDone = 0;
  for (const [key, e] of Object.entries(log)) {
    const k = parseBookKey(key);
    if (!k || !logged(e)) continue;
    books.add(`${k.bookId}:${k.edition}`);
    sectionsDone++;
    const t = `${k.bookId}:${k.edition}:${k.test}`;
    if (!tests.has(t)) tests.set(t, new Set());
    tests.get(t)!.add(k.skill);
    const band = entryBand(key, e);
    if (band !== null) {sums[k.skill] += band; counts[k.skill]++;}
  }
  const average = Object.fromEntries(BOOK_SKILLS.map(s => [s, counts[s] ? Math.round((sums[s] / counts[s]) * 10) / 10 : null])) as Record<BookSkill, number | null>;
  return {booksStarted: books.size, testsDone: [...tests.values()].filter(s => s.size === 4).length, sectionsDone, average, counts};
}
/** Logged sections of one book edition (0–16). */
export function bookProgress(log: Record<string, BookEntry>, bookId: string, edition: Variant) {
  return TESTS.reduce((n, t) => n + BOOK_SKILLS.filter(s => logged(log[bookKey(bookId, edition, t, s)])).length, 0);
}
export function validBookLog(v: unknown) {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 21 * 2 * 16 && Object.entries(v as Record<string, unknown>).every(([key, e]) => {
    const k = parseBookKey(key);
    if (!k || !e || typeof e !== 'object') return false;
    const x = e as Record<string, unknown>;
    return typeof x.done === 'boolean' && typeof x.rewarded === 'boolean' && typeof x.at === 'number' && Number.isFinite(x.at) && validScore(k.skill, x.score);
  });
}
