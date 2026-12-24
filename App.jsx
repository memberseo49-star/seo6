import { useEffect, useState } from "react";

// Полоса прогресса получает скорость через props.
function ProgressBar({ title, speed = 100 }) {
  const [value, setValue] = useState(0);

  // Таймер работает, пока прогресс меньше 100%.
  useEffect(() => {
    if (value >= 100) return;

    const id = setInterval(() => {
      setValue((current) => Math.min(current + 1, 100));
    }, speed);

    // Останавливаем старый таймер при обновлении или удалении компонента.
    return () => clearInterval(id);
  }, [value, speed]);

  return (
    <section className="progress-card">
      <h2>{title}</h2>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div className="progress-fill" style={{ width: `${value}%` }} />
      </div>
      <p>{value}%</p>
      {value === 100 && (
        <>
          <strong>Готово!</strong>
          <button onClick={() => setValue(0)}>Заново</button>
        </>
      )}
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Лабораторная работа №8</h1>
      <p>React-компонент ProgressBar с таймером useEffect.</p>
      <ProgressBar title="Быстрая полоса" speed={50} />
      <ProgressBar title="Медленная полоса" speed={120} />
    </main>
  );
}
