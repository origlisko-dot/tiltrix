# Tiltrix — working notes

## Concept
Daily sliding/tilt puzzle. Tilting the board slides every puck at once until it's blocked; each puck must drop into its matching colored hole. Same seeded board for everyone each UTC day, solver-computed par, stars, server-verified leaderboard, streaks, opt-in share-as-comment.

Target: Reddit "Game of the Day" Hackathon (Devpost). Deadline **Tue 8 Dec 2026 18:00 PST = Wed 9 Dec 2026 04:00 Asia/Jerusalem**.

## Status (4 Dec 2026)
- [x] Engine (`src/shared/puzzle.ts`): seeded generator, tilt, BFS par, replay. Unit tests pass (`npm run test:unit`).
- [x] Server: /api/state, /api/start, /api/complete (replay-verified), /api/leaderboard, /api/share; daily post via install trigger + cron 00:02 UTC + mod menu.
- [x] Client: splash (inline, custom first screen with today's board preview) + expanded game (swipe/keys/pad, undo/reset, animations, intro, result card, leaderboard, practice).
- [x] Typecheck, lint, build all pass. Checked visually with a local mock (`/workspace/tiltrix-preview`, screenshots in `shots/`).
- [ ] **BLOCKED: app not registered yet.** New Devvit apps can only be created through the web wizard at developers.reddit.com/new (the CLI `init` needs a code from the wizard; `playtest`/`upload` refuse unknown slugs). Ori must create the app named `tiltrix` while logged in as u/Junior-Chocolate3997 and paste the resulting `npm create devvit@latest <CODE>` code (or just the code) back. With the code: run `npx devvit init <CODE>` *inside* /workspace/tiltrix (it keeps the code and only links the name), then `npm run dev`.
- [ ] Playtest on Reddit (real Redis/auth, mobile + desktop), fix anything found.
- [ ] Not published for App Review (the hackathon asks not to publish).

## Remaining TODOs
- Playtest on a real phone (iOS/Android Reddit app): swipe feel, inline splash height in the feed.
- Confirm `runAs: 'USER'` comment works for the owner in playtest (unapproved apps post as the app account for other users).
- App icon + catalog assets in the Developer Portal (icon draft: `assets/icon.png`).
- Optional polish: sound/haptics, a "how many tilts the community averaged" stat, flair for streaks, Daily Games / Direct Launch expanded-mode support.

## Hackathon submission checklist (Devpost form)
- [ ] Ori: Devpost account + "Join Hackathon" on https://redditgameofday2026.devpost.com/
- [ ] App listing link: https://developers.reddit.com/apps/tiltrix (exists after the first upload/playtest)
- [ ] Demo: a **public** test subreddit with fewer than 200 members + a link to a post running the game (or install https://developers.reddit.com/apps/devvit-dev-bot so admins can join)
- [ ] Text description (draft in SUBMISSION.md)
- [ ] README.md in repo root (done)
- [ ] Optional: demo video under 1 min, public on YouTube/Vimeo
- [ ] Optional: public repo link (GitHub origlisko-dot)
- [ ] Optional: developer feedback survey (Best Feedback prize)
- [ ] Submit before 9 Dec 04:00 Asia/Jerusalem
