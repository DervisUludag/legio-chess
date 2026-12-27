# Friends, invites, a weekly board and the terms step: plan

Status (27 Dec 2026): approved by Derviş through the Command Center; built, not deployed. Deploy order: the Worker and the D1 migration first, then Pages. Prices and limits were checked on 27 Dec 2026; check them again on the live pages before going live.

**Scope change (Derviş, 27 Dec 2026):** no parent-consent or child-account flow. Registration is one required checkbox, "I am 13 or older and I agree to the Terms of Use and Privacy Policy", under a 4-bullet summary. Under-13s play without an account, as before. No age screen, no parent email, no Firebase Anonymous sign-in, no email service.

## What changes for players

- **Without an account:** nothing. Everyone can play, with no age question.
- **Signing in (new):** before the email link is sent, the app shows a 4-bullet summary (what we store, who sees what, the rules, deletion) and one required checkbox: "I am 13 or older and I agree to the Terms of Use and Privacy Policy". The server records the terms version and time when the account is created (`POST /api/me/register`).
- **Existing accounts** (made before this round) keep cloud save. They see the same checkbox once, the next time they open Settings or Friends; friends and the board stay closed until they tick it. A later change of the terms version asks again.
- **With an account:** pick a username once (changeable after 30 days), get a friend code (`LEGIO-7KQ2`) and link (`legiochess.com/?friend=LEGIO-7KQ2`), add friends by code only, see who is online, invite them to a game, and compare the week on a friends-only board.

## Data model (D1 migration `0002_social.sql`)

| Table | Columns | Notes |
|---|---|---|
| `users` (existing) | + `terms_at`, `terms_version` | NULL = an account made before this step. No birth date or age is stored: the checkbox confirms 13+. |
| `profiles` | `user_id` PK, `username`, `username_lc` UNIQUE, `friend_code` UNIQUE, `name_at` | Only after the terms are ticked. `username_lc` makes names unique ignoring case. |
| `friend_requests` | `from_id`, `to_id`, `at`, PK (from, to) | One pending request per pair. Max 20 new requests a day per user. |
| `friendships` | `a`, `b` (a < b), `at`, PK (a, b) | Max 200 friends. |
| `blocks` | `blocker`, `blocked`, `at`, PK | A block also removes the friendship and pending requests both ways. |
| `reports` | `id`, `reporter`, `reported`, `reason`, `note` (≤ 300 chars), `at` | For the CC to read (`wrangler d1 execute`). No automatic action. |
| `invites` | `id`, `from_id`, `to_id`, `room`, `at`, `status` | Expire after 2 minutes. Max 1 pending per friend, 10 an hour per sender. |
| `weekly` | `user_id`, `week`, `xp`, `puzzles`, PK (user, week) | Self-reported: the increase in the saved progress between two saves. |
| `online_results` | `id`, `room`, `week`, `winner_id`, `loser_id`, `draw`, `reason`, `at` | Written by the room Durable Object when a game between two signed-in players ends. |

All tables are keyed by our own `users.id`. The id never leaves the server: friends know each other by **friend code**.

## Worker routes (all under `/api/`, Firebase ID token in `Authorization: Bearer …`)

| Route | Does |
|---|---|
| `GET me/profile` | `{registered, needsTerms, termsVersion, username, friendCode, nameChangeAt}`; creates nothing. |
| `POST me/register` | `{age: "13+", terms: "2026-12-27"}` (the one checkbox): creates the user if needed and records the terms version and time. A brand-new account starts saving only after this; legacy accounts keep saving and tick it once. |
| `POST social/username` | `{name}`: format, filter, reserved names, uniqueness, 30-day cooldown. Creates the friend code on first use. |
| `GET social/friends` | Friends (name, code, online), incoming and outgoing requests, blocked list. |
| `POST social/request` | `{code}`: send a request (or accept at once if they already asked you). |
| `POST social/respond` | `{code, accept}` |
| `POST social/remove` · `block` · `unblock` | `{code}` |
| `POST social/report` | `{code, reason, note?}` |
| `POST social/invite` | `{code}`: friend must be online and not blocking; creates a room with the existing room code, returns `{room, secret, seat}` to the sender and pushes `{t:"invite"}` to the friend. |
| `POST social/invite/answer` | `{id, accept}`: accept returns the room code; the friend joins through the existing `/api/room/<code>/ws` (takes the free seat). |
| `GET social/board` | This week: me and my friends, XP gained, puzzles solved, online wins. |
| `GET social/ws` | WebSocket to the presence hub. |

**Account deletion** (`DELETE me`) also deletes the profile (username, friend code), friend requests, friendships and blocks both ways, invites, reports made by the user and reports about the user, weekly rows, and online results (the opponent's row loses only the link to this user). A daily Cron Trigger (free) deletes invites after 1 day, weekly rows after 12 weeks, results and reports after 1 year.

## Presence and invites

- One Durable Object, `Hub` (SQLite-backed, WebSocket hibernation, Free plan). A signed-in player with a username keeps one WebSocket to it while the app is open.
- `hello {token}` → the hub checks the token, tags the socket with the user id, loads the friend list from D1 (minus blocks either way) and sends `{t:"online", codes:[…]}`; online friends get `{t:"presence", code, on:true}`. On close they get `on:false`.
- Heartbeat: the client sends `ping` every 50 s; the hub answers with `setWebSocketAutoResponse` (no wake-up, no duration billed). A socket with no ping for 2.5 minutes is closed on the next alarm (the alarm only runs while sockets exist).
- The app connects while it is visible and closes the socket after 60 s in the background.
- Invites go through the same socket: `{t:"invite", id, from, name}` → banner "<name> invites you to a game" with Accept / Decline. An offline friend cannot be invited; the app offers the existing share-link flow instead.
- Later, at scale: one hub per group of users (sharded by user id). Not needed at our size.

## Free-plan limits and an estimate

Workers Free: 100,000 requests a day. Durable Objects Free: 100,000 requests a day, 13,000 GB-s duration a day; incoming WebSocket messages count 20:1 as requests. D1 Free: 5 M rows read, 100,000 rows written a day, 5 GB.

Assumption: 300 signed-in players a day, about 40 minutes with the app open each, 10 friends each.

| Cost | Per day |
|---|---|
| Socket connects (≈ 4 per user) | 1,200 requests |
| Heartbeats (48 per user per 40 min, 20:1) | ≈ 720 requests (auto-response: no duration) |
| Presence fan-out and invites | ≈ 3,000 messages out (outgoing messages are not billed as requests) |
| Alarms (one per 2 min while anyone is online) | ≤ 720 requests |
| Social API calls (friends list, board, requests) | ≈ 3,000 requests |
| D1 reads (friend lists, board) | ≈ 60,000 rows |
| D1 writes (weekly rows, results, requests) | ≈ 2,000 rows |

That is under 10 % of every Free limit. The first limit we would reach is DO requests, at roughly 3,000 to 4,000 daily signed-in users.

## Weekly board

- The week runs **Monday 00:00 to Sunday 24:00 UTC**. UTC has no daylight saving and is the same for players everywhere. Phoenix (UTC−7) would also work if Derviş prefers it.
- **XP gained and puzzles solved are self-reported:** the server adds the increase between two cloud saves. The page says so ("XP and puzzles are reported by the app"). Merges that lower a number add nothing.
- **Online wins come from the server.** The room DO records the result when both seats belong to signed-in players. A win counts only against a different account, and at most 3 wins against the same opponent count each week (stops farming). Stored now in `online_results` for a later global board.
- Online seats link to accounts only when the player is signed in: the room `hello` carries an optional token, and the room keeps the user id per seat (never shown to the other player).

## Usernames

- 3 to 20 characters, `A–Z a–z 0–9 _`. Unique ignoring case. Changeable 30 days after the last change.
- Filter: lower-case, leetspeak folded (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s, repeated letters squeezed), underscores removed, then checked against a short EN + TR list of slurs and insults (substring for the strong words, whole word for short ones).
- Reserved names: legio, legiochess, admin, moderator, support, stockfish, decidein3, official, staff, system, the beginner bot names. Short or ambiguous words are matched only as a whole name part, so "Assassin", "Skill", "Grape", "Stamina" and "Picasso" stay allowed.
- The server is the judge; the app checks only the format as you type.

## Age

- Accounts are for **13 and older**, confirmed by the one checkbox. No age or birth date is stored.
- The Terms say that where local law sets a higher age (some EU countries use 14 to 16), the higher age applies.
- Under-13s play the whole app without an account, as before; nothing about them reaches our server. Privacy says we delete an account if we learn it belongs to a child under 13 (hello@legiochess.com).

## Privacy impact

- **New data:** username, friend code, friend links, blocks, reports, invites (open 2 minutes, deleted after 1 day), weekly totals, online results, and the terms version and acceptance time.
- **Who sees what:**
  - Friends see your username, online status and weekly numbers.
  - Nobody else sees anything: no search, no public profiles.
  - Blocked people see nothing and can't invite.
- **No new processors.** No cookies, no third-party analytics: auth stays as now.
- **Retention:**
  - Weekly rows: 12 weeks.
  - Online results: 1 year (for the later global board).
  - Reports: until reviewed, at most 1 year.
  - Invites: deleted after 1 day.
  - Everything goes when the account is deleted.
- `privacy.html` gets these sections; a new `terms.html` holds the rules.

## Phase 3 · Global leaderboard (built 27 Dec 2026)

**Source:** server-verified data only. The room Durable Object writes `online_results` when a game between two signed-in accounts ends. Nothing self-reported (XP, puzzles) is used.

**When a game counts** (`worker/src/global.ts`, `counted = 1`):
- It lasted at least **20 plies** (10 moves each). This stops "resign at move 1" farming.
- It was between two **different accounts**.
- It is among the **first 3 counted games of that pair this week**.
- A counted game moves both ratings and the weekly board. Shorter games stay in `online_results` (friends' board) but count nowhere globally.

**Who appears:**
- Only players who switch on **"Show me on the global board"** (off by default; Friends › Leaderboard › Global).
- **This week:** counted wins, and counted games against at least **2 different players** that week.
- **All time:** at least **5 counted games** against at least **3 different players**.
- The thresholds are Worker vars (`BOARD_MIN_PLIES`, `BOARD_MIN_OPPONENTS_WEEK`, `BOARD_MIN_OPPONENTS_ALL`, `BOARD_MIN_GAMES`); the defaults are in code. The local test lowers the opponent and game minimums to 1, because it has only two players.

**All time = Elo, not raw wins:**
- Raw wins reward volume and farming the same weak friends. A rating rewards beating stronger players and doesn't grow with game count alone.
- The rules: start 1200, K = 40 for a player's first 20 counted games, then 20; draws count half.
- Glicko would add a rating deviation per player. At our size that is more state for little gain; it can replace Elo later from the same results.
- The board shows the rating plus the number of games.

**Tables (D1 migration `0003_global.sql`):**
- `online_results` gains `plies` and `counted`.
- `profiles` gains `global` (opt-in) and `board_ref` (an opaque id, so a board row can be reported without exposing a friend code).
- `ratings` (rating, games, distinct opponents).
- `global_week` (counted wins, games, distinct opponents per week).
- Both new tables are updated as each game ends, so a board request never scans all results.
- The distinct-opponent counts grow when a pair's first counted game ever (or that week) happens. After the 1-year result cleanup, a pair that plays again can add 1 again; that is acceptable.

**API:**
- `GET /api/social/global?board=week|all` returns the top 50 (usernames, value, games, ref), the rules and your own line: shown, eligible, rank even outside the top 50, value, games, opponents.
- `POST /api/social/global/optin {on}`. Opting out clears the cache, so you leave the board at once.
- `POST /api/social/report {ref, reason, note}` reports from a board row; it is stored like other reports. Blocked players are still listed; the board has no invite or add.

**Cache and Free plan:**
- The top 50 of each board is cached for 60 s with the Workers Cache API. That is at most 2 × 1,440 = 2,880 top queries a day, each reading about 50–200 rows through the rank indexes: under 0.6 M of the 5 M daily D1 reads.
- Your own line is per request: one row read plus, if you are shown and eligible, a count of better players (index range). At 1,000 board views a day with 2,000 eligible players, that is at most about 2 M reads in the worst case (everyone at the bottom), typically far less.
- Writes: 4 rows per counted game.

**Retention:**
- Ratings: while the account exists.
- `global_week`: 12 weeks (daily cron).
- Results: 1 year.
- Deletion removes the ratings and global_week rows and unlinks the results.

**Note:** the friends' weekly board still counts every online win between friends (at most 3 per opponent a week, no length rule): it is among friends and for fun. The global rules apply only to the global board.
