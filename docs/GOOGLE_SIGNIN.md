# Sign in with Google

"Continue with Google" sits next to the email and password forms: Settings › Save my progress (Sign in and Create
account), the Friends sign-in card, and the Random Daily guest sheet. Email and password stay as they are.

## How it works

- **Signed out:** Google signs in through Firebase Authentication. A new account then gets the usual terms step
  (13+ and the terms), or skips it when the terms box was already ticked on that screen (Create account, guest
  sheet). The username and avatar are the player's own picks. Google's name and photo are not used.
- **A guest:** Google is linked to the guest's Firebase account (`linkWithPopup` / `linkWithRedirect`), so the
  Firebase uid stays the same. The guest keeps its games, rating and name, and becomes a member on its next call
  (`users.guest = 0`, worker `caller()`).
- **A member with email + password:** Settings › "Add Google sign-in" links Google to the same account
  (`linkWithPopup` / `linkWithRedirect`). After that, either way of signing in opens the same account. If that
  Google account already has its own Legio account, it is refused with a plain message; nothing is merged.
  - **Same address, nothing to do:** Firebase's default "Link accounts that use the same email" already joins a Google
    sign-in with the same Gmail address to the account.
  - **Unverified email:** Google is a trusted provider, so Firebase removes the old password of an account whose
    email was never verified. The account and its progress stay; the player can set a password again in Settings.
- **A guest whose Google account already has a Legio account** (`auth/credential-already-in-use` or
  `auth/email-already-in-use`):
  1. Nothing changes until the player answers. The question (`GoogleSwitch`) names the Google email and the guest
     name, and says games can't be moved.
  2. "Stay a guest" changes nothing.
  3. "Sign in to that account" calls `POST /api/me/guest/leave`. Running games end as unrated draws
     ("abandoned"); opponents keep them on their lists. Every row of the guest is removed (`removeGuest`, the same
     path the nightly clean-up takes), and the Firebase guest is deleted.
  4. Then the Google account signs in.
  - Nothing is merged.
- **Popup or redirect:**
  - Android and desktop use a popup. If the browser blocks it, the app falls back to a redirect.
  - iPhone and iPad (Safari, any iOS browser) and any home-screen app (`display-mode: standalone`) always use a
    redirect.
  - The result is read once on the way back (`initCloud`, `getRedirectResult`).
- **Our own domain serves Firebase's helper.** This follows Firebase's best practices for `signInWithRedirect`,
  option 3: proxy `/__/auth/*` to `<project>.firebaseapp.com`.
  - The proxy is `functions/__/[[path]].js`, a Pages Function. `scripts/deploy.mjs` copies `functions/` into the
    upload. It sets `FIREBASE_AUTH_HOST` from `VITE_FIREBASE_AUTH_DOMAIN` in `.env.production`, which therefore
    stays `<project>.firebaseapp.com`.
  - On legiochess.com the app uses `legiochess.com` itself as authDomain (`SELF_AUTH_HOSTS` in `src/lib/cloud.ts`).
    So Google redirects back to `https://legiochess.com/__/auth/handler`, the same site as the app. Safari's
    tracking prevention and iPhone home-screen apps then keep the result. Previews and localhost keep the build's
    authDomain.
  - Only `/__/auth/*` is proxied. Anything else under `/__/` is 404.
  - Pages runs the function only for `/__/*`. Every other path is served as static files, with no function
    invocation.
  - The service worker never handles `/__/`, so the Firebase handler page can't replace the cached app page.
- **Worker:** Google ID tokens are verified like every Firebase token: RS256, Google's keys, aud/iss/exp. Only the
  Firebase uid is stored (in `logins`). D1 stores no email, Google name, photo URL or Google id
  (`scripts/google-api.mjs` checks this).
- **Button:** drawn by Google's sign-in branding guidelines.
  - The official four-colour "G", unchanged, at 20 px.
  - The words "Continue with Google" in Roboto Medium 14 px (a 1.8 KB subset, `public/fonts/`).
  - Light theme: white fill, 1 px #747775 border, #1F1F1F text.
  - 12 px side padding, 10 px gap.
  - 44 px tall: our touch-target minimum (Google's web button is 40 px).

## Console steps (Derviş), before the Pages deploy

Until steps 1 and 3 are done, the deployed button breaks:
- Firebase shows the app's soft message "Google sign-in isn't available right now. Use your email instead."
- Google may show `Error 400: redirect_uri_mismatch` in the popup.

**Firebase console** (the project in `.env.production`):

1. Authentication › Sign-in method › Add new provider › **Google** › Enable.
   - Public-facing name: **Legio Chess**.
   - **Project support email**: an address you are happy for players to see on Google's consent screen.
   - Save.
2. Authentication › Settings › **Authorized domains**: check that `legiochess.com` is listed (email links already
   need it). Add `www.legiochess.com` only if the site is also served there.
   - Leave Authentication › Settings › **User account linking** on its default, "Link accounts that use the same
     email".

**Google Cloud console** (the same project, created with Firebase):

3. APIs & Services › Credentials › OAuth 2.0 Client IDs › **"Web client (auto created by Google Service)"**:
   - Authorized JavaScript origins: add `https://legiochess.com`.
   - Authorized redirect URIs: add **`https://legiochess.com/__/auth/handler`**. Keep the existing
     `https://<project>.firebaseapp.com/__/auth/handler`.
   - Save. Google says changes can take from 5 minutes to a few hours.
4. Google Auth Platform (OAuth consent screen):
   - **Branding:** app name **Legio Chess**, user support email, home page `https://legiochess.com`, privacy
     policy `https://legiochess.com/privacy.html`, terms of service `https://legiochess.com/terms.html`,
     developer contact email.
   - **Authorized domains:** add `legiochess.com`.
   - **No logo:** a logo starts Google's brand verification.
   - **Audience:** External, publishing status **In production**. In "Testing", only listed test users can sign
     in.
   - **Data access:** no extra scopes. Firebase asks only for openid, email and profile, which are non-sensitive,
     so no verification is needed.

Nothing changes in Cloudflare by hand: the function ships with `npm run deploy`.

## Checks

- `npm run test:all` runs both of these:
  - `scripts/google-api.mjs`: the server, no browser, emulator fake IdP.
  - `scripts/google-e2e.mjs`: Chrome Pixel 7 by popup, and WebKit iPhone 13 by redirect.
    - The redirect run uses a build whose emulator is on the app's own origin (`npm run build:emulator-same`,
      port 4174), as production serves `/__/auth` itself.
    - On another site WebKit drops the redirect result, like real Safari. That is why the proxy is needed.
- After the deploy and the console steps: **`npm run test:google-prod`** (read-only).
  - It checks that the proxy answers.
  - It taps the button in Chrome (popup) and on the iPhone (redirect).
  - It stops on Google's sign-in page, checking `redirect_uri = https://legiochess.com/__/auth/handler` and that
    Google shows no error.
  - Nobody signs in; nothing is written.
- **Real devices, by hand** (automated tests can't emulate an iPhone home-screen app). Sign in with Google on each
  of the following. Delete the account afterwards in Settings if it was a test account.
  - Android Chrome.
  - iPhone Safari.
  - The iPhone home-screen app. The Google page opens inside the app; after choosing the account you should land
    back in Settings, signed in.
