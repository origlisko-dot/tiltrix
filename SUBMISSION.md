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

## Links (fill in)
- App listing: https://developers.reddit.com/apps/tiltrixi
- Demo subreddit: https://www.reddit.com/r/tiltrixi_dev/?playtest=tiltrixi
- Demo post: https://www.reddit.com/r/tiltrixi_dev/comments/1ycxrc4/?playtest=tiltrixi
- Video (optional, under 1 min, public YouTube/Vimeo): <url>
- Repo (optional): https://github.com/origlisko-dot/tiltrix

## Testing instructions
Open the demo post and tap "Play today's puzzle". Swipe (or press the arrow keys) to tilt. Sink every puck into its matching hole. After solving, try "Leaderboard", "Share result as comment" and "Practice".
