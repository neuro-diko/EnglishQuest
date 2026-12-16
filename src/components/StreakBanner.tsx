import {Link} from 'react-router-dom';
import {Flame, X, ArrowRight} from 'lucide-react';
import {useProgress} from '../store';
import {streakRisk} from '../lib/game';
import {count, MINUTES} from '../lib/plural';

/** Friendly evening reminder when today's goal can still save the streak. Hidden for the rest of the day on «×». */
export default function StreakBanner() {
  const s = useProgress();
  const d = s.days[s.day];
  const left = streakRisk(new Date(), {streak: s.streak, lastActive: s.lastActive, freezeWeek: s.freezeWeek, minutes: d?.minutes ?? 0, goal: s.settings.minutes});
  if (left === null || s.streakBannerDay === s.day) return null;
  return (
    <div className="streak-banner" role="status">
      <span className="streak-banner-icon"><Flame size={20} /></span>
      <div><b>Стрик сгорит сегодня — {count(left, MINUTES)} до цели</b><p>{left <= 5 ? 'Пять минут хватит, чтобы сохранить серию.' : `Серия ${s.streak} — короткое занятие её сохранит.`}</p></div>
      <Link className="btn small" to="/session?mode=daily">Заниматься<ArrowRight size={15} /></Link>
      <button type="button" className="icon-btn" aria-label="Скрыть напоминание до завтра" onClick={() => s.hideStreakBanner()}><X size={17} /></button>
    </div>
  );
}
