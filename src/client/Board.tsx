import type { CSSProperties } from 'react';
import { PUCK_COLORS } from './colors';
import { SUNK, type Positions, type Puzzle } from '../shared/puzzle';


type Props = {
  puzzle: Puzzle;
  positions: Positions;
  /** per-puck travel distance of the last move, used for animation timing */
  distances?: number[];
  sinking?: boolean[];
  tiltDir?: string | null;
  size: number; // px
  compact?: boolean;
};

export const Board = ({ puzzle, positions, distances, sinking, tiltDir, size, compact }: Props) => {
  const n = puzzle.size;
  const pad = compact ? 4 : 8;
  const cell = (size - pad * 2) / n;
  const xy = (idx: number) => ({ x: (idx % n) * cell + pad, y: Math.floor(idx / n) * cell + pad });
  const filled = new Set(positions.map((p, i) => (p === SUNK && !sinking?.[i] ? i : -1)).filter((i) => i >= 0));

  const cells = [];
  for (let i = 0; i < n * n; i++) {
    const { x, y } = xy(i);
    cells.push(<div key={`c${i}`} className="tx-cell" style={{ left: x, top: y, width: cell, height: cell }} />);
  }

  return (
    <div
      className={`tx-board ${tiltDir ? `tx-tilt-${tiltDir}` : ''}`}
      style={{ width: size, height: size, borderRadius: compact ? 10 : 16 } as CSSProperties}
    >
      {cells}
      {puzzle.walls.map((w) => {
        const { x, y } = xy(w);
        return (
          <div
            key={`w${w}`}
            className="tx-wall"
            style={{ left: x + cell * 0.06, top: y + cell * 0.06, width: cell * 0.88, height: cell * 0.88 }}
          />
        );
      })}
      {puzzle.holes.map((h, i) => {
        const { x, y } = xy(h);
        const d = cell * 0.62;
        return (
          <div
            key={`h${i}`}
            className={`tx-hole ${filled.has(i) ? 'tx-hole-filled' : ''}`}
            style={
              {
                left: x + (cell - d) / 2,
                top: y + (cell - d) / 2,
                width: d,
                height: d,
                '--c': PUCK_COLORS[i],
              } as CSSProperties
            }
          />
        );
      })}
      {positions.map((p, i) => {
        if (p === SUNK && !sinking?.[i]) return null;
        // While sinking, the puck animates to its hole and then shrinks.
        const target = p === SUNK ? puzzle.holes[i]! : p;
        const { x, y } = xy(target);
        const d = cell * 0.74;
        const dist = distances?.[i] ?? 0;
        const dur = dist > 0 ? 60 + dist * 55 : 0;
        return (
          <div
            key={`p${i}`}
            className={`tx-puck ${sinking?.[i] ? 'tx-sinking' : ''}`}
            style={
              {
                width: d,
                height: d,
                transform: `translate(${x + (cell - d) / 2}px, ${y + (cell - d) / 2}px)`,
                transitionDuration: `${dur}ms`,
                '--c': PUCK_COLORS[i],
                '--sinkDelay': `${dur}ms`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
