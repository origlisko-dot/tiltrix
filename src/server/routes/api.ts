import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import { ensureStickyComment } from '../core/post';
import type {
  CompleteRequest,
  CompleteResponse,
  ErrorResponse,
  LeaderboardResponse,
  ShareResponse,
  StartResponse,
  StateResponse,
} from '../../shared/api';
import { DIRS, replay, starsFor, todayUtc, type Dir } from '../../shared/puzzle';
import {
  getDayStats,
  getLeaderboard,
  getPuzzle,
  getStartedAt,
  getStoredResult,
  getUserStats,
  markShared,
  markStarted,
  resolveDay,
  saveResult,
  toMyResult,
} from '../core/store';

export const api = new Hono();

const fail = (message: string) => ({ status: 'error', message }) satisfies ErrorResponse;

api.get('/state', async (c) => {
  try {
    const day = resolveDay(context.postData);
    const userId = context.userId;
    const [puzzle, username, dayStats] = await Promise.all([
      getPuzzle(day),
      reddit.getCurrentUsername(),
      getDayStats(day),
    ]);
    let stats = null;
    let result = null;
    if (userId) {
      stats = await getUserStats(userId);
      const stored = await getStoredResult(day, userId);
      if (stored) result = await toMyResult(day, userId, stored);
    }
    return c.json<StateResponse>({
      type: 'state',
      username: username ?? null,
      isToday: day === todayUtc(),
      puzzle,
      stats,
      result,
      day: dayStats,
    });
  } catch (err) {
    console.error('state error', err);
    return c.json(fail('Could not load the puzzle'), 500);
  }
});

api.post('/start', async (c) => {
  const userId = context.userId;
  if (userId) await markStarted(resolveDay(context.postData), userId);
  return c.json<StartResponse>({ type: 'start', ok: true });
});

api.post('/complete', async (c) => {
  const userId = context.userId;
  if (!userId) return c.json(fail('Log in to save your score'), 401);
  const body = await c.req.json<CompleteRequest>().catch(() => null);
  const moves = Array.isArray(body?.moves) ? body.moves : null;
  if (!moves || moves.length > 500 || !moves.every((m): m is Dir => DIRS.includes(m as Dir))) {
    return c.json(fail('Invalid moves'), 400);
  }
  const day = resolveDay(context.postData);
  const puzzle = await getPuzzle(day);
  const check = replay(puzzle, moves);
  if (!check.solved) return c.json(fail('That move list does not solve the puzzle'), 400);

  const existing = await getStoredResult(day, userId);
  if (existing) {
    // Only the first solve counts; replays are just for fun.
    return c.json<CompleteResponse>({
      type: 'complete',
      result: await toMyResult(day, userId, existing),
      stats: await getUserStats(userId),
      day: await getDayStats(day),
      firstSolve: false,
    });
  }
  const startedAt = (await getStartedAt(day, userId)) ?? Date.now();
  const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const username = (await reddit.getCurrentUsername()) ?? 'anon';
  const stored = { tilts: check.tilts, seconds, stars: starsFor(check.tilts, puzzle.par), shared: false };
  const { stats } = await saveResult(day, userId, username, stored, day === todayUtc());
  return c.json<CompleteResponse>({
    type: 'complete',
    result: await toMyResult(day, userId, stored),
    stats,
    day: await getDayStats(day),
    firstSolve: true,
  });
});

api.get('/leaderboard', async (c) => {
  const day = resolveDay(context.postData);
  const lb = await getLeaderboard(day, context.userId);
  return c.json<LeaderboardResponse>({ type: 'leaderboard', ...lb });
});

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

api.post('/share', async (c) => {
  const userId = context.userId;
  const postId = context.postId;
  if (!userId || !postId) return c.json(fail('Log in to share'), 401);
  const day = resolveDay(context.postData);
  const [puzzle, stored, stats, username] = await Promise.all([
    getPuzzle(day),
    getStoredResult(day, userId),
    getUserStats(userId),
    reddit.getCurrentUsername(),
  ]);
  if (!stored) return c.json(fail('Solve the puzzle first'), 400);
  const starsTxt = '★'.repeat(stored.stars) + '☆'.repeat(3 - stored.stars);
  const delta = stored.tilts - puzzle.par;
  const vsPar = delta === 0 ? 'on par' : delta < 0 ? `${-delta} under par!?` : `+${delta} over par`;
  const lines = [
    `Tiltrix #${puzzle.number} ${starsTxt}`,
    '',
    `${stored.tilts} tilts (${vsPar}) · ${fmtTime(stored.seconds)}`,
  ];
  if (stats.streak > 1) lines.push('', `Streak: ${stats.streak} days`);
  const text = lines.join('\n');
  if (stored.shared) {
    return c.json<ShareResponse>({ type: 'share', ok: false, as: null, message: 'Already shared for this puzzle', text });
  }
  const parent = (await ensureStickyComment(postId)) ?? postId;
  const target = parent as `t1_${string}` | `t3_${string}`;

  // 1) Preferred: post from the player's own account (needs their consent).
  try {
    await reddit.submitComment({ id: target, text, runAs: 'USER' });
    await markShared(day, userId);
    return c.json<ShareResponse>({ type: 'share', ok: true, as: 'user', message: 'Result posted as your comment', text });
  } catch (err) {
    console.warn(`share as USER failed, falling back to APP: ${err instanceof Error ? err.message : err}`);
  }
  // 2) Fallback: post from the app account, naming the player (no @-mention ping).
  try {
    const who = username ?? 'a player';
    await reddit.submitComment({ id: target, text: `${text}\n\n_via Tiltrix, for ${who}_`, runAs: 'APP' });
    await markShared(day, userId);
    return c.json<ShareResponse>({
      type: 'share',
      ok: true,
      as: 'app',
      message: 'Posted by Tiltrix on your behalf (Reddit permission was not granted)',
      text,
    });
  } catch (err) {
    console.error('share as APP failed', err);
    return c.json<ShareResponse>({
      type: 'share',
      ok: false,
      as: null,
      message: 'Could not post the comment. Result copied instead.',
      text,
    });
  }
});
