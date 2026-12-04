# Tiltrix

**Tilt the board. Sink every puck.** A bite-sized daily sliding puzzle that lives inside a Reddit post.

![Tiltrix feed card](assets/screenshots/splash-feed.png)

![Tiltrix gameplay](assets/screenshots/game-start.png) ![Tiltrix result](assets/screenshots/game-done.png)

Demo video (local build, single-player data, spoiler-free future board): [`assets/demo-video.mp4`](assets/demo-video.mp4)

## What it is

Every day at 00:00 UTC there is one new Tiltrix board, and everyone on Reddit gets the same one. The board is a 6×6 tray with stone blocks, two or three colored pucks, and a hole for each color.

- **Tilt** the whole board up, down, left or right (swipe, arrow keys/WASD, or the on-screen pad).
- **Every** puck slides at the same time until it hits a block, the edge, or another puck.
- A puck that rolls over **its own colored hole** drops in. Pucks roll straight over holes of other colors.
- Sink every puck to win. Each puzzle has a **par**: the fewest tilts needed, computed by a solver, so every day is guaranteed solvable.

A round takes 1–3 minutes. Most of the fun is in using pucks as stoppers for each other.

### Daily loop

- **Difficulty follows the week:** Mon/Tue *Easy* (2 pucks), Wed/Thu *Medium* (3 pucks), Fri–Sun *Hard* (3 pucks, longer par).
- **Stars:** 3★ at par, 2★ within par+3, 1★ otherwise.
- **Leaderboard:** each day's board is ranked by fewest tilts, then fastest time. Only your first solve counts. The timer starts on your first tilt.
- **Streaks:** solve today's puzzle on consecutive days to grow your 🔥 streak.
- **Share:** with one tap you can post your result (stars, tilts vs par, time, streak) as a reply to the stickied "share your result" comment on the day's post. It asks for Reddit's permission to comment as you; if that isn't granted it falls back to a comment from the app account naming you, and if even that fails it copies the text to your clipboard. It never posts without that tap, and it never reveals the solution.
- **Practice:** after solving you can replay the board as often as you like. Practice runs don't affect scores.
- Undo and Reset are always available.

## For moderators

1. Install the app on your subreddit. A post with today's puzzle is created automatically.
2. A new daily post is created automatically at 00:02 UTC every day (scheduler task `daily-post`).
3. To create a post manually, use the subreddit menu item **"Tiltrix: post today's puzzle"**.
4. Old posts stay playable as an archive of that day's board. Their leaderboards stay separate, and solving them doesn't change streaks.

There's nothing to configure.

## Fair play

The server generates the puzzle (deterministically from the date) and keeps it in Redis. When you finish, your client sends the list of moves. The server replays them with the same engine and records the score only if they actually solve the board. The tilt count and time are worked out on the server.

## Tech

- Devvit Web 0.15 (interactive post): `splash.html` is the inline feed view, `game.html` is the expanded game.
- React 19 + Vite on the client. Hono server; Redis for puzzles, leaderboards (sorted sets), streaks and stats.
- `src/shared/puzzle.ts`: the seeded generator, tilt mechanics, BFS solver (par) and move replay. Client and server share it.

## Development

```bash
npm install
npm run dev          # playtest on your dev subreddit
npm run test:types && npm run lint
npm run test:unit    # engine tests (determinism, solvability, replay)
npm run build
```

Permissions used: `redis`, Reddit API with `asUser: SUBMIT_COMMENT` (the opt-in "share result as comment" button only).
