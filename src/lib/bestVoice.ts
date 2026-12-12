// Выбирает самый живой голос, который есть на устройстве (нейронные/премиум голоса Apple, Microsoft, Google).
const GOOD = [/natural/i, /neural/i, /premium/i, /enhanced/i, /online/i, /siri/i];
const NAMES = [/ava/i, /aria/i, /jenny/i, /guy/i, /emma/i, /brian/i, /andrew/i, /samantha/i, /zoe/i, /evan/i, /nathan/i, /serena/i, /daniel/i, /google (us|uk) english/i];
const BAD = [/compact/i, /eloquence/i, /fred/i, /albert/i, /bad news/i, /bells/i, /boing/i, /bubbles/i, /cellos/i, /whisper/i, /zarvox/i, /trinoids/i, /jester/i, /organ/i, /superstar/i, /wobble/i, /grandma/i, /grandpa/i, /junior/i, /ralph/i, /kathy/i, /espeak/i];

export function bestVoice(lang: string): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === 'undefined') return undefined;
  const base = lang.slice(0, 2).toLowerCase();
  const voices = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(base));
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    if (v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) s += 5;
    for (const r of GOOD) if (r.test(v.name)) s += 20;
    for (const r of NAMES) if (r.test(v.name)) s += 8;
    for (const r of BAD) if (r.test(v.name)) s -= 50;
    if (!v.localService) s += 6; // онлайн-голоса Google/Microsoft обычно живее
    return s;
  };
  return voices.sort((a, b) => score(b) - score(a))[0];
}

if (typeof speechSynthesis !== 'undefined') { speechSynthesis.getVoices(); speechSynthesis.addEventListener?.('voiceschanged', () => speechSynthesis.getVoices()); }
