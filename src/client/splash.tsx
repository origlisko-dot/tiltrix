import './index.css';

import { StrictMode, useEffect, useState, type MouseEvent as RMouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import type { StateResponse } from '../shared/api';
import { Board } from './Board';
import { fetchState } from './api';

export const Splash = () => {
  const [s, setS] = useState<StateResponse | null>(null);
  const [h, setH] = useState(window.innerHeight);

  useEffect(() => {
    fetchState()
      .then(setS)
      .catch(() => undefined);
    const onResize = () => setH(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const preview = Math.max(96, Math.min(170, Math.floor(h * 0.36)));
  const play = (e: RMouseEvent) =>
    requestExpandedMode(e.nativeEvent, 'game', s ? { title: `Tiltrix #${s.puzzle.number}` } : undefined);

  return (
    <div className="tx-app tx-splash" onClick={play}>
      <div className="tx-logo">TILTRIX</div>
      <div className="tx-tag">Tilt the board. Sink every puck.</div>
      <div className="tx-preview" style={{ height: preview }}>
        {s ? (
          <Board puzzle={s.puzzle} positions={s.puzzle.pucks} size={preview} compact />
        ) : (
          <div className="tx-skeleton" style={{ width: preview, height: preview }} />
        )}
      </div>
      <div className="tx-meta">
        {s ? (
          <>
            <span>#{s.puzzle.number}</span>
            <span>{s.puzzle.difficulty}</span>
            <span>Par {s.puzzle.par}</span>
            <span>{s.day.solvers} solved</span>
            {s.stats && s.stats.streak > 0 ? <span>{s.stats.streak}🔥</span> : null}
          </>
        ) : (
          <span>Loading today&apos;s board…</span>
        )}
      </div>
      <button
        className="tx-btn"
        onClick={(e) => {
          e.stopPropagation();
          play(e);
        }}
      >
        {s?.result ? `Solved in ${s.result.tilts} · See results` : s && !s.isToday ? 'Play this puzzle' : "Play today's puzzle"}
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
