import {useMemo, useState} from 'react';
import {motion, AnimatePresence, useReducedMotion} from 'framer-motion';
import {Calculator as CalcIcon, Check, Info, Trash2, Target} from 'lucide-react';
import {ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid} from 'recharts';
import {useIelts} from './store';
import {DISCLAIMER} from './bandTables';
import {BAND_STEPS, CALC_SKILLS, SKILL_NAMES, bandGap, calculate, isValidRaw, parseNumber, rawForBand, readingTable, type CalcSkill} from './score';
import type {Variant} from './types';
import './calculator.css';

const fmt = (b: number | null) => (b === null ? '—' : b.toFixed(1));

/** Big band number that pops lightly when it changes (no motion with prefers-reduced-motion). */
export function BandValue({value, label, size = 'md'}: {value: number | null; label: string; size?: 'md' | 'lg'}) {
  const reduce = useReducedMotion();
  return (
    <span className={`band-value band-${size}`} aria-label={`${label}: ${value === null ? 'нет данных' : value.toFixed(1)}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.b key={String(value)} initial={reduce ? false : {opacity: 0, y: 8, scale: 0.9}} animate={{opacity: 1, y: 0, scale: 1}} exit={reduce ? undefined : {opacity: 0, y: -8}} transition={{duration: 0.22}}>
          {fmt(value)}
        </motion.b>
      </AnimatePresence>
    </span>
  );
}

function RawField({id, label, value, onChange, hint}: {id: string; label: string; value: string; onChange: (v: string) => void; hint: string}) {
  const n = parseNumber(value);
  const invalid = n !== null && !isValidRaw(n);
  return (
    <label className="calc-field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} inputMode="numeric" type="number" min={0} max={40} step={1} placeholder="0–40" value={value} aria-invalid={invalid} aria-describedby={id + '-hint'} onChange={e => onChange(e.target.value)} />
      <small id={id + '-hint'} className={invalid ? 'calc-error' : ''}>{invalid ? 'Целое число от 0 до 40' : hint}</small>
    </label>
  );
}
function BandField({id, label, value, onChange}: {id: string; label: string; value: string; onChange: (v: string) => void}) {
  return (
    <label className="calc-field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} value={value} onChange={e => onChange(e.target.value)}>
        <option value="">Выбери band</option>
        {BAND_STEPS.map(b => <option key={b} value={b}>{b.toFixed(1)}</option>)}
      </select>
      <small>Band 0–9 с шагом 0.5</small>
    </label>
  );
}

export default function Calculator() {
  const s = useIelts();
  const [variant, setVariant] = useState<Variant>(s.profile?.variant ?? 'academic');
  const [form, setForm] = useState({listening: '', reading: '', writing: '', speaking: ''});
  const [saved, setSaved] = useState(false);
  const target = s.calcTarget ?? s.profile?.target ?? null;
  const input = {variant, listening: parseNumber(form.listening), reading: parseNumber(form.reading), writing: parseNumber(form.writing), speaking: parseNumber(form.speaking)};
  const result = calculate(input);
  const set = (k: keyof typeof form) => (v: string) => {setForm({...form, [k]: v}); setSaved(false);};
  const history = useMemo(() => [...s.calcHistory].reverse().map((e, i) => ({n: i + 1, date: new Date(e.at).toLocaleDateString('ru-RU', {day: 'numeric', month: 'short'}), overall: e.overall, L: e.bands.listening, R: e.bands.reading, W: e.bands.writing, S: e.bands.speaking})), [s.calcHistory]);
  const mean = CALC_SKILLS.every(k => result.bands[k] !== null) ? CALC_SKILLS.reduce((a, k) => a + result.bands[k]!, 0) / 4 : null;
  function save() {
    if (result.overall === null) return;
    s.saveCalc({variant, listeningRaw: input.listening, readingRaw: input.reading, bands: result.bands, overall: result.overall, target});
    setSaved(true);
  }
  function hintFor(skill: CalcSkill) {
    const gap = bandGap(result.bands[skill], target);
    if (gap === null) return null;
    if (gap === 0) return <span className="gap-ok"><Check size={13} />цель есть</span>;
    const table = skill === 'listening' ? 'listening' : skill === 'reading' ? readingTable(variant) : null;
    const raw = table ? rawForBand(target!, table) : null;
    const have = skill === 'listening' ? input.listening : input.reading;
    return <span className="gap-need">−{gap.toFixed(1)}{raw !== null && typeof have === 'number' ? ` · нужно ≈${raw}/40 (+${Math.max(0, raw - have)})` : ''}</span>;
  }
  return (
    <section className="calc" aria-labelledby="calc-h">
      <div className="panel calc-panel">
        <div className="section-heading">
          <div><h2 id="calc-h">Калькулятор IELTS</h2><p>Сырые баллы Listening и Reading переводим в band, затем считаем overall по правилам IELTS.</p></div>
          <CalcIcon size={26} />
        </div>
        <div className="filter-tabs" role="radiogroup" aria-label="Вариант Reading">
          {(['academic', 'general'] as Variant[]).map(v => (
            <button key={v} type="button" role="radio" aria-checked={variant === v} className={variant === v ? 'active' : ''} onClick={() => {setVariant(v); setSaved(false);}}>
              {v === 'academic' ? 'Academic Reading' : 'General Training Reading'}
            </button>
          ))}
        </div>
        <div className="calc-grid">
          <div className="calc-skill">
            <RawField id="calc-l" label="Listening, верных из 40" value={form.listening} onChange={set('listening')} hint="Одна таблица для Academic и GT" />
            <div className="calc-out"><BandValue value={result.bands.listening} label="Listening band" />{hintFor('listening')}</div>
          </div>
          <div className="calc-skill">
            <RawField id="calc-r" label="Reading, верных из 40" value={form.reading} onChange={set('reading')} hint={variant === 'academic' ? 'Таблица Academic' : 'Таблица General Training'} />
            <div className="calc-out"><BandValue value={result.bands.reading} label="Reading band" />{hintFor('reading')}</div>
          </div>
          <div className="calc-skill">
            <BandField id="calc-w" label="Writing" value={form.writing} onChange={set('writing')} />
            <div className="calc-out"><BandValue value={result.bands.writing} label="Writing band" />{hintFor('writing')}</div>
          </div>
          <div className="calc-skill">
            <BandField id="calc-s" label="Speaking" value={form.speaking} onChange={set('speaking')} />
            <div className="calc-out"><BandValue value={result.bands.speaking} label="Speaking band" />{hintFor('speaking')}</div>
          </div>
        </div>
        <div className="calc-overall" role="status" aria-live="polite">
          <div>
            <span>Overall band</span>
            <BandValue value={result.overall} label="Overall band" size="lg" />
            <small>{mean === null ? 'Заполни все четыре навыка' : `Среднее ${mean.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')} → округление IELTS`}</small>
          </div>
          <div className="calc-target">
            <label htmlFor="calc-target"><Target size={15} />Цель</label>
            <select id="calc-target" value={target ?? ''} onChange={e => s.setCalcTarget(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">Без цели</option>
              {BAND_STEPS.filter(b => b >= 3).map(b => <option key={b} value={b}>{b.toFixed(1)}</option>)}
            </select>
            {result.overall !== null && target !== null && <small>{result.overall >= target ? 'Цель достигнута' : `До цели ${(target - result.overall).toFixed(1)}`}</small>}
          </div>
          <div className="actions">
            <button type="button" className="btn" disabled={result.overall === null || saved} onClick={save}>{saved ? 'Сохранено' : 'Сохранить расчёт'}</button>
            {saved && <span className="success-label" role="status"><Check size={15} />В истории</span>}
          </div>
        </div>
        <p className="calc-disclaimer"><Info size={14} />{DISCLAIMER}</p>
        <details className="calc-rules">
          <summary>Как округляется overall</summary>
          <p>Среднее четырёх навыков: дробная часть меньше .25 — вниз до целого; от .25 до .75 — до .5; от .75 — вверх до следующего целого. Пример: 6.125 → 6, 6.25 → 6.5, 6.625 → 6.5, 6.75 → 7.</p>
        </details>
      </div>
      <div className="panel calc-history">
        <div className="section-heading"><div><h2>История расчётов</h2><p>{s.calcHistory.length ? `Сохранено: ${s.calcHistory.length} (хранится до 50)` : 'Сохрани первый расчёт, чтобы видеть прогресс.'}</p></div></div>
        {history.length > 1 && (
          <div className="calc-chart" role="img" aria-label="График overall band по сохранённым расчётам">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={history} margin={{top: 8, right: 12, left: -18, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="date" tick={{fontSize: 10, fill: 'var(--muted)'}} />
                <YAxis domain={[0, 9]} ticks={[0, 3, 5, 6, 7, 8, 9]} tick={{fontSize: 10, fill: 'var(--muted)'}} />
                <Tooltip contentStyle={{background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12}} />
                <Line type="monotone" dataKey="overall" name="Overall" stroke="#275bfb" strokeWidth={3} dot={{r: 3}} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        {!!s.calcHistory.length && (
          <ul className="calc-list">
            {s.calcHistory.slice(0, 8).map(e => (
              <li key={e.id}>
                <b>{fmt(e.overall)}</b>
                <span>{new Date(e.at).toLocaleDateString('ru-RU')} · {e.variant === 'academic' ? 'Academic' : 'GT'}</span>
                <small>{CALC_SKILLS.map(k => `${SKILL_NAMES[k][0]} ${fmt(e.bands[k])}`).join(' · ')}</small>
                <button type="button" className="icon-btn" aria-label="Удалить расчёт" onClick={() => s.removeCalc(e.id)}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
