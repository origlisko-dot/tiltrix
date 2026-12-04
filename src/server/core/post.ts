import { reddit, redis } from '@devvit/web/server';
import { dayNumber, todayUtc } from '../../shared/puzzle';
import { getPuzzle } from './store';

const prettyDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Create the daily puzzle post. Idempotent per day unless `force`. */
export const createDailyPost = async (
  day: string = todayUtc(),
  force = false
): Promise<{ id: string; created: boolean }> => {
  const key = `posts:${day}`;
  if (!force) {
    const existing = await redis.get(key);
    if (existing) return { id: existing, created: false };
  }
  const pz = await getPuzzle(day);
  const post = await reddit.submitCustomPost({
    title: `Tiltrix #${dayNumber(day)} · ${prettyDate(day)} · ${pz.difficulty} — sink every puck in ${pz.par} tilts?`,
    entry: 'default',
    postData: { day },
    textFallback: {
      text: `Tiltrix #${dayNumber(day)}: tilt the board to slide every puck into its matching hole. Par is ${pz.par} tilts. Open this post on a newer Reddit app to play.`,
    },
  });
  await redis.set(key, post.id);
  return { id: post.id, created: true };
};
