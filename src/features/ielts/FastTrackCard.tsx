import './fast-track-card.css';

type FastTrackCardProps = {
  onStart?: () => void;
};

export default function FastTrackCard({ onStart }: FastTrackCardProps) {
  return (
    <section className="eq-fast-track" aria-labelledby="eq-fast-track-title">
      <div className="eq-fast-track__badge">IELTS · ИНТЕНСИВ</div>
      <div className="eq-fast-track__body">
        <h2 id="eq-fast-track-title">Fast Track IELTS</h2>
        <p>Сфокусированная подготовка к экзамену: стратегия, практика четырёх навыков и понятный план занятий.</p>
        <ul>
          <li>Listening, Reading, Writing и Speaking</li>
          <li>Практика в формате IELTS</li>
          <li>Отслеживание прогресса и зон роста</li>
        </ul>
      </div>
      <button type="button" className="eq-fast-track__button" onClick={onStart}>Начать подготовку <span aria-hidden="true">→</span></button>
    </section>
  );
}
