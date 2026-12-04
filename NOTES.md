# Tiltrix — working notes

## Concept
Daily sliding/tilt puzzle. Tilting the board slides every puck at once until it's blocked; each puck must drop into its matching colored hole. Same seeded board for everyone each UTC day, solver-computed par, stars, server-verified leaderboard, streaks, opt-in share-as-comment.

Target: Reddit "Game of the Day" Hackathon (Devpost). Deadline **Tue 8 Dec 2026 18:00 PST = Wed 9 Dec 2026 04:00 Asia/Jerusalem**.

## Status (4 Dec 2026, 22:13 Asia/Jerusalem)
- Registered app slug is **`tiltrixi`** (display name remains Tiltrix). Linked with `npx devvit init --force <CODE>` inside `/workspace/tiltrix`; game code was kept.
- [x] Engine, server, client, typecheck/lint/build, local mock screenshots (unchanged).
- [x] Playtest running: `npm run dev` logged to `/workspace/tiltrix-logs/dev.log`.
- [x] Installed on r/tiltrixi_dev as **v0.0.1.6**.
- [x] Playtest URL: https://www.reddit.com/r/tiltrixi_dev/?playtest=tiltrixi
- [x] Daily post created on first install and confirmed on later upgrades (idempotent): https://www.reddit.com/r/tiltrixi_dev/comments/1ycxrc4/?playtest=tiltrixi  (post id `t3_1ycxrc4`, day 2026-12-04). Cron `daily-post` is scheduled.
- [ ] Human playtest still needed (this box cannot open a signed-in Reddit session): play on mobile + desktop, share-as-comment, leaderboard, swipe.
- [ ] Not published for App Review (the hackathon asks not to publish).

## Remaining TODOs
- Playtest on a real phone (iOS/Android Reddit app): swipe feel, inline splash height in the feed.
- Confirm `runAs: 'USER'` comment works for the owner in playtest (unapproved apps post as the app account for other users).
- App icon + catalog assets in the Developer Portal (icon draft: `assets/icon.png`).
- Optional polish: sound/haptics, a "how many tilts the community averaged" stat, flair for streaks, Daily Games / Direct Launch expanded-mode support.

## Hackathon submission checklist (Devpost form)
- [ ] Ori: Devpost account + "Join Hackathon" on https://redditgameofday2026.devpost.com/
- [ ] App listing link: https://developers.reddit.com/apps/tiltrixi (exists after the first upload/playtest)
- [ ] Demo: a **public** test subreddit with fewer than 200 members + a link to a post running the game (or install https://developers.reddit.com/apps/devvit-dev-bot so admins can join)
- [ ] Text description (draft in SUBMISSION.md)
- [ ] README.md in repo root (done)
- [ ] Optional: demo video under 1 min, public on YouTube/Vimeo
- [ ] Optional: public repo link (GitHub origlisko-dot)
- [ ] Optional: developer feedback survey (Best Feedback prize)
- [ ] Submit before 9 Dec 04:00 Asia/Jerusalem
