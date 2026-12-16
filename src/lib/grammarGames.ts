import type {Exercise, IrregularVerb, Tense, TenseExample, Topic} from '../types';
import {shuffleFor,mulberry32,hashString} from './shuffle';
import {normalize} from './game';

/** «She» «works» «.» → "She works." (no space before pure punctuation). */
export function sentenceText(parts: TenseExample['parts']) {
  return parts.reduce((out, [text]) => (out && !/^[.,!?;:]/.test(text) ? out + ' ' + text : out + text), '');
}
export const tenseGrid = (list: Tense[]) => {
  const aspects: Tense['aspect'][] = ['simple', 'continuous', 'perfect', 'perfect-continuous'];
  const times: Tense['time'][] = ['past', 'present', 'future'];
  return aspects.map(aspect => times.map(time => list.find(t => t.time === time && t.aspect === aspect)!));
};

/** A real example sentence is usable for «build the sentence» when it is short and has no alternatives/brackets. */
export function orderable(en: string) {
  const words = en.trim().split(/\s+/);
  return words.length >= 4 && words.length <= 10 && !/[/()«»"]|\.\.\.|…|—/.test(en);
}
/** Split a real sentence into tiles; the final full stop/question mark is dropped so it does not give the end away. */
export function tilesFor(en: string) {
  return en.trim().replace(/[.!?]+$/, '').split(/\s+/);
}
/**
 * «Собери предложение» rounds: the topic's own order exercises first, then real examples of the rule
 * (never invented word salads). Deterministic per topic.
 */
export function orderRounds(topic: Topic, max = 5, salt?: number): Exercise[] {
  const own = topic.exercises.filter(e => e.type === 'order');
  const used = new Set(own.map(e => normalize(e.answer[0])));
  const fromExamples = shuffleFor(topic.examples.filter(e => orderable(e.en) && !used.has(normalize(e.en))), topic.id + '-mini', salt)
    .map(({v: e}): Exercise => ({
      id: `${topic.id}-mini-order-${hashString(e.en).toString(36)}`, topic: topic.id, type: 'order', prompt: 'Собери предложение', answer: [e.en],
      options: tilesFor(e.en), translation: e.ru, explanation: `${e.en} — ${e.ru}`,
      why: `Порядок по формуле темы: ${topic.formulaParts?.positive ?? topic.formula}`,
    }));
  return [...own, ...fromExamples].slice(0, max);
}
/** «Исправь ошибку» rounds: the topic's error exercises (real sentences with one mistake and an explanation). */
export function errorRounds(topic: Topic, max = 5): Exercise[] {
  return topic.exercises.filter(e => e.type === 'error').slice(0, max);
}

/** «burnt/burned» → ['burnt', 'burned']. */
export const forms = (form: string) => form.split('/').map(f => f.trim()).filter(Boolean);
export function verbFormCorrect(given: string, form: string) {
  const g = given.trim().toLowerCase();
  return !!g && forms(form).some(f => f.toLowerCase() === g);
}
/** Typical learner over-regularisation: go → goed, buy → buyed, stop → stoped (kept naive on purpose). */
export function regularised(v1: string) {
  return v1.endsWith('e') ? v1 + 'd' : /[^aeiou]y$/.test(v1) ? v1.slice(0, -1) + 'ied' : v1 + 'ed';
}
export interface SpeedQuestion {verb: IrregularVerb; ask: 'v2' | 'v3'; options: string[]; answer: string[]}
/**
 * One multiple-choice speed-round question. `seed` makes it deterministic (tests); options always contain
 * exactly one correct choice and 4 distinct strings when the verb list is large enough.
 */
export function speedQuestion(verbs: IrregularVerb[], seed: number, rand: () => number = mulberry32(seed)): SpeedQuestion {
  const verb = verbs[Math.floor(rand() * verbs.length)];
  const ask: 'v2' | 'v3' = rand() < 0.5 ? 'v2' : 'v3';
  const answer = forms(verb[ask]);
  const correct = answer[0];
  const other = ask === 'v2' ? 'v3' : 'v2';
  const wrong = new Set<string>();
  const add = (x: string) => {if (x && !answer.some(a => a.toLowerCase() === x.toLowerCase()) && wrong.size < 3) wrong.add(x);};
  forms(verb[other]).forEach(add);
  add(regularised(verb.v1));
  add(verb.v1);
  for (let guard = 0; wrong.size < 3 && guard < 50; guard++) {
    const v = verbs[Math.floor(rand() * verbs.length)];
    if (v.id !== verb.id) add(forms(v[ask])[0]);
  }
  const options = [correct, ...wrong];
  // Fisher–Yates with the same generator so the correct answer is not always first.
  for (let i = options.length - 1; i > 0; i--) {const j = Math.floor(rand() * (i + 1)); [options[i], options[j]] = [options[j], options[i]];}
  return {verb, ask, options, answer};
}
/** Cards to study: «again» first, then unseen, then known (only when filter = all). */
export function verbDeck(verbs: IrregularVerb[], state: Record<string, 'known' | 'again'>, filter: 'learn' | 'known' | 'all') {
  const rank = (v: IrregularVerb) => (state[v.id] === 'again' ? 0 : state[v.id] === 'known' ? 2 : 1);
  const list = filter === 'known' ? verbs.filter(v => state[v.id] === 'known') : filter === 'learn' ? verbs.filter(v => state[v.id] !== 'known') : verbs;
  return [...list].sort((a, b) => rank(a) - rank(b));
}
/** XP for a finished speed round: 1 per correct answer, at most 30. */
export const speedXp = (correct: number) => Math.max(0, Math.min(30, Math.floor(correct)));
