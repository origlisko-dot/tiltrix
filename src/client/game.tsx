import './index.css';

import {
  StrictMode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as RMouseEvent,
  type PointerEvent as RPointerEvent,
} from 'react';
import { createRoot } from 'react-dom/client';
import { canRunAsUser, showLoginPrompt, showToast } from '@devvit/web/client';
import type { DayStats, LeaderboardResponse, MyResult, StateResponse, UserStats } from '../shared/api';
import { isSolved, makeBoard, starsFor, tilt, type Dir, type Positions } from '../shared/puzzle';
import { Board } from './Board';
import { fetchLeaderboard, fetchState, fmtTime, postComplete, postShare, postStart } from './api';

const KEYMAP: Record<string, Dir> = {
  ArrowUp: 'U',
  ArrowDown: 'D',
  ArrowLeft: 'L',
  ArrowRight: 'R',
  w: 'U',
  s: 'D',
  a: 'L',
  d: 'R',
};

const ARROW: Record<Dir, string> = { U: '↑', D: '↓', L: '←', R: '→' };

const useBoardSize = () => {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState(300);
  useLayoutEffect(() => {
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setSize(Math.max(200, Math.floor(Math.min(r.width, r.height, 560))));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return { size, ref: setEl };
};

const Stars = ({ n }: { n: number }) => (
  <span className="tx-stars" aria-label={`${n} of 3 stars`}>
    {[0, 1, 2].map((i) => (
      <span key={i} className={i < n ? 'on' : ''}>
        ★
      </span>
    ))}
  </span>
);

type Phase = 'loading' | 'error' | 'intro' | 'playing' | 'done';

export const App = () => {
  const [state, setState] = useState<StateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [positions, setPositions] = useState<Positions>([]);
  const [history, setHistory] = useState<{ pos: Positions; move: Dir }[]>([]);
  const [distances, setDistances] = useState<number[]>([]);
  const [sinking, setSinking] = useState<boolean[]>([]);
  const [tiltDir, setTiltDir] = useState<Dir | null>(null);
  const [busy, setBusy] = useState(false);
  const [startMs, setStartMs] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<MyResult | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [dayStats, setDayStats] = useState<DayStats | null>(null);
  const [practice, setPractice] = useState(false);
  const [lb, setLb] = useState<LeaderboardResponse | null>(null);
  const [showLb, setShowLb] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [practiceTilts, setPracticeTilts] = useState<number | null>(null);
  const { size, ref: boardWrap } = useBoardSize();

  useEffect(() => {
    fetchState()
      .then((s) => {
        setState(s);
        setPositions(s.puzzle.pucks.slice());
        setResult(s.result);
        setStats(s.stats);
        setDayStats(s.day);
        const seen = localStorage.getItem('tiltrix:intro') === '1';
        setPhase(s.result ? 'done' : seen ? 'playing' : 'intro');
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Failed to load');
        setPhase('error');
      });
  }, []);

  useEffect(() => {
    if (phase !== 'playing' || startMs === null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [phase, startMs]);

  const loadLb = useCallback(() => {
    fetchLeaderboard()
      .then(setLb)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (phase === 'done') loadLb();
  }, [phase, loadLb]);

  const finish = useCallback(
    async (moves: Dir[]) => {
      if (!state) return;
      if (practice) {
        setPracticeTilts(moves.length);
        setPhase('done');
        return;
      }
      if (!state.username) {
        setResult({
          tilts: moves.length,
          seconds: startMs ? Math.round((Date.now() - startMs) / 1000) : 0,
          stars: starsFor(moves.length, state.puzzle.par),
          rank: 0,
          shared: false,
        });
        setPhase('done');
        return;
      }
      try {
        const res = await postComplete(moves);
        setResult(res.result);
        setStats(res.stats);
        setDayStats(res.day);
      } catch (e) {
        showToast(e instanceof Error ? e.message : 'Could not save your score');
      }
      setPhase('done');
    },
    [state, practice, startMs]
  );

  const move = useCallback(
    (dir: Dir) => {
      if (!state || busy || phase !== 'playing') return;
      const board = makeBoard(state.puzzle);
      const res = tilt(board, positions, dir);
      setTiltDir(dir);
      window.setTimeout(() => setTiltDir(null), 160);
      if (!res.moved) return;
      if (startMs === null) {
        const t0 = Date.now();
        setStartMs(t0);
        setNow(t0);
        if (!practice) void postStart();
      }
      const maxDist = Math.max(...res.paths.map((p) => p.length));
      const anySink = res.sunkNow.some(Boolean);
      setDistances(res.paths.map((p) => p.length));
      setSinking(res.sunkNow);
      setPositions(res.positions);
      const nextHistory = [...history, { pos: positions, move: dir }];
      setHistory(nextHistory);
      setBusy(true);
      const animMs = 60 + maxDist * 55 + (anySink ? 260 : 0);
      window.setTimeout(() => {
        setSinking([]);
        setBusy(false);
        if (isSolved(res.positions)) void finish(nextHistory.map((h) => h.move));
      }, animMs);
    },
    [state, busy, phase, positions, history, startMs, practice, finish]
  );

  const undo = useCallback(() => {
    if (busy || history.length === 0) return;
    const last = history[history.length - 1]!;
    setDistances(positions.map(() => 1));
    setPositions(last.pos);
    setHistory(history.slice(0, -1));
  }, [busy, history, positions]);

  const restart = useCallback(() => {
    if (!state || busy) return;
    setDistances(positions.map(() => 2));
    setPositions(state.puzzle.pucks.slice());
    setHistory([]);
  }, [state, busy, positions]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYMAP[e.key];
      if (d) {
        e.preventDefault();
        move(d);
      } else if (e.key === 'z' || e.key === 'Backspace') undo();
      else if (e.key === 'r') restart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, undo, restart]);

  // swipe
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: RPointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: RPointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
  };

  const startPractice = () => {
    if (!state) return;
    setPractice(true);
    setPracticeTilts(null);
    setPositions(state.puzzle.pucks.slice());
    setHistory([]);
    setDistances([]);
    setStartMs(null);
    setShowLb(false);
    setPhase('playing');
  };

  const share = async (e: RMouseEvent) => {
    if (!state?.username) {
      showLoginPrompt();
      return;
    }
    setSharing(true);
    try {
      // Ask for permission to comment as the player (shows Reddit's consent prompt when needed).
      // If it's declined or unavailable, the server falls back to posting via the app account.
      await canRunAsUser(e.nativeEvent).catch(() => false);
      const res = await postShare();
      if (res.ok) {
        showToast(res.message);
        if (result) setResult({ ...result, shared: true });
      } else {
        try {
          await navigator.clipboard.writeText(res.text);
        } catch {
          /* clipboard unavailable */
        }
        showToast(res.message);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not share. Try again in a moment.');
    } finally {
      setSharing(false);
    }
  };

  if (phase === 'loading') {
    return (
      <div className="tx-app tx-center">
        <div className="tx-logo">TILTRIX</div>
        <div className="tx-muted">Shuffling pucks…</div>
      </div>
    );
  }
  if (phase === 'error' || !state) {
    return (
      <div className="tx-app tx-center">
        <div className="tx-logo">TILTRIX</div>
        <div className="tx-muted">{error ?? 'Something went wrong'}</div>
        <button className="tx-btn" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  const pz = state.puzzle;
  const tilts = history.length;
  const elapsed = startMs ? Math.max(0, Math.floor((now - startMs) / 1000)) : 0;
  const overPar = tilts > pz.par;

  return (
    <div className="tx-app">
      <header className="tx-header">
        <div>
          <div className="tx-title">
            TILTRIX <span className="tx-num">#{pz.number}</span>
          </div>
          <div className="tx-sub">
            {pz.difficulty} · {state.isToday ? "Today's puzzle" : pz.day}
            {practice ? ' · practice' : ''}
          </div>
        </div>
        <div className="tx-counters">
          <div className={`tx-counter ${overPar ? 'over' : ''}`}>
            <b>{tilts}</b>
            <span>/ {pz.par} par</span>
          </div>
          <div className="tx-counter">
            <b>{fmtTime(elapsed)}</b>
            <span>time</span>
          </div>
        </div>
      </header>

      <div
        className="tx-boardwrap"
        ref={boardWrap}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <Board puzzle={pz} positions={positions} distances={distances} sinking={sinking} tiltDir={tiltDir} size={size} />
      </div>

      <div className="tx-controls">
        <button className="tx-small" onClick={undo} disabled={!history.length || busy || phase !== 'playing'}>
          ↶ Undo
        </button>
        <div className="tx-pad">
          {(['U', 'L', 'R', 'D'] as Dir[]).map((d) => (
            <button key={d} className={`tx-arrow tx-arrow-${d}`} onClick={() => move(d)} aria-label={`Tilt ${d}`}>
              {ARROW[d]}
            </button>
          ))}
        </div>
        <button className="tx-small" onClick={restart} disabled={!history.length || busy || phase !== 'playing'}>
          ⟲ Reset
        </button>
      </div>

      {phase === 'intro' && (
        <div className="tx-overlay">
          <div className="tx-card">
            <div className="tx-logo sm">How to play</div>
            <ol className="tx-rules">
              <li>
                <b>Swipe</b> (or use arrows) to tilt the whole board.
              </li>
              <li>
                <b>Every</b> puck slides until it hits a wall, the edge or another puck.
              </li>
              <li>
                A puck that rolls over its <b>matching hole</b> drops in.
              </li>
              <li>
                Sink them all. Par is <b>{pz.par}</b> tilts. Can you match it?
              </li>
            </ol>
            <button
              className="tx-btn"
              onClick={() => {
                localStorage.setItem('tiltrix:intro', '1');
                setPhase('playing');
              }}
            >
              Let&apos;s tilt
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="tx-overlay">
          <div className="tx-card">
            {practice ? (
              <>
                <div className="tx-logo sm">Practice run</div>
                <div className="tx-big">
                  {practiceTilts} tilts <span className="tx-muted">(par {pz.par})</span>
                </div>
                <div className="tx-muted">Practice runs don&apos;t change your score.</div>
              </>
            ) : result ? (
              <>
                <div className="tx-logo sm">{result.stars === 3 ? 'On par!' : 'Solved!'}</div>
                <Stars n={result.stars} />
                <div className="tx-stats">
                  <div>
                    <b>{result.tilts}</b>
                    <span>tilts (par {pz.par})</span>
                  </div>
                  <div>
                    <b>{fmtTime(result.seconds)}</b>
                    <span>time</span>
                  </div>
                  <div>
                    <b>{result.rank ? `#${result.rank}` : '–'}</b>
                    <span>rank</span>
                  </div>
                  <div>
                    <b>{stats ? `${stats.streak}🔥` : '–'}</b>
                    <span>streak</span>
                  </div>
                </div>
                {dayStats && (
                  <div className="tx-muted">
                    {dayStats.solvers} solved · {dayStats.perfects} on par
                  </div>
                )}
                {!state.username && <div className="tx-muted">Log in to save scores and streaks.</div>}
              </>
            ) : null}

            {showLb && lb ? (
              <div className="tx-lb">
                {lb.top.length === 0 && <div className="tx-muted">No solves yet. Be first!</div>}
                {lb.top.slice(0, 8).map((e) => (
                  <div key={e.rank} className={`tx-lbrow ${lb.me?.rank === e.rank ? 'me' : ''}`}>
                    <span>{e.rank}</span>
                    <span className="name">u/{e.username}</span>
                    <span>{e.tilts}t</span>
                    <span>{fmtTime(e.seconds)}</span>
                  </div>
                ))}
                {lb.me && lb.me.rank > 8 && (
                  <div className="tx-lbrow me">
                    <span>{lb.me.rank}</span>
                    <span className="name">you</span>
                    <span>{lb.me.tilts}t</span>
                    <span>{fmtTime(lb.me.seconds)}</span>
                  </div>
                )}
              </div>
            ) : null}

            <div className="tx-actions">
              {!practice && result && state.username && (
                <button className="tx-btn" disabled={sharing || result.shared} onClick={(e) => void share(e)}>
                  {result.shared ? 'Shared ✓' : 'Share result as comment'}
                </button>
              )}
              <div className="tx-row">
                <button className="tx-btn ghost" onClick={() => setShowLb(!showLb)}>
                  {showLb ? 'Hide' : 'Leaderboard'}
                </button>
                <button className="tx-btn ghost" onClick={startPractice}>
                  Practice
                </button>
              </div>
              <div className="tx-muted small">New puzzle every day at 00:00 UTC</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
