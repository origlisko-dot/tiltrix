import type { Dir, Puzzle } from './puzzle';

export type UserStats = {
  streak: number;
  bestStreak: number;
  solves: number;
  perfects: number;
  lastSolvedDay: string | null;
};

export type MyResult = {
  tilts: number;
  seconds: number;
  stars: 1 | 2 | 3;
  rank: number; // 1-based
  shared: boolean;
};

export type LeaderEntry = { rank: number; username: string; tilts: number; seconds: number };

export type DayStats = { players: number; solvers: number; perfects: number };

export type StateResponse = {
  type: 'state';
  username: string | null;
  isToday: boolean;
  puzzle: Puzzle;
  stats: UserStats | null;
  result: MyResult | null;
  day: DayStats;
};

export type StartResponse = { type: 'start'; ok: true };

export type CompleteRequest = { moves: Dir[] };

export type CompleteResponse = {
  type: 'complete';
  result: MyResult;
  stats: UserStats | null;
  day: DayStats;
  firstSolve: boolean;
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  top: LeaderEntry[];
  me: LeaderEntry | null;
  total: number;
};

export type ShareResponse = {
  type: 'share';
  ok: boolean;
  /** 'user' = posted from the player's account, 'app' = posted by the Tiltrix app account */
  as: 'user' | 'app' | null;
  message: string;
  /** The result text, so the client can offer copy-to-clipboard if posting failed. */
  text: string;
};

export type ErrorResponse = { status: 'error'; message: string };
