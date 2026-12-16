import {useState} from 'react';
import {Link} from 'react-router-dom';
import {motion, useReducedMotion} from 'framer-motion';
import {ArrowRight, GraduationCap, Volume2} from 'lucide-react';
import {tenses, topics} from '../../content';
import {useProgress} from '../../store';
import {sentenceText, tenseGrid} from '../../lib/grammarGames';
import {prepareTeacher, ruleQuestion} from '../../lib/tutorEntry';
import {speak} from '../../lib/speech';
import type {Tense} from '../../types';
import './grammar.css';

const TIMES = {past: 'Прошлое', present: 'Настоящее', future: 'Будущее'} as const;
const ASPECTS = {simple: 'Simple', continuous: 'Continuous', perfect: 'Perfect', 'perfect-continuous': 'Perfect Continuous'} as const;
export const ROLES = [['s', 'Подлежащее'], ['a', 'Вспомогательный глагол'], ['v', 'Смысловой глагол'], ['o', 'Дополнение']] as const;

export function RoleLegend() {
  return <ul className="role-legend" aria-label="Цвета частей предложения">{ROLES.map(([r, label]) => <li key={r}><i className={`role-${r}`} />{label}</li>)}</ul>;
}
export function ColouredSentence({parts}: {parts: Tense['examples'][number]['parts']}) {
  return (
    <span className="coloured" lang="en">
      {parts.map(([text, role], i) => {
        const space = i > 0 && !/^[.,!?;:]/.test(text) ? ' ' : '';
        const label = ROLES.find(([r]) => r === role)?.[1];
        return <span key={i}>{space}<span className={role === 'x' ? undefined : `role-${role}`} title={label}>{text}</span></span>;
      })}
    </span>
  );
}

function TenseDetail({t}: {t: Tense}) {
  const topic = t.topic ? topics.find(x => x.id === t.topic) : undefined;
  return (
    <article className="tense-detail panel" aria-live="polite">
      <div className="section-heading">
        <div><span className="tag">{TIMES[t.time]} · {ASPECTS[t.aspect]}</span><h2>{t.name}</h2><p>{t.ru}</p></div>
      </div>
      <table className="formula-table">
        <caption>Формула</caption>
        <tbody>
          <tr><th scope="row" aria-label="Утверждение">+</th><td lang="en">{t.formula.positive}</td></tr>
          <tr><th scope="row" aria-label="Отрицание">−</th><td lang="en">{t.formula.negative}</td></tr>
          <tr><th scope="row" aria-label="Вопрос">?</th><td lang="en">{t.formula.question}</td></tr>
        </tbody>
      </table>
      <h3>Когда используем</h3>
      <ul className="tense-uses">{t.uses.map(u => <li key={u}>{u}</li>)}</ul>
      <h3>Слова-сигналы</h3>
      <ul className="signal-chips" lang="en">{t.signals.map(s => <li key={s}>{s}</li>)}</ul>
      <h3>Примеры</h3>
      <RoleLegend />
      <ul className="tense-examples">
        {t.examples.map(e => {
          const text = sentenceText(e.parts);
          return (
            <li key={text}>
              <div><ColouredSentence parts={e.parts} /><span>{e.ru}</span></div>
              <button type="button" className="icon-btn" aria-label={`Озвучить ${text}`} onClick={() => speak(text)}><Volume2 size={18} /></button>
            </li>
          );
        })}
      </ul>
      <div className="actions">
        {topic ? <Link className="btn secondary small" to={`/theory?topic=${topic.id}`}>Тема курса: {topic.title}<ArrowRight size={15} /></Link> : <span className="muted small-note">Отдельной темы в курсе пока нет</span>}
        <Link className="btn secondary small" to="/teacher?mode=teacher&from=tense" onClick={() => prepareTeacher({mode: 'rule', title: t.name, context: `${t.name}: ${t.formula.positive}; ${t.formula.negative}; ${t.formula.question}. ${t.uses.join(' ')}`, ask: ruleQuestion(t.name)})}>
          <GraduationCap size={15} />Спросить ИИ-учителя
        </Link>
      </div>
    </article>
  );
}

export default function TenseTimeline() {
  const [selected, setSelected] = useState<string>('present-simple');
  const seen = useProgress(s => s.tensesSeen), seeTense = useProgress(s => s.seeTense);
  const reduce = useReducedMotion();
  const grid = tenseGrid(tenses);
  const current = tenses.find(t => t.id === selected)!;
  return (
    <section className="tense-timeline" aria-labelledby="tt-h">
      <div className="panel">
        <div className="section-heading">
          <div><h2 id="tt-h">Лента времён</h2><p>12 времён: прошлое, настоящее, будущее × четыре вида. Нажми на время, чтобы увидеть формулу и примеры.</p></div>
          <span className="count-pill">{seen.length} / 12</span>
        </div>
        <div className="tt-axis" aria-hidden="true"><span>Прошлое</span><span className="tt-now">Сейчас</span><span>Будущее</span></div>
        <div className="tt-grid" role="grid" aria-label="Времена английского">
          {grid.map((row, r) => (
            <div className="tt-row" role="row" key={r}>
              <span className="tt-aspect" role="rowheader">{ASPECTS[row[0].aspect]}</span>
              {row.map(t => (
                <motion.button
                  role="gridcell" type="button" key={t.id} aria-pressed={selected === t.id}
                  className={`tt-cell tt-${t.time} ${selected === t.id ? 'active' : ''} ${seen.includes(t.id) ? 'seen' : ''}`}
                  whileTap={reduce ? undefined : {scale: 0.95}}
                  onClick={() => {setSelected(t.id); seeTense(t.id);}}
                >
                  <b>{t.name}</b><small>{t.ru}</small>
                </motion.button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <TenseDetail t={current} />
    </section>
  );
}
