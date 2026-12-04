import type {
  CompleteResponse,
  LeaderboardResponse,
  ShareResponse,
  StateResponse,
} from '../shared/api';
import type { Dir } from '../shared/puzzle';

const json = async <T,>(res: Response): Promise<T> => {
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'message' in data ? String(data.message) : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
};

export const fetchState = async () => json<StateResponse>(await fetch('/api/state'));

export const postStart = async () => {
  await fetch('/api/start', { method: 'POST' }).catch(() => undefined);
};

export const postComplete = async (moves: Dir[]) =>
  json<CompleteResponse>(
    await fetch('/api/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moves }),
    })
  );

export const fetchLeaderboard = async () => json<LeaderboardResponse>(await fetch('/api/leaderboard'));

export const postShare = async () => json<ShareResponse>(await fetch('/api/share', { method: 'POST' }));

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
