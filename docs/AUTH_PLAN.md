# Optional sign-in and cloud save: plan (not built)

Status (26 Dec 2026): **step 1 built, email link only** (Google later, Apple with the iOS app, no SMS). Setup and go-live steps: `AUTH_SETUP.md`. Sign-in stays **optional**. Without it, everything works as it does today: progress lives in the browser, and "Back up my progress" moves it by code. Prices below were checked on 26 Dec 2026. Check them again on the live pages before building, because providers change them without notice.

## What sign-in is for

It has one job: the same progress (XP and rank, lamps, stitches, solved puzzles) on every device, and a way back after the browser data is cleared. No profiles, friends lists or public names in this step.

## Two possible stacks

| | **A. Firebase Auth (Spark, free) + our Cloudflare Worker + D1** | **B. All Cloudflare: our own OAuth in the Worker + D1** |
|---|---|---|
| Google sign-in | Free (a ready SDK and pop-up) | Free, but we write the OAuth/OIDC flow and session cookies ourselves |
| Email link ("magic link") | Free: Firebase sends the email | Needs an email sender; Cloudflare's own email only reaches verified addresses. E.g. Resend's free tier (about 3,000 a month, 100 a day). |
| Sign in with Apple | Supported (see costs) | Supported, more code (key rotation, private relay email) |
| Phone (SMS) | Supported, needs the **Blaze** pay-as-you-go plan | Needs an SMS provider (Twilio and others) and our own anti-abuse checks |
| Free limit | Spark: **3,000 daily active users** for most providers (Blaze: 50,000 monthly active users free) | Workers Free 100,000 requests a day; D1 Free 5 M rows read and 100 k rows written a day, 5 GB |
| Our code | Small: verify the Firebase ID token (a JWT) in the Worker | Larger: OAuth, state and PKCE, sessions, email templates, rate limits |
| Lock-in | Identity at Google; the data stays ours in D1 | None |

**Recommendation: A.** Firebase handles only *who you are* (free, little code, Google and email link out of the box). The progress itself stays in our own Cloudflare D1, next to the rooms Worker that already exists. We can move to B later without losing data, because D1 keys users by our own `user_id`, with the Firebase `uid` as one linked login.

## What is free and what costs money

| Method | Cost | Notes |
|---|---|---|
| Google | 0 $ | A Google Cloud OAuth consent screen with a privacy-policy URL and a verified domain (legiochess.com). |
| Email link | 0 $ (Firebase sends it) | Sending is subject to Firebase's daily email quotas; fine at our size. |
| **Sign in with Apple** | **Apple Developer Program: 99 $ a year** | The same account is also needed for the App Store (see `STORE_PLAN.md`), so it is one cost for both. Needs the Services ID, key and private relay email set up. On account deletion we must revoke Apple's tokens (Apple REST API). |
| **Phone / SMS** | **Paid per SMS**, and the Firebase project must be on Blaze (billing on) | Firebase / Identity Platform list prices (to re-check): **USA about 0.01 $ per SMS**, **Turkey about 0.03 $ per SMS**. The first 10 SMS a day are free. Twilio for comparison: Turkey about 0.0305 $ per SMS, plus Verify fees if used. |

**SMS fraud risk ("SMS pumping").** Bots request codes to premium-rate numbers, and we pay for every message. If we ever offer phone sign-in, these are required:

- an allow-list of countries (only TR and US at first);
- Firebase App Check (reCAPTCHA Enterprise or Play Integrity / App Attest);
- a daily SMS budget alert and a hard cap in Google Cloud billing;
- rate limits per number and per IP.

Because of the cost and this risk, phone sign-in comes **last**, and only if users ask for it.

**Apple rule to note (verify against the current App Review Guidelines before submitting):** an iOS app that offers a third-party login such as Google must also offer an equivalent privacy-friendly option (guideline 4.8). Sign in with Apple is the usual way to meet it. The web app has no such rule, so the web can start with Google and email link, and Apple sign-in arrives with the iOS app.

## Cloud-save data model (D1)

```sql
CREATE TABLE users (
  id          TEXT PRIMARY KEY,          -- our own id (random)
  created_at  INTEGER NOT NULL,
  deleted_at  INTEGER                    -- set while a deletion is processed
);
CREATE TABLE logins (
  provider    TEXT NOT NULL,             -- 'firebase' (google / email / apple / phone inside)
  subject     TEXT NOT NULL,             -- Firebase uid
  user_id     TEXT NOT NULL REFERENCES users(id),
  PRIMARY KEY (provider, subject)
);
CREATE TABLE progress (
  user_id     TEXT PRIMARY KEY REFERENCES users(id),
  data        TEXT NOT NULL,             -- the same JSON as the backup code (xp, xpLog[5], lamps, stitches, puzzles), ≤ 32 KB
  version     INTEGER NOT NULL,          -- +1 on every save (optimistic concurrency)
  updated_at  INTEGER NOT NULL
);
```

- **API** (inside the existing Worker): `GET /api/me/progress`, `PUT /api/me/progress` (with `version`), `DELETE /api/me`. Every request carries the Firebase ID token, which the Worker verifies against Google's public keys (no secret on the server).
- **Sync:** after sign-in, the device and the cloud copy are **merged**, so nothing is lost:
  - XP: the higher value;
  - stitches and solved puzzles: the union;
  - lamps: the union of lit days, and on the same day the better lamp (gold > bronze > grey).
  After that, the app saves a few seconds after each change. Signing out leaves the device copy in place.
- **Size:** about 2–10 KB per user. 10,000 users ≈ 100 MB, well inside D1 Free.

## Privacy policy and account deletion

- **A privacy page at legiochess.com/privacy** is needed before any sign-in. Google's OAuth consent screen and both app stores require it. It covers:
  - what we store: our user id, the login provider and its user id, the email if the provider gives one, and the progress JSON;
  - why: to sync progress;
  - processors: Google Firebase (identity) and Cloudflare (hosting, D1, game rooms, anonymous Web Analytics);
  - retention: until the user deletes the account;
  - game rooms: deleted 24 h after the last move;
  - contact details;
  - the user's rights under GDPR (EU) and KVKK (Turkey's data-protection law).
- **"Delete my account" inside the app** (required by Apple guideline 5.1.1(v) for any app that lets users create an account; Google Play has a similar rule and also asks for a web deletion link). One tap, confirmed, then:
  1. D1 rows are deleted;
  2. the Firebase user is deleted (client SDK after a recent sign-in, or the Firebase Admin REST API);
  3. Apple tokens are revoked if Apple was used.
  The device copy stays unless the user also clears it.
- **No ads and no tracking SDKs.** Firebase Analytics stays off; only Firebase Auth is used.

## Effort

| Part | Estimate |
|---|---|
| Firebase project, Google and email link, sign-in sheet in the drawer and Settings | 1 day |
| Worker: token check, D1 schema, progress GET/PUT/DELETE, merge, rate limits | 1–1.5 days |
| App: sync engine, offline queue, conflict handling, "Delete my account" | 1–1.5 days |
| Privacy page, OAuth consent screen and domain verification, tests (2 browsers) | 0.5–1 day |
| Later: Sign in with Apple (with the iOS app) | 0.5–1 day after the 99 $ account |
| Later, only if asked: phone sign-in (Blaze, App Check, country allow-list, budget cap) | 1 day plus ongoing SMS costs |
| **First release (Google + email link + cloud save + deletion)** | **about 3.5–5 days, 0 $** |

## Recommended order

1. Privacy page, Google sign-in, email link and cloud save with merge, plus "Delete my account". Cost **0 $** (Firebase Spark, Workers Free, D1 Free).
2. Sign in with Apple, together with the iOS App Store release, under the same 99 $ a year Apple account.
3. Phone sign-in only if there is real demand, with Blaze, billing caps and anti-fraud checks; at about 0.03 $ per SMS for Turkey and 0.01 $ for the US.

## Needs from Derviş before building

- A Firebase project in his Google account (Spark plan, no billing). I can then add the web config, which is public and not a secret.
- A Cloudflare D1 database ("legio") and a token that can deploy the Worker with a D1 binding: Account › D1 › Edit, in addition to the Workers permissions listed for the rooms Worker.
- An OK on the privacy-page text, which I will draft.
