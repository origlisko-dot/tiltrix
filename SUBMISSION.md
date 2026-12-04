# Devpost submission draft — Tiltrix

**Project name:** Tiltrix
**Tagline:** Tilt the board. Sink every puck. One fresh sliding puzzle every day, inside a Reddit post.

## Description
Tiltrix is a bite-sized daily puzzle built with Devvit Web. Every day at 00:00 UTC there's one new 6×6 board, and everyone on Reddit gets the same one: stone blocks, two or three colored pucks, and a matching hole for each color.

You don't move pucks one at a time. You tilt the whole board. Every puck slides at once until it hits a block, the edge, or another puck. A puck that rolls over its own hole drops in. So the puzzle is about using pucks as stoppers for each other: park the teal one against the wall so the coral one stops in exactly the right spot.

- **Daily and fair:** the board is generated from the date with a seeded generator, and a built-in solver computes the par (the fewest possible tilts). Every board is guaranteed solvable. Difficulty follows the week: Easy Mon–Tue, Medium Wed–Thu, Hard Fri–Sun.
- **1–3 minute sessions:** swipe on mobile, or use arrow keys/WASD or the on-screen pad. Undo and reset are always there.
- **Competitive but friendly:** stars against par, plus a per-day leaderboard ranked by fewest tilts, then time. The server replays your moves to verify every score, so the leaderboard can't be faked.
- **Reddit-native:** a new post appears automatically each day. One opt-in tap shares your result as a comment (stars, tilts vs par, time, streak, no spoilers), so each day's thread becomes a scoreboard and discussion. Daily streaks give people a reason to come back tomorrow.
- **Custom first screen:** the feed card previews today's actual board, with par, difficulty, solve count and your streak.
- **Archive:** older daily posts stay playable, with separate leaderboards.

Built with Devvit Web 0.15, React, Hono and Redis (sorted-set leaderboards, streaks, daily stats). One shared TypeScript engine powers both client animation and server verification.

## Links
- App listing: https://developers.reddit.com/apps/tiltrixi
- Demo subreddit: https://www.reddit.com/r/tiltrixi_dev/?playtest=tiltrixi
- Demo post: https://www.reddit.com/r/tiltrixi_dev/comments/1ycxrc4/?playtest=tiltrixi
- Demo video (26 s, file in repo): https://github.com/origlisko-dot/tiltrix/blob/main/assets/demo-video.mp4  (upload to YouTube/Vimeo as unlisted/public and use that URL on Devpost)
- Repo: https://github.com/origlisko-dot/tiltrix
- Icon: assets/icon.png (1024x1024); catalog/feature images: assets/catalog/ (1920x1080, 1280x720); screenshots: assets/screenshots/

## Testing instructions
Open the demo post and tap "Play today's puzzle". Swipe (or press the arrow keys) to tilt. Sink every puck into its matching hole. After solving, try "Leaderboard", "Share result as comment" and "Practice".


## Notes for the form
- Built for the Game of the Day Hackathon. Original game and code; not published for App Review.
- The video was recorded on a local build using one player's real solve (no invented leaderboard numbers) on a future board, so it doesn't spoil any upcoming daily puzzle during judging.
- Permissions: Redis, and Reddit API `asUser: SUBMIT_COMMENT` (opt-in share button only).

## Checklist for Ori (do these by 9 Dec 2026 04:00 Israel time)
1. **Make r/tiltrixi_dev visible to judges.** It is currently *private* (2 members). In the sub's mod tools, Community settings, set it to Public (or Restricted). Otherwise judges can't open the demo post.
2. Keep `npm run dev` (playtest) running until judging if the app stays unpublished; the playtest build is what the demo post runs. If it stops, the post may stop working. Check the app at https://developers.reddit.com/apps/tiltrixi and the post link above.
3. Open the demo post, sign in, solve the puzzle and press "Share result as comment". Check the toast and that the comment appears under the stickied comment. If Reddit shows a permission prompt, accept it.
4. Upload `assets/demo-video.mp4` (26 s) to YouTube or Vimeo (public/unlisted) and copy the URL.
5. In the Developer Portal (https://developers.reddit.com/apps/tiltrixi), add the app description/screenshots if offered; the 1024x1024 icon is wired via `devvit.json` (`marketingAssets.icon`) and takes effect on upload. Use `assets/catalog/catalog-1920x1080.png` wherever a banner/feature image is accepted (size not documented, so use whichever fits).
6. On Devpost, create the submission: paste the Description above, add the app link, demo post link, repo link and video URL, attach screenshots from `assets/screenshots/`.
7. Do NOT run `devvit publish`; the task says not to submit for App Review.
8. Submit on Devpost before the deadline (8 Dec 2026, 6 pm PST = 9 Dec 04:00 Israel time).
