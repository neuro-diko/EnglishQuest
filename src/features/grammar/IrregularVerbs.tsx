import {useEffect, useMemo, useRef, useState} from 'react';
import {motion, AnimatePresence, useReducedMotion} from 'framer-motion';
import {Check, RotateCcw, Timer, Volume2, Zap, Layers} from 'lucide-react';
import {irregularVerbs} from '../../content';
import {useProgress} from '../../store';
import {speedQuestion, speedXp, verbDeck, verbFormCorrect, type SpeedQuestion} from '../../lib/grammarGames';
import {speak} from '../../lib/speech';
import './grammar.css';

const ROUND_SECONDS = 60;
const STEP_LABEL = ['V1 · инфинитив', 'V2 · Past Simple', 'V3 · Past Participle'];

function FlipCards() {
  const verbs = useProgress(s => s.verbs), markVerb = useProgress(s => s.markVerb);
  const [filter, setFilter] = useState<'learn' | 'known' | 'all'>('learn');
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  // Freeze the deck order while the filter is unchanged so marking a card does not reshuffle under the cursor.
  const deck = useMemo(() => verbDeck(irregularVerbs, useProgress.getState().verbs, filter), [filter]);
  const known = Object.values(verbs).filter(v => v === 'known').length;
  const verb = deck[index % Math.max(1, deck.length)];
  function next(isKnown: boolean) {markVerb(verb.id, isKnown); setStep(0); setIndex(i => i + 1);}
  return (
    <div className="verbs-cards">
      <div className="section-heading">
        <div><h3>Карточки V1 → V2 → V3</h3><p>Нажми на карточку, чтобы открыть следующую форму. Знаю: <b>{known}</b> из {irregularVerbs.length}</p></div>
      </div>
      <div className="filter-tabs" role="tablist" aria-label="Какие глаголы показывать">
        {([['learn', 'Учу'], ['known', 'Знаю'], ['all', 'Все']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'active' : ''} onClick={() => {setFilter(k); setIndex(0); setStep(0);}}>{l}</button>
        ))}
      </div>
      {!verb ? <p className="muted">{filter === 'known' ? 'Пока нет глаголов с отметкой «Знаю».' : 'Все глаголы отмечены как знакомые. Загляни в «Все», чтобы повторить.'}</p> : (
        <>
          <button type="button" className="flip-card" aria-live="polite" aria-label={`Карточка ${verb.v1}. ${step < 2 ? 'Нажми, чтобы открыть следующую форму' : 'Все формы открыты'}`} onClick={() => setStep(s => Math.min(2, s + 1))}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={verb.id + step} className="flip-face" initial={reduce ? false : {rotateY: -90, opacity: 0}} animate={{rotateY: 0, opacity: 1}} exit={reduce ? undefined : {rotateY: 90, opacity: 0}} transition={{duration: 0.2}}>
                <small>{STEP_LABEL[step]}</small>
                <div className="flip-forms" lang="en">
                  <b>{verb.v1}</b>
                  {step >= 1 && <><span aria-hidden="true">→</span><b>{verb.v2}</b></>}
                  {step >= 2 && <><span aria-hidden="true">→</span><b>{verb.v3}</b></>}
                </div>
                <span className="flip-ru">{verb.ru}</span>
                {step < 2 && <span className="flip-hint">Нажми — {step === 0 ? 'V2' : 'V3'}</span>}
              </motion.div>
            </AnimatePresence>
          </button>
          <div className="flip-actions">
            <button type="button" className="icon-btn" aria-label={`Озвучить ${verb.v1}, ${verb.v2}, ${verb.v3}`} onClick={() => speak(`${verb.v1}, ${verb.v2.replace('/', ' or ')}, ${verb.v3.replace('/', ' or ')}`)}><Volume2 size={18} /></button>
            <button type="button" className="btn secondary small" onClick={() => next(false)}><RotateCcw size={15} />Ещё раз</button>
            <button type="button" className="btn small" onClick={() => next(true)} disabled={step < 2}><Check size={15} />Знаю</button>
          </div>
          <p className="muted small-note">Карточка {Math.min(index % deck.length + 1, deck.length)} из {deck.length}. «Знаю» открывается после всех трёх форм.</p>
        </>
      )}
    </div>
  );
}

function SpeedRound() {
  const award = useProgress(s => s.award), quest = useProgress(s => s.quest), feat = useProgress(s => s.feat);
  const best = useProgress(s => s.feats.speedBest ?? 0);
  const [state, setState] = useState<'idle' | 'run' | 'done'>('idle');
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [q, setQ] = useState<SpeedQuestion | null>(null);
  const [score, setScore] = useState({correct: 0, total: 0});
  const [flash, setFlash] = useState<{ok: boolean; text: string} | null>(null);
  const seed = useRef(Date.now() % 100000);
  const finished = useRef(false);
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const nextQ = () => setQ(speedQuestion(irregularVerbs, ++seed.current));
  function start() {finished.current = false; setScore({correct: 0, total: 0}); setFlash(null); setDeadline(Date.now() + ROUND_SECONDS * 1000); setNow(Date.now()); nextQ(); setState('run');}
  useEffect(() => {
    if (state !== 'run') return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state]);
  useEffect(() => {
    if (state === 'run' && left === 0 && !finished.current) {
      finished.current = true;
      setState('done');
      feat('speedRounds');
      if (score.correct > best) feat('speedBest', score.correct - best);
      const xp = speedXp(score.correct);
      if (xp) {award(xp); quest('verbs', score.correct);}
    }
  }, [left, state]);
  function pick(option: string) {
    if (!q || state !== 'run') return;
    const ok = verbFormCorrect(option, q.verb[q.ask]);
    setScore(s => ({correct: s.correct + Number(ok), total: s.total + 1}));
    setFlash({ok, text: ok ? 'Верно' : `${q.verb.v1} → ${q.ask.toUpperCase()}: ${q.verb[q.ask]}`});
    nextQ();
  }
  useEffect(() => {
    if (state !== 'run') return;
    const onKey = (e: KeyboardEvent) => {const n = Number(e.key); if (n >= 1 && n <= 4 && q) {e.preventDefault(); pick(q.options[n - 1]);}};
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="speed-round">
      <div className="section-heading">
        <div><h3>Скоростной раунд</h3><p>{ROUND_SECONDS} секунд: выбери нужную форму. Клавиши 1–4 тоже работают. Рекорд: <b>{best}</b></p></div>
        <span className={`speed-timer ${state === 'run' && left <= 10 ? 'low' : ''}`} role="timer" aria-live="off"><Timer size={16} />{state === 'run' ? left : ROUND_SECONDS} c</span>
      </div>
      {state === 'idle' && <button type="button" className="btn" onClick={start}><Zap size={16} />Начать раунд</button>}
      {state === 'run' && q && (
        <div className="speed-q">
          <p className="speed-prompt"><span lang="en">{q.verb.v1}</span> <small>({q.verb.ru})</small> → <b>{q.ask === 'v2' ? 'V2 · Past Simple' : 'V3 · Past Participle'}</b></p>
          <div className="speed-options">
            {q.options.map((o, i) => <button type="button" key={o} className="speed-option" lang="en" onClick={() => pick(o)}><span className="option-num">{i + 1}</span>{o}</button>)}
          </div>
          <p className={`speed-flash ${flash ? (flash.ok ? 'ok' : 'bad') : ''}`} role="status" aria-live="polite">{flash?.text ?? ' '}</p>
          <p className="muted small-note">Верно: {score.correct} из {score.total}</p>
        </div>
      )}
      {state === 'done' && (
        <div className="speed-done" role="status">
          <b>{score.correct}</b>
          <span>верных из {score.total} · +{speedXp(score.correct)} XP{score.correct > 0 && score.correct >= best ? ' · новый рекорд!' : ''}</span>
          <button type="button" className="btn" onClick={start}><RotateCcw size={15} />Ещё раунд</button>
        </div>
      )}
    </div>
  );
}

export default function IrregularVerbs() {
  const [mode, setMode] = useState<'cards' | 'speed'>('cards');
  return (
    <section className="panel irregular-verbs" aria-labelledby="iv-h">
      <div className="section-heading">
        <div><h2 id="iv-h">Неправильные глаголы</h2><p>{irregularVerbs.length} самых частых глаголов: три формы и перевод.</p></div>
      </div>
      <div className="filter-tabs" role="tablist" aria-label="Режим">
        <button role="tab" aria-selected={mode === 'cards'} className={mode === 'cards' ? 'active' : ''} onClick={() => setMode('cards')}><Layers size={13} /> Карточки</button>
        <button role="tab" aria-selected={mode === 'speed'} className={mode === 'speed' ? 'active' : ''} onClick={() => setMode('speed')}><Zap size={13} /> На скорость</button>
      </div>
      {mode === 'cards' ? <FlipCards /> : <SpeedRound />}
    </section>
  );
}
