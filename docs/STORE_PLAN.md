# App Store and Google Play: plan

Status: plan only (26 Dec 2026). The web app at legiochess.com is the product; the store apps wrap the same code.

## 1. Wrapping: Capacitor

- [Capacitor](https://capacitorjs.com) (Ionic, MIT) puts the built web app (`dist/`) inside a native iOS and Android shell. The code stays one codebase.
- Steps: `npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android`, `npx cap init "Legio Chess" com.decidein3.legiochess` (bundle id to confirm), `npx cap add ios`, `npx cap add android`, then `npm run build && npx cap sync` for every release.
- Files are served from the app itself, so it works fully offline (no service worker needed in the app).
- Native extras worth adding: the share sheet (`@capacitor/share`) for the share card, haptics on moves, a splash screen and icons from our banner logo, and in-app purchase for "remove ads" later (for example RevenueCat or a store plugin).
- iOS builds need a Mac with Xcode (we have one). Android builds need Android Studio / the SDK.

## 2. What each store needs

| | Apple App Store | Google Play |
|---|---|---|
| Developer account | Apple Developer Program, **USD 99 per year** | Google Play Console, **USD 25 one time** |
| Identity | Individual, or an organisation (that needs a D-U-N-S number) | Identity verification; new personal accounts must run a closed test with testers for 14 days before production (current Play policy, to re-check) |
| Screenshots | iPhone 6.9″ / 6.5″ sizes (plus iPad if iPad is supported) | Phone screenshots, a 512 px icon, a 1024×500 feature graphic |
| Privacy | Privacy policy URL; "App Privacy" labels (we collect nothing: "Data Not Collected") | Privacy policy URL; Data safety form (no data collected) |
| Age rating | Questionnaire, likely 4+ | IARC questionnaire, likely "Everyone" |
| Review | Human review, usually 1–3 days; a pure web wrapper can be rejected (guideline 4.2, minimum functionality), so the app should feel native: offline engine, share sheet, haptics | Mostly automated, a few days for a new account |
| Other | Export compliance (no custom encryption: answer "exempt"), support URL | Target the current Android API level |

A simple privacy page on legiochess.com covers both stores: "No accounts, no ads, no cookies; we only count anonymous visits (Cloudflare Web Analytics); settings and progress stay on your device."

## 3. Licence: GPL-3 and Stockfish

The app ships Stockfish (GPL-3), so the app as a whole is GPL-3 and its source must be offered to users.

- **Google Play:** no conflict. Many GPL chess apps are on Play.
- **Apple App Store:** the FSF's view is that Apple's usage terms add restrictions the GPL does not allow (the 2011 VLC case). In practice GPL chess apps with Stockfish are on the App Store today, for example the Lichess app (AGPL, uses Stockfish), and the Stockfish authors have not objected to apps that comply with the GPL.
- **Route A, keep Stockfish (recommended):** the GitHub repo is public since 26 Dec 2026 (github.com/DervisUludag/legio-chess); link the source in the app (Settings → About already says GPL-3) and in the store description, and keep the attribution page. We keep full freedom to sell "remove ads"; the GPL allows selling.
- **Route B, closed source:** replace Stockfish with an engine under a permissive licence. Caissa (MIT, by Michał Witanowski) is a strong engine with an MIT licence, but it has no ready-made browser/WASM build, so we would compile it ourselves (Emscripten) and re-check its strength on phones. Expect 2–4 days plus testing. The cburnett pieces (CC BY-SA) would also need replacing in a closed app. Fable's own piece sets solve that.
- Our own code can stay ours either way. Under Route A it is published under GPL-3 as part of the app.

## 4. Engine performance on phones (offline)

- The app uses the **lite, single-threaded** Stockfish 19 WASM (about 1.8 MB with its small NNUE net). It needs no special headers and runs in the iOS and Android web views.
- Rough numbers to measure on real devices: a recent phone searches a few hundred thousand positions per second with this build. That makes depth 12 instant, depth 20 about 1–3 s per move, and depth 22 several seconds.
- The "Deep" battle setting (120k positions per move) is fine. Exact depth 20–22 over a whole battle is slow on older phones, and the UI already says so.
- Multi-threaded Stockfish (faster) needs SharedArrayBuffer and cross-origin isolation. That is possible in Capacitor but adds work. Not needed for v1.
- Battery: long engine-vs-engine series keep a CPU core busy. Pause the engine when the app goes to the background (Capacitor `App` plugin).

## 5. Effort

| Step | Estimate |
|---|---|
| Capacitor setup, icons, splash, offline check, share sheet, haptics | 1–1.5 days |
| Privacy page, store texts, screenshots (we can render them like `npm run screenshots`) | 1 day |
| iOS: signing, TestFlight, review fixes | 1–2 days (plus Apple review time) |
| Android: signing, closed test (14 days of waiting for a new personal account), release | 1 day of work |
| Optional "remove ads" in-app purchase | 1–2 days |
| **Total work** | **about 4–7 days**, spread over 2–4 weeks because of reviews and the Play test period |

## 6. Decisions for Derviş

1. **Licence route:** A (public GPL-3 repo, keep Stockfish) or B (closed, Caissa engine plus our own pieces)?
2. **Accounts:**
   - Apple Developer (USD 99 per year) as an individual or an organisation (D-U-N-S)?
   - Google Play (USD 25 one time).
3. **App and bundle id:** "Legio Chess", `com.decidein3.legiochess` (or another id)?
4. **Money:** free at launch, or with "remove ads" from day one?
5. **Order:** Android first (cheaper and faster review), iOS second?
