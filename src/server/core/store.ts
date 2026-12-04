import { redis } from '@devvit/web/server';
import {
  addDays,
  generatePuzzle,
  isValidDay,
  todayUtc,
  type Puzzle,
} from '../../shared/puzzle';
import type { DayStats, LeaderEntry, MyResult, UserStats } from '../../shared/api';

// Redis layout (all keys scoped per installation/subreddit by Devvit):
//   puzzle:{day}                 cached puzzle JSON
//   start:{day}:{userId}         epoch ms when the user first opened the puzzle
//   res:{day}:{userId}           JSON MyResult-ish (first solve only)
//   lb:{day}                     zset userId -> tilts*100000 + seconds
//   names:{day}                  hash userId -> username
//   dstats:{day}                 hash players/solvers/perfects
//   user:{userId}                hash streak/bestStreak/solves/perfects/lastSolvedDay
//   posts:{day}                  post id of the daily post (idempotency)

const DAY_TTL = 60 * 60 * 24 * 45; // keep daily data ~45 days

export const getPuzzle = async (day: string): Promise<Puzzle> => {
  const key = `puzzle:${day}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached) as Puzzle;
  const pz = generatePuzzle(day);
  await redis.set(key, JSON.stringify(pz));
  await redis.expire(key, DAY_TTL);
  return pz;
};

export const resolveDay = (postData: unknown): string => {
  if (postData && typeof postData === 'object' && 'day' in postData) {
    const d = (postData as { day: unknown }).day;
    if (typeof d === 'string' && isValidDay(d)) return d;
  }
  return todayUtc();
};

export const getUserStats = async (userId: string): Promise<UserStats> => {
  const h = await redis.hGetAll(`user:${userId}`);
  const today = todayUtc();
  let streak = Number(h.streak ?? 0);
  const last = h.lastSolvedDay ?? null;
  // A streak is alive if the last solve was today or yesterday.
  if (last && last !== today && last !== addDays(today, -1)) streak = 0;
  return {
    streak,
    bestStreak: Number(h.bestStreak ?? 0),
    solves: Number(h.solves ?? 0),
    perfects: Number(h.perfects ?? 0),
    lastSolvedDay: last,
  };
};

export const getDayStats = async (day: string): Promise<DayStats> => {
  const h = await redis.hGetAll(`dstats:${day}`);
  return {
    players: Number(h.players ?? 0),
    solvers: Number(h.solvers ?? 0),
    perfects: Number(h.perfects ?? 0),
  };
};

export const markStarted = async (day: string, userId: string): Promise<void> => {
  const key = `start:${day}:${userId}`;
  const existing = await redis.get(key);
  if (existing) return;
  await redis.set(key, String(Date.now()));
  await redis.expire(key, DAY_TTL);
  await redis.hIncrBy(`dstats:${day}`, 'players', 1);
  await redis.expire(`dstats:${day}`, DAY_TTL);
};

export const getStartedAt = async (day: string, userId: string): Promise<number | null> => {
  const v = await redis.get(`start:${day}:${userId}`);
  return v ? Number(v) : null;
};

type StoredResult = { tilts: number; seconds: number; stars: 1 | 2 | 3; shared: boolean };

export const getStoredResult = async (day: string, userId: string): Promise<StoredResult | null> => {
  const v = await redis.get(`res:${day}:${userId}`);
  return v ? (JSON.parse(v) as StoredResult) : null;
};

export const lbScore = (tilts: number, seconds: number) => tilts * 100000 + Math.min(seconds, 99999);

export const getRank = async (day: string, userId: string): Promise<number> => {
  const r = await redis.zRank(`lb:${day}`, userId);
  return r === undefined ? 0 : r + 1;
};

export const toMyResult = async (day: string, userId: string, r: StoredResult): Promise<MyResult> => ({
  ...r,
  rank: await getRank(day, userId),
});

export const saveResult = async (
  day: string,
  userId: string,
  username: string,
  r: StoredResult,
  isToday: boolean
): Promise<{ stats: UserStats }> => {
  await redis.set(`res:${day}:${userId}`, JSON.stringify(r));
  await redis.expire(`res:${day}:${userId}`, DAY_TTL);
  await redis.zAdd(`lb:${day}`, { member: userId, score: lbScore(r.tilts, r.seconds) });
  await redis.expire(`lb:${day}`, DAY_TTL);
  await redis.hSet(`names:${day}`, { [userId]: username });
  await redis.expire(`names:${day}`, DAY_TTL);
  await redis.hIncrBy(`dstats:${day}`, 'solvers', 1);
  if (r.stars === 3) await redis.hIncrBy(`dstats:${day}`, 'perfects', 1);

  const ukey = `user:${userId}`;
  const prev = await getUserStats(userId);
  const update: Record<string, string> = {
    solves: String(prev.solves + 1),
    perfects: String(prev.perfects + (r.stars === 3 ? 1 : 0)),
  };
  // Streaks only grow by solving *today's* puzzle (archive posts don't count).
  if (isToday && prev.lastSolvedDay !== day) {
    const yesterday = addDays(day, -1);
    const streak = prev.lastSolvedDay === yesterday ? prev.streak + 1 : 1;
    update.streak = String(streak);
    update.bestStreak = String(Math.max(prev.bestStreak, streak));
    update.lastSolvedDay = day;
  }
  await redis.hSet(ukey, update);
  return { stats: await getUserStats(userId) };
};

export const markShared = async (day: string, userId: string): Promise<void> => {
  const r = await getStoredResult(day, userId);
  if (!r) return;
  await redis.set(`res:${day}:${userId}`, JSON.stringify({ ...r, shared: true }));
  await redis.expire(`res:${day}:${userId}`, DAY_TTL);
};

export const getLeaderboard = async (
  day: string,
  userId: string | undefined,
  limit = 10
): Promise<{ top: LeaderEntry[]; me: LeaderEntry | null; total: number }> => {
  const key = `lb:${day}`;
  const [rows, total] = await Promise.all([redis.zRange(key, 0, limit - 1, { by: 'rank' }), redis.zCard(key)]);
  const ids = rows.map((r) => r.member);
  const meId = userId && !ids.includes(userId) ? userId : undefined;
  const nameIds = meId ? [...ids, meId] : ids;
  const names = nameIds.length ? await redis.hMGet(`names:${day}`, nameIds) : [];
  const decode = (score: number) => ({ tilts: Math.floor(score / 100000), seconds: score % 100000 });
  const top: LeaderEntry[] = rows.map((r, i) => ({
    rank: i + 1,
    username: names[i] ?? 'anon',
    ...decode(r.score),
  }));
  let me: LeaderEntry | null = null;
  if (userId) {
    const mine = top.find((_, i) => ids[i] === userId);
    if (mine) me = mine;
    else if (meId) {
      const score = await redis.zScore(key, meId);
      if (score !== undefined) {
        me = { rank: await getRank(day, meId), username: names[names.length - 1] ?? 'you', ...decode(score) };
      }
    }
  }
  return { top, me, total };
};
