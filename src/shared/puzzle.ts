// Tiltrix puzzle engine: shared by client (play + animation) and server
// (generation, caching and move verification). Pure functions, no I/O.

export type Dir = 'U' | 'D' | 'L' | 'R';
export const DIRS: readonly Dir[] = ['U', 'D', 'L', 'R'];

export type ColorId = 0 | 1 | 2;
export const COLOR_NAMES = ['coral', 'teal', 'gold'] as const;

export type Puzzle = {
  day: string; // YYYY-MM-DD (UTC)
  number: number; // Tiltrix #N
  size: number;
  walls: number[]; // cell indices
  holes: number[]; // holes[color] = cell index
  pucks: number[]; // pucks[color] = starting cell index
  par: number; // optimal number of tilts (BFS)
  difficulty: 'Easy' | 'Medium' | 'Hard';
};

/** Puck positions; -1 = sunk into its hole. Index = color. */
export type Positions = number[];

export const SUNK = -1;

// ---------- dates ----------

const EPOCH = Date.UTC(2026, 11, 1); // 2026-12-01 => #1

export const todayUtc = (now: Date = new Date()): string =>
  now.toISOString().slice(0, 10);

export const isValidDay = (day: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));

export const dayNumber = (day: string): number =>
  Math.floor((Date.parse(`${day}T00:00:00Z`) - EPOCH) / 86_400_000) + 1;

export const addDays = (day: string, delta: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);

export const weekday = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();

// ---------- seeded rng ----------

const hashString = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---------- mechanics ----------

type Board = { size: number; walls: ReadonlySet<number> | boolean[]; holes: readonly number[] };

const isWall = (b: Board, cell: number): boolean =>
  Array.isArray(b.walls) ? Boolean(b.walls[cell]) : (b.walls as ReadonlySet<number>).has(cell);

const step = (size: number, cell: number, dir: Dir): number => {
  const r = Math.floor(cell / size);
  const c = cell % size;
  switch (dir) {
    case 'U':
      return r > 0 ? cell - size : -1;
    case 'D':
      return r < size - 1 ? cell + size : -1;
    case 'L':
      return c > 0 ? cell - 1 : -1;
    case 'R':
      return c < size - 1 ? cell + 1 : -1;
  }
};

/** Key used to order pucks so the one nearest the "downhill" edge moves first. */
const leadKey = (size: number, cell: number, dir: Dir): number => {
  const r = Math.floor(cell / size);
  const c = cell % size;
  switch (dir) {
    case 'U':
      return r;
    case 'D':
      return -r;
    case 'L':
      return c;
    case 'R':
      return -c;
  }
};

export type TiltResult = {
  positions: Positions;
  /** cells travelled per puck (excluding start). Empty = did not move. */
  paths: number[][];
  sunkNow: boolean[];
  moved: boolean;
};

/**
 * Tilt the whole board. Every puck slides until it hits the edge, a wall or
 * another puck. A puck that crosses its own colored hole drops in (sinks).
 * Holes of other colors are rolled over.
 */
export const tilt = (board: Board, positions: Positions, dir: Dir): TiltResult => {
  const size = board.size;
  const next = positions.slice();
  const paths: number[][] = positions.map(() => []);
  const sunkNow = positions.map(() => false);
  const occupied = new Map<number, number>();
  positions.forEach((p, i) => {
    if (p !== SUNK) occupied.set(p, i);
  });
  const order = positions
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p !== SUNK)
    .sort((a, b) => leadKey(size, a.p, dir) - leadKey(size, b.p, dir));

  for (const { i } of order) {
    let cur = next[i]!;
    occupied.delete(cur);
    for (;;) {
      const n = step(size, cur, dir);
      if (n < 0 || isWall(board, n) || occupied.has(n)) break;
      cur = n;
      paths[i]!.push(n);
      if (board.holes[i] === n) {
        sunkNow[i] = true;
        break;
      }
    }
    if (sunkNow[i]) {
      next[i] = SUNK;
    } else {
      next[i] = cur;
      occupied.set(cur, i);
    }
  }
  const moved = paths.some((p) => p.length > 0);
  return { positions: next, paths, sunkNow, moved };
};

export const isSolved = (positions: Positions): boolean => positions.every((p) => p === SUNK);

const boardOf = (pz: Pick<Puzzle, 'size' | 'walls' | 'holes'>): Board => {
  const walls: boolean[] = new Array(pz.size * pz.size).fill(false);
  for (const w of pz.walls) walls[w] = true;
  return { size: pz.size, walls, holes: pz.holes };
};

export const makeBoard = boardOf;

/** Replay a move list from the start. Counts only tilts that moved something. */
export const replay = (
  pz: Pick<Puzzle, 'size' | 'walls' | 'holes' | 'pucks'>,
  moves: readonly Dir[]
): { solved: boolean; tilts: number; solvedAt: number } => {
  const board = boardOf(pz);
  let pos: Positions = pz.pucks.slice();
  let tilts = 0;
  for (let k = 0; k < moves.length; k++) {
    const res = tilt(board, pos, moves[k]!);
    if (!res.moved) continue;
    tilts++;
    pos = res.positions;
    if (isSolved(pos)) return { solved: true, tilts, solvedAt: k };
  }
  return { solved: false, tilts, solvedAt: -1 };
};

/** BFS for the optimal number of tilts. Returns -1 if unsolvable within maxDepth. */
export const solve = (
  pz: Pick<Puzzle, 'size' | 'walls' | 'holes' | 'pucks'>,
  maxDepth = 14
): { par: number; path: Dir[]; explored: number } => {
  const board = boardOf(pz);
  const start = pz.pucks.slice();
  const key = (p: Positions) => p.join(',');
  const seen = new Map<string, { prev: string | null; dir: Dir | null }>();
  seen.set(key(start), { prev: null, dir: null });
  let frontier: Positions[] = [start];
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const nextFrontier: Positions[] = [];
    for (const pos of frontier) {
      const k0 = key(pos);
      for (const d of DIRS) {
        const res = tilt(board, pos, d);
        if (!res.moved) continue;
        const k1 = key(res.positions);
        if (seen.has(k1)) continue;
        seen.set(k1, { prev: k0, dir: d });
        if (isSolved(res.positions)) {
          const path: Dir[] = [];
          let cur: string | null = k1;
          while (cur) {
            const e: { prev: string | null; dir: Dir | null } = seen.get(cur)!;
            if (e.dir) path.unshift(e.dir);
            cur = e.prev;
          }
          return { par: depth + 1, path, explored: seen.size };
        }
        nextFrontier.push(res.positions);
      }
    }
    frontier = nextFrontier;
  }
  return { par: -1, path: [], explored: seen.size };
};

// ---------- daily generation ----------

type Spec = { pucks: number; walls: [number, number]; par: [number, number]; difficulty: Puzzle['difficulty'] };

export const specFor = (day: string): Spec => {
  const wd = weekday(day); // 0 Sun .. 6 Sat
  if (wd === 1 || wd === 2) return { pucks: 2, walls: [4, 7], par: [5, 7], difficulty: 'Easy' };
  if (wd === 3 || wd === 4) return { pucks: 3, walls: [5, 8], par: [6, 8], difficulty: 'Medium' };
  return { pucks: 3, walls: [5, 9], par: [8, 11], difficulty: 'Hard' };
};

/** Deterministic daily puzzle. Same day => same puzzle for everyone. */
export const generatePuzzle = (day: string, size = 6): Puzzle => {
  const spec = specFor(day);
  const rand = mulberry32(hashString(`tiltrix:${day}`));
  const ri = (n: number) => Math.floor(rand() * n);
  const cells = size * size;
  let best: { pz: Omit<Puzzle, 'par'>; par: number; score: number } | null = null;

  for (let attempt = 0; attempt < 600; attempt++) {
    const used = new Set<number>();
    const pick = (): number => {
      for (;;) {
        const c = ri(cells);
        if (!used.has(c)) {
          used.add(c);
          return c;
        }
      }
    };
    const nWalls = spec.walls[0] + ri(spec.walls[1] - spec.walls[0] + 1);
    const holes: number[] = [];
    const pucks: number[] = [];
    for (let i = 0; i < spec.pucks; i++) holes.push(pick());
    for (let i = 0; i < spec.pucks; i++) pucks.push(pick());
    const walls: number[] = [];
    for (let i = 0; i < nWalls; i++) walls.push(pick());

    const base = { day, number: dayNumber(day), size, walls, holes, pucks, difficulty: spec.difficulty };
    const { par } = solve(base, spec.par[1]);
    if (par < 0) continue;
    // Prefer puzzles inside the target range; otherwise keep the closest.
    const score = par >= spec.par[0] ? 100 : par;
    if (!best || score > best.score) best = { pz: base, par, score };
    if (par >= spec.par[0] && par <= spec.par[1]) break;
  }
  if (!best) {
    // Extremely unlikely; trivial fallback that is always solvable.
    const pz = { day, number: dayNumber(day), size, walls: [], holes: [0], pucks: [size * size - 1], difficulty: spec.difficulty };
    return { ...pz, par: solve(pz).par };
  }
  return { ...best.pz, par: best.par };
};

export const starsFor = (tilts: number, par: number): 1 | 2 | 3 =>
  tilts <= par ? 3 : tilts <= par + 3 ? 2 : 1;
