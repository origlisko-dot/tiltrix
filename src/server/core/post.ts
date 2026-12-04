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

const STICKY_TEXT =
  '**Share your Tiltrix result as a reply to this comment** (use the in-game button, or paste your own). Please avoid spoilers: no move lists, only stars, tilts and time.';

/** Stickied app comment that result comments are replies to (keeps the thread tidy). */
export const ensureStickyComment = async (postId: string): Promise<string | null> => {
  const key = `sticky:${postId}`;
  const existing = await redis.get(key);
  if (existing) return existing;
  try {
    const c = await reddit.submitComment({ id: postId as `t3_${string}`, text: STICKY_TEXT, runAs: 'APP' });
    await redis.set(key, c.id);
    try {
      await c.distinguish(true);
    } catch (err) {
      console.log(`sticky distinguish failed (app may not be a mod): ${err}`);
    }
    console.log(`created sticky comment ${c.id} on ${postId}`);
    return c.id;
  } catch (err) {
    console.error(`sticky comment failed: ${err}`);
    return null;
  }
};

/** Create the daily puzzle post. Idempotent per day unless `force`. */
export const createDailyPost = async (
  day: string = todayUtc(),
  force = false
): Promise<{ id: string; created: boolean }> => {
  const key = `posts:${day}`;
  if (!force) {
    const existing = await redis.get(key);
    if (existing) {
      console.log(`daily post already exists for ${day}: ${existing}`);
      return { id: existing, created: false };
    }
  }
  const pz = await getPuzzle(day);
  console.log(`creating daily Tiltrix post for ${day}`);
  const post = await reddit.submitCustomPost({
    title: `Tiltrix #${dayNumber(day)} · ${prettyDate(day)} · ${pz.difficulty} — sink every puck in ${pz.par} tilts?`,
    entry: 'default',
    postData: { day },
    textFallback: {
      text: `Tiltrix #${dayNumber(day)}: tilt the board to slide every puck into its matching hole. Par is ${pz.par} tilts. Open this post on a newer Reddit app to play.`,
    },
  });
  await redis.set(key, post.id);
  await ensureStickyComment(post.id);
  console.log(`created daily Tiltrix post ${post.id} for ${day}`);
  return { id: post.id, created: true };
};
