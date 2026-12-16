import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Puzzle, RotateCcw, Wrench, Check} from 'lucide-react';
import Exercise from '../../components/Exercise';
import {useProgress} from '../../store';
import {errorRounds, orderRounds} from '../../lib/grammarGames';
import type {Topic} from '../../types';
import './grammar.css';

const XP_PER_ROUND = 5;
type Game = 'order' | 'error';

/**
 * Short games after a rule, built on the shared Exercise engine: «order» (tap a tile or drag it into the line;
 * tiles are buttons, so Tab + Enter works too) and «error» (rewrite the sentence correctly). Answers are not
 * written into the mistakes log (record=false); correct rounds give a small XP reward and count for the quest.
 */
export default function MiniGames({topic}: {topic: Topic}) {
  const [game, setGame] = useState<Game>('order');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const award = useProgress(s => s.award), quest = useProgress(s => s.quest), feat = useProgress(s => s.feat);
  const items = useMemo(() => (game === 'order' ? orderRounds(topic) : errorRounds(topic)), [game, topic, attempt]);
  const ref = useRef<HTMLElement>(null);
  const location = useLocation();
  useEffect(() => {
    if (location.hash !== '#games') return;
    const id = setTimeout(() => ref.current?.scrollIntoView({block: 'start'}), 120);
    return () => clearTimeout(id);
  }, [location.hash, topic.id]);
  const done = round >= items.length;
  function choose(g: Game) {setGame(g); setRound(0); setScore(0);}
  function onAnswer(ok: boolean) {
    if (!ok) return;
    setScore(s => s + 1);
    award(XP_PER_ROUND);
    feat('miniGames');
    quest('minigame');
  }
  if (!items.length) return null;
  return (
    <section className="mini-games panel" id="games" ref={ref} aria-labelledby="mg-h">
      <div className="section-heading">
        <div><h2 id="mg-h">Мини-игры по правилу</h2><p>Реальные предложения из темы. +{XP_PER_ROUND} XP за каждый верный раунд.</p></div>
        <Puzzle size={26} />
      </div>
      <div className="filter-tabs" role="tablist" aria-label="Мини-игра">
        <button role="tab" aria-selected={game === 'order'} className={game === 'order' ? 'active' : ''} onClick={() => choose('order')}><Puzzle size={13} /> Собери предложение</button>
        <button role="tab" aria-selected={game === 'error'} className={game === 'error' ? 'active' : ''} onClick={() => choose('error')}><Wrench size={13} /> Исправь ошибку</button>
      </div>
      {game === 'order' && !done && <p className="muted small-note">Нажимай на слова по порядку или перетаскивай их в строку. Слово в строке можно убрать нажатием.</p>}
      {game === 'error' && !done && <p className="muted small-note">В предложении одна ошибка. Напиши его правильно целиком.</p>}
      {done ? (
        <div className="mini-done" role="status">
          <Check size={22} />
          <b>{score} из {items.length}</b>
          <span>{score === items.length ? 'Чисто! Правило работает.' : 'Хороший заход. Разбор каждого раунда был выше — попробуй ещё раз.'}</span>
          <button type="button" className="btn small" onClick={() => {setRound(0); setScore(0); setAttempt(a => a + 1);}}><RotateCcw size={15} />Ещё раз</button>
        </div>
      ) : (
        <Exercise key={`${game}-${attempt}-${round}-${items[round].id}`} item={items[round]} index={round} total={items.length} record={false} label={`Раунд ${round + 1} из ${items.length}`} onAnswer={onAnswer} onNext={() => setRound(r => r + 1)} />
      )}
    </section>
  );
}
