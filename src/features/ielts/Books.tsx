import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, Info, Library, Star} from 'lucide-react';
import {useIelts} from './store';
import {BOOK_SKILLS, BOOK_SKILL_NAMES, TESTS, bookKey, bookProgress, bookStats, cambridgeBooks, editionsOf, entryBand, popularIds, type BookStats} from './bookLogic';
import {BAND_STEPS, parseNumber, isValidRaw} from './score';
import {DISCLAIMER} from './bandTables';
import type {BookEntry, BookSkill, CambridgeBook, Variant} from './types';
import './books.css';

const fmt = (b: number | null) => (b === null ? '—' : b.toFixed(1));
const EDITION = {academic: 'Academic', general: 'General Training'} as const;

/** Generated placeholder cover; replace by setting `cover` (image path) in cambridge-books.json. */
export function BookCover({book}: {book: CambridgeBook}) {
  if (book.cover) return <img className="book-cover" src={book.cover} alt={`Обложка ${book.title}`} loading="lazy" />;
  const hue = (book.number * 37) % 360;
  return (
    <div className="book-cover generated" style={{'--hue': hue} as React.CSSProperties} aria-hidden="true">
      <span>Cambridge</span>
      <b>IELTS</b>
      <strong>{book.number}</strong>
      <small>{book.editions === 'separate' ? 'Academic · General' : 'Academic + GT modules'}</small>
    </div>
  );
}

export function BooksStatsCard({stats, compact = false}: {stats: BookStats; compact?: boolean}) {
  return (
    <section className={`panel books-stats ${compact ? 'compact' : ''}`} aria-labelledby="bs-h">
      <div className="section-heading">
        <div><h2 id="bs-h">Cambridge IELTS: мой прогресс</h2><p>{stats.sectionsDone ? 'Средний band по отмеченным секциям. Listening и Reading пересчитаны по таблицам калькулятора.' : 'Отметь первую секцию теста из книги, и здесь появится статистика.'}</p></div>
        <Library size={26} />
      </div>
      <div className="books-stat-row">
        <div><strong>{stats.booksStarted}</strong><span>книг начато</span></div>
        <div><strong>{stats.testsDone}</strong><span>тестов целиком</span></div>
        {BOOK_SKILLS.map(s => <div key={s}><strong>{fmt(stats.average[s])}</strong><span>{BOOK_SKILL_NAMES[s]}{stats.counts[s] ? ` · ${stats.counts[s]}` : ''}</span></div>)}
      </div>
      {compact && <Link className="text-link" to="/ielts?view=books">Открыть книги<ArrowRight size={14} /></Link>}
    </section>
  );
}

function ScoreInput({skill, entry, onChange, id}: {skill: BookSkill; entry?: BookEntry; onChange: (score: number | null) => void; id: string}) {
  const [text, setText] = useState(entry?.score === null || entry?.score === undefined ? '' : String(entry.score));
  if (skill === 'W' || skill === 'S') return (
    <select id={id} aria-label={`${BOOK_SKILL_NAMES[skill]}: band`} value={entry?.score ?? ''} onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))}>
      <option value="">band</option>
      {BAND_STEPS.map(b => <option key={b} value={b}>{b.toFixed(1)}</option>)}
    </select>
  );
  const n = parseNumber(text), invalid = n !== null && !isValidRaw(n);
  return (
    <input id={id} type="number" inputMode="numeric" min={0} max={40} placeholder="/40" aria-label={`${BOOK_SKILL_NAMES[skill]}: верных из 40`} aria-invalid={invalid} value={text}
      onChange={e => {setText(e.target.value); const v = parseNumber(e.target.value); if (v === null) onChange(null); else if (isValidRaw(v)) onChange(v);}} />
  );
}

function Tracker({book}: {book: CambridgeBook}) {
  const s = useIelts();
  const editions = editionsOf(book);
  const [edition, setEdition] = useState<Variant>(editions.includes(s.profile?.variant ?? 'academic') ? s.profile?.variant ?? 'academic' : 'academic');
  return (
    <div className="book-tracker">
      {editions.length > 1 && (
        <div className="filter-tabs" role="radiogroup" aria-label="Издание">
          {editions.map(e => <button key={e} type="button" role="radio" aria-checked={edition === e} className={edition === e ? 'active' : ''} onClick={() => setEdition(e)}>{EDITION[e]}</button>)}
        </div>
      )}
      {editions.length === 1 && <p className="muted small-note">Один том: отмечаем четыре теста Academic. Reading пересчитывается по таблице Academic.</p>}
      <div className="book-tests">
        {TESTS.map(t => (
          <fieldset key={edition + t} className="book-test">
            <legend>Test {t}</legend>
            {BOOK_SKILLS.map(skill => {
              const key = bookKey(book.id, edition, t, skill), entry = s.bookLog[key], band = entry ? entryBand(key, entry) : null, id = key.replace(/:/g, '-');
              return (
                <div className="book-skill" key={skill}>
                  <label className="book-check"><input type="checkbox" checked={!!entry?.done} onChange={e => s.logBook(key, {done: e.target.checked})} />{BOOK_SKILL_NAMES[skill]}</label>
                  <ScoreInput skill={skill} entry={entry} id={id} onChange={score => s.logBook(key, {score, ...(score !== null ? {done: true} : {})})} />
                  <span className="book-band" aria-label={`${BOOK_SKILL_NAMES[skill]} band`}>{fmt(band)}</span>
                </div>
              );
            })}
          </fieldset>
        ))}
      </div>
      <p className="calc-disclaimer"><Info size={14} />{DISCLAIMER} Writing и Speaking — твоя оценка или оценка преподавателя.</p>
    </div>
  );
}

function BookCard({book}: {book: CambridgeBook}) {
  const log = useIelts(s => s.bookLog);
  const [open, setOpen] = useState(false);
  const done = editionsOf(book).reduce((n, e) => n + bookProgress(log, book.id, e), 0);
  const max = editionsOf(book).length * 16;
  return (
    <li className={`book-card panel ${open ? 'open' : ''}`}>
      <div className="book-main">
        <BookCover book={book} />
        <div className="book-info">
          <div className="book-tags">
            {popularIds.has(book.id) && <span className="tag popular"><Star size={11} />Популярные</span>}
            <span className="tag">{book.year}</span>
            <span className="tag">{book.editions === 'separate' ? 'Academic и General Training — отдельно' : 'Один том'}</span>
          </div>
          <h3>{book.title}</h3>
          <p>{book.description}</p>
          {done > 0 && <div className="book-progress"><div className="progress"><i style={{width: `${(done / max) * 100}%`}} /></div><small>{done} / {max} секций</small></div>}
          <div className="actions">
            <a className="btn secondary small" href={book.url} target="_blank" rel="noopener noreferrer" title={book.urlKind === 'series' ? 'Страница серии IELTS на cambridge.org' : 'Страница книги на cambridge.org'}>
              Официальная страница{book.urlKind === 'series' ? ' (серия)' : ''}<ArrowUpRight size={15} />
            </a>
            <button type="button" className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Свернуть' : 'Отметить тесты'}<ChevronDown size={15} className={open ? 'flip' : ''} /></button>
          </div>
        </div>
      </div>
      {open && <Tracker book={book} />}
    </li>
  );
}

export default function Books() {
  const log = useIelts(s => s.bookLog);
  const stats = bookStats(log);
  const [show, setShow] = useState<'popular' | 'all'>('popular');
  const list = show === 'popular' ? cambridgeBooks.filter(b => popularIds.has(b.id)) : cambridgeBooks;
  return (
    <div className="books">
      <BooksStatsCard stats={stats} />
      <section className="panel books-order" aria-labelledby="bo-h">
        <div className="section-heading"><div><h2 id="bo-h">Рекомендуемый порядок</h2><p>Как пройти книги с пользой, а не просто «прорешать».</p></div><BookOpen size={24} /></div>
        <ol>
          <li><b>Начни с последних томов: 21 → 20 → 19.</b> Формат и темы ближе всего к экзамену сейчас.</li>
          <li><b>Test 1 — диагностика.</b> Пройди все четыре навыка по таймингу и отметь баллы здесь.</li>
          <li><b>Test 2–3 — работа над слабым.</b> Разбирай ошибки по ключам, Writing показывай учителю или ИИ-учителю.</li>
          <li><b>Test 4 — полный пробник</b> за один заход, как на экзамене.</li>
          <li><b>Тома 14–18</b> — дополнительная практика того же формата; <b>1–13</b> — по желанию, формат там уже менялся.</li>
        </ol>
        <p className="muted small-note">Здесь только трекер и ссылки на официальные страницы Cambridge University Press &amp; Assessment. Сами тесты и аудио — в купленной книге.</p>
      </section>
      <div className="filter-tabs" role="tablist" aria-label="Какие книги показать">
        <button role="tab" aria-selected={show === 'popular'} className={show === 'popular' ? 'active' : ''} onClick={() => setShow('popular')}>Популярные · 5</button>
        <button role="tab" aria-selected={show === 'all'} className={show === 'all' ? 'active' : ''} onClick={() => setShow('all')}>Вся серия · {cambridgeBooks.length}</button>
      </div>
      <ul className="book-list">{list.map(b => <BookCard key={b.id} book={b} />)}</ul>
      {stats.sectionsDone > 0 && <p className="muted small-note"><Check size={12} /> Отмеченные секции сохраняются в браузере и попадают в экспорт прогресса.</p>}
    </div>
  );
}
