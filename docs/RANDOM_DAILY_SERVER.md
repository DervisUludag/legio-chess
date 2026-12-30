# Random Daily opponent: what changes on the server

Branch `feat/random-daily`, design pack 1 (Derviş approved it on 30 Dec 2026). This page lists every change to the Worker and D1, and what a deploy has to do.

## Deploy steps

1. **Migration 0009 on production D1.** Run `wrangler d1 migrations apply legio --remote` before or together with the Worker deploy. It is additive only: new columns with defaults, new tables, new indexes. Nothing is dropped or renamed.
2. **Firebase console:** turn on **Authentication › Sign-in method › Anonymous** (CC asks Derviş at review time). While it is off, "Play as a guest" fails softly: "Guest play isn't available right now. Sign in to play a random opponent." Nothing else depends on it, and members are unaffected.
3. **Deploy the Worker and Pages as usual.** No new secrets and no new vars.
   - `BOARD_MAX_RD` is optional. Its default is 110; local dev sets it to 350.
   - The existing crons (`41 * * * *` and `17 3 * * *`) do all the new periodic work.
4. **Seeding the ratings.** The first hourly cron after the deploy replays every counted `online_results` row through Glicko-2 and writes `meta.glicko_seeded`. The first rated game recorded before that cron triggers the same seeding. After that it is a single cheap read.

## Migration `0009_random_daily.sql`

| Table | Change | Why |
| --- | --- | --- |
| `users` | `guest INTEGER DEFAULT 0`, `last_seen INTEGER` and `random_at INTEGER` | `guest` marks guests. `last_seen` is written for guests only, at most once an hour, for the 30-day clean-up; nothing new is stored for members. `random_at` is when the player accepted the Random Daily notice: members on their first search, guests with the terms. |
| `daily_games` | `rated INTEGER DEFAULT 1` and `random INTEGER DEFAULT 0` | Rated or casual; random = matched by the server. Existing friend games stay rated, as before. |
| `daily_seeks` (new) | `user_id` PK, `rating`, `days`, `rated`, `at`, `nudged`, `ended` | One open search per player. It is never counted or listed to anyone. `ended` means nobody was found in 3 days: the row stays so the app can say so once (Dismiss deletes it, the cron deletes it after 10 days). |
| `ratings` | `rd REAL DEFAULT 350`, `vol REAL DEFAULT 0.06`, `elo REAL` (= the old rating) | Glicko-2. The old Elo value is kept for one release, for comparison. |
| `global_week` | `delta REAL DEFAULT 0` | The rating change this week, shown on the week board. |
| `meta` (new) | `key`, `value` | `glicko_seeded`. |
| `profiles` | `hidden INTEGER DEFAULT 0` | A name hidden by reports. |
| `reports` | `reviewed INTEGER DEFAULT 0`, plus index `(reported, reason)` | For the "3 reporters hide a name" rule. |

## Worker code

### New: `src/glicko.ts`

- Glicko-2 with one game as one rating period. It starts at r 1500, RD 350, σ 0.06, with τ 0.5.
- RD grows back with time away (c² = 323.6 per day, so RD 60 is back to about 250 after six months), and never exceeds 350.
- A player is provisional while they have fewer than 10 rated games or RD > 110.
- Tested against Glickman's worked example in `scripts/glicko-test.mjs`.

### `src/global.ts`

- **`recordGame`:** Glicko-2 replaces Elo K 40/20. A new `rated` flag means a casual Daily game is recorded in `online_results` with `counted = 0` and never moves a rating or a board.
  - The anti-farm rules are unchanged: 20 plies, 3 games per pair per week, different accounts.
  - Each counted game also adds to `global_week.delta`.
- **`seedGlicko`:** the one-time replay described in step 4. A rating row with no replayable game starts again at 1500 / 350.
- **Boards:**
  - Both boards require `users.guest = 0`, so guests are never listed, even when opted in.
  - All time also needs `rd <= BOARD_MAX_RD` (110), so provisional players wait.
  - Rows now carry `rating`, `provisional` and, on the week board, `delta`.
  - A hidden name shows as `Legionary_` plus the last 4 characters of the friend code.
  - `me` gains `guest`, `rating` and `provisional`.

### `src/account.ts`

- **`POST /api/me/register` from an anonymous token:** marks `users.guest = 1` and creates a profile with an automatic name `Legionary_XXXX`. That name uses no 0/O or 1/I/L, and no human can pick a `Legionary…` name. The profile also gets a private friend code. Members register exactly as before.
- **`caller()`:**
  - updates `last_seen` for guests only, at most once an hour;
  - a guest whose token now comes from another provider (an email linked to the same Firebase uid) becomes a member (`guest = 0`), keeping its games and rating.
- **`GET /api/me/profile`** adds `guest`.
- **New guests per network:** at most `GUESTS_PER_IP_DAY` (default 5) new guest registrations a day per `CF-Connecting-IP`. Only a SHA-256 of `day|ip|project` is kept, as a `rate_limits` key; the hourly cron removes it after its day. A refused guest gets `{error, code: 429, guestLimit: true}`, and the app deletes the anonymous Firebase sign-in again and shows the message. Firebase's own limit sits under this: 100 new accounts an hour per IP, 100 million anonymous accounts per project, and no automatic deletion of anonymous accounts (https://firebase.google.com/docs/auth/limits). Our nightly clean-up removes our guest rows. A Firebase anonymous account that never registers with us holds no data of ours.
- **`cleanGuests(before)`** runs in the nightly cron:
  - It deletes guests idle for more than 30 days, up to 200 a night.
  - Their running games end first as an unrated draw, reason `abandoned`.
  - The guest's side of each game points to `'gone'`, so the other player keeps the game on their list, as "A former player", for the usual 30 days.
- **`deleteUser`** also removes `daily_seeks`.

### `src/daily.ts`

- **`POST /api/daily/seek {days: 1|2|3, rated, accept?}`:** starts or updates your search and tries to match it at once. The answer is `{game}` or `{seek}`.
  - The feature is opt-in. A member's first search without `accept: true` gets `{error, code: 428, needsAccept: true}`, and the app then shows the one-time notice: "New: random opponents and a public rating", what the opponent sees, a link to the privacy page, and a checkbox. Accepting stores `users.random_at`. `TERMS_VERSION` is not bumped (CC, 30 Dec 2026).
  - It respects the 5-active-games limit.
  - The answer never includes a count or an online number.
- **`POST /api/daily/seek/cancel`.**
- **`GET /api/daily`** adds `seek` (yours only: `days`, `rated`, `at`), `guest` and `randomOk`. Games carry `rated`, `random` and `card` (the opponent's rating, provisional flag, rated games, join time, guest flag).
  - For random games `opp.code` is `""`, so a stranger never gets your friend code.
- **`matchSeeks`** runs on a new search and every hour. It goes oldest first. Two searches match when all of these hold:
  - the same rated/casual setting;
  - ratings within ±150, widened by 100 for every 6 h the older search has waited;
  - neither player blocked the other;
  - they were not each other's last random opponent;
  - they have no active game together;
  - both have room for another game.
- **How a match is made:**
  - The closest rating wins.
  - The game uses the older search's days.
  - White goes to whoever has had White less often.
  - Both searches are claimed with `DELETE … RETURNING` before the game is created, so a parallel matcher can't pair one search twice.
  - Both players get a push and a socket nudge.
- **Cron:**
  - At 24 h the waiting player gets one note: "Still looking. Want a ladder bot game meanwhile?"
  - At 72 h the search ends, as the app promises ("If nobody is found in 3 days, the search ends and we tell you"): a push "Search ended: nobody was found in 3 days" plus a socket nudge, and `GET /api/daily` returns `seekEnded: true` until Dismiss, so the player is told even with notifications off.
- **App copy:** "We'll tell you as soon as someone is matched." There is no claim about how long matching takes.
- **`POST /api/daily/<id>/block`** (any state):
  - adds a block and removes a friendship;
  - a running game ends as `blocked` and does not count;
  - blocked players are never matched.
- **`POST /api/daily/<id>/report {reason: name|cheating|other, note}`** stores the report. The limit is 10 reports a day per reporter.
- **`afterReport`:** three different reporters of `offensive name`, not yet reviewed, set `profiles.hidden = 1`. The friend-code and global-board report routes in `social.ts` call it too.
  - A guest's report is always stored, but it counts toward the three only if that guest has a **finished** game (`status = 'over'`) against the reported player. Pairing alone is not enough. This stops one person from making three guests to hide a name.
- **Rematch** is not offered for random games: it needs friends.

### `src/names.ts`

- `legionary` is reserved, and so is any name starting `legionar…`.
- New `guestName()`.

### `src/index.ts`

- **Hourly:** `seedGlicko` (a no-op after the first run), then `dailyCron`, which now includes matching, the 24 h note and the 72 h end.
- **Nightly (`17 3 * * *`):** also `cleanGuests(now − 30 days)`.

## App

- **Friends:** a Random Daily panel. Signed out, it is shown above the sign-in prompt and plays as a guest; signed in, it is shown above Daily games.
  - **The sheet:** 1, 2 or 3 days; Rated (default on); for guests, the 13+ and terms box.
  - **While waiting:** "Looking for your opponent", the notification toggle, and Cancel. After 24 h a ladder bot is offered.
- **Daily game, random games only:** the opponent card (rating with "?" while provisional, games, joined, guest), Block and Report sheets. "rated" or "casual" shows in the meta line.
- **Settings for a guest:** "Playing as a guest: Legionary_XXXX", the account form, which links the email to the same account (`linkWithCredential`), and "Leave guest play".
- **Drawer and TopBar** say "Guest" instead of "Signed in as".
- **Global board:** the week rows show rating, "?" and the weekly change. A guest's own line explains that guests aren't listed. The footer text now says Glicko-2.
- **`public/privacy.html`:** a new "Random Daily opponent and guest play" section covering what is stored, what the opponent sees, guest sign-in, the 30-day clean-up, block and report, and the legal basis. The global board text covers rated Daily games, Glicko-2 and no guests. Last updated: 30 Dec 2026.
  - No trackers and no cookies were added.
  - `TERMS_VERSION` is unchanged (CC's call): Random Daily is opt-in, and members accept its notice at the first search. Nothing new is collected from members who never opt in. Glicko-2 adds `rd`, `vol` and a weekly `delta` to the rating the boards already kept, for counted online games, as before.

## Reviewing reports (CC)

There is no public endpoint for this. CC runs `scripts/reports.mjs` from the app repo, through `wrangler d1 execute --remote`, so it needs the usual Cloudflare login (`.env.cloudflare`).

```
node scripts/reports.mjs list            # open reports, newest first (add --all to include reviewed ones)
node scripts/reports.mjs review <id> clear
node scripts/reports.mjs review <id> keep
```

- **`list`** shows, for each report:
  - its id and time;
  - the reason;
  - the reported player's name and friend code, and `[hidden]` if the name is hidden;
  - the reporter, and for a guest whether they finished a game with the player (`not counted` if not);
  - the note.
- **`review <id> clear`:** the name is fine. Every open name report on that player is marked reviewed, and the name shows again.
- **`review <id> keep`:** the name goes. It becomes `Legionary_` plus the last 4 characters of the friend code, permanently. The 30-day name cooldown starts again, the name reports are marked reviewed, and nothing stays hidden.
- **Other reasons** (cheating, insults, other): `keep` and `clear` only mark that report reviewed.
- **Timing:** the global board caches its top 50 for 60 s, so a change shows there within a minute.
- **Testing:** `--local` runs the same script against the dev D1. `random-daily-api` uses it that way.
