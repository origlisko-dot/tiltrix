import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { createDailyPost } from '../core/post';

export const scheduler = new Hono();

// Runs shortly after 00:00 UTC: one fresh puzzle post per day (idempotent).
scheduler.post('/daily-post', async (c) => {
  try {
    const post = await createDailyPost();
    console.log(`daily post ${post.created ? 'created' : 'exists'}: ${post.id}`);
  } catch (err) {
    console.error('daily post failed', err);
  }
  return c.json<TaskResponse>({ status: 'ok' }, 200);
});
