# "Save my progress" (email link): setup before going live

The code is built and tested locally against the Firebase Auth emulator (`npm run test:cloud`). It stays hidden until the four `VITE_FIREBASE_*` values are in the production build, so a deploy without them changes nothing.

Sign-in methods (28 Dec 2026): **email + password first**, the **email link** second. The link alone was not enough: on an iOS home-screen app (PWA) the link opens in Safari, which has separate storage, so the app itself never got signed in; a password sign-in stays inside the app (and the iOS keychain fills it, thanks to `autocomplete="current-password"` / `"new-password"`). Firebase handles the password (hashing, its own rate limits) and the reset email (`sendPasswordResetEmail`); the new password is set on Firebase's page in the browser. A link-made account can add a password in Settings › Set a password (`updatePassword`, after a recent sign-in). Same email = same account. Error messages stay generic ("Wrong email or password") so the app never reveals whether an address has an account. Both providers must stay enabled in Firebase › Authentication › Sign-in method (Email/Password with "Email link" on).

## 1. Firebase console (Derviş, project "Legio Chess", Spark plan, no billing)

1. Open console.firebase.google.com and choose **Legio Chess**.
2. **Build › Authentication › Get started.**
3. **Sign-in method** tab › **Add new provider › Email/Password**.
   - Turn on **Email/Password**. Firebase needs it on for links to work; the app never asks for a password.
   - Turn on **Email link (passwordless sign-in)**.
   - **Save**.
4. **Authentication › Settings › Authorized domains › Add domain**: `legiochess.com`. `localhost` and `<project-id>.firebaseapp.com` are already listed; leave them.
5. **Authentication › Settings › User actions**: leave **Enable create (sign-up)** on, and keep **Email enumeration protection** on (the default).
6. **Project settings** (gear icon) **› General**:
   - **Public-facing name**: `Legio Chess`. It appears in the sign-in email.
   - **Support email**: the address that should appear as the sender's contact.
7. **Project settings › General › Your apps › Add app › Web (</>)**:
   - Nickname: `Legio Chess web`.
   - Do **not** tick Firebase Hosting.
   - Click **Register app**.
   - Copy these four values from `firebaseConfig` (they are public, not secrets): `apiKey`, `authDomain`, `projectId`, `appId`.
8. Optional hardening (Google Cloud console › APIs & Services › **Credentials**). Open the "Browser key (auto created by Firebase)":
   - Application restrictions: **Websites**, with `https://legiochess.com/*`, `http://localhost:5173/*` and `http://localhost:4173/*`.
   - API restrictions: **Identity Toolkit API** and **Token Service API**.

The sign-in email comes from `noreply@<project-id>.firebaseapp.com`. Sending from our own domain (better deliverability) is a later step that needs DNS records.

## 2. Cloudflare (the Command Center)

1. **Token:** add **Account › D1 › Edit** to the Worker token. The token already has Account › Workers Scripts › Edit and Zone › Workers Routes › Edit.
2. **Create the database** "legio": `cd worker && npx wrangler d1 create legio`, or in the dashboard: Storage & Databases › D1 › Create, name `legio`.
3. Paste its **database_id** and the Firebase **projectId** into `worker/wrangler.jsonc`. Both are placeholders now (`PASTE-…`), so a deploy before this step fails safely: the Worker answers 401 to every /api/me call while the project id is a placeholder.
4. **Tables:** `cd worker && npx wrangler d1 migrations apply legio --remote`.
5. **Worker:** `cd worker && npx wrangler deploy`. The rooms keep working: same Worker, same Durable Object, one more route branch.
6. **App config:** `.env.production` is committed with the four public values (26 Dec 2026). The app shows "Save my progress" only once `/api/me/progress` answers 401 (the D1-backed Worker is live), so a Pages deploy before step 5 changes nothing.
   ```
   VITE_FIREBASE_API_KEY=…
   VITE_FIREBASE_AUTH_DOMAIN=…
   VITE_FIREBASE_PROJECT_ID=…
   VITE_FIREBASE_APP_ID=…
   ```
7. **Privacy page:** replace `CONTACT-EMAIL` (twice) in `public/privacy.html` with the contact address Derviş chooses, before the Pages deploy.

## 3. Check after deploy

- Settings shows **Save my progress** at the top.
- Send a link to a test address, open it on the same phone: "Signed in as …", then "Saved to your account · hh:mm".
- Open a second link on another device. It should ask for the address, and after signing in it should show the same rank.
- Delete the test account: "Your account and its saved progress are deleted."

## Local test (no accounts needed)

```
npx firebase-tools emulators:start --only auth --project demo-legio   # port 9099, no Java needed
npm run rooms:auth                                                     # Worker + local D1, accepts emulator tokens
npm run build:emulator && npm run preview:emulator          # dist-emulator/, never the production dist/
npm run test:cloud
```
