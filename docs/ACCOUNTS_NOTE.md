# User accounts: not now

Decision (Derviş via the Command Center, 26 Dec 2026): **no registration** for now. Reasons: no backend to run, no personal data to protect, nothing slows the first visit.

Everything the app remembers stays on the device, in `localStorage`:

| Key | What |
|---|---|
| `legio.theme`, `legio.metal.<theme>` | Theme and metallic finish |
| `legio.points` | Classic or Kaufman points |
| `legio.level`, `legio.playDepth`, `legio.playMode`, `legio.autoFlip` | Play settings |
| `legio.watch`, `legio.depth` | Battle watch speed and exact depth |
| `legio.lessons` | Lessons opened |
| `dwi3.daily.<day>` | Daily battle guess |
| `dwi3.pro` | Future "remove ads" flag (unused) |

Clearing the browser data resets all of it. That is acceptable for an MVP.

## Later, optional

An account would only be worth it for:

- **Cloud save:** progress, settings and custom armies on several devices.
- **Leaderboards:** daily-battle guess streaks, puzzle scores, online results.
- **Restoring a "remove ads" purchase** on the web. In the store apps, Apple and Google restore purchases without an account.

If added: sign-in with Apple / Google / an email link, never a password of our own. It can sit on the same Cloudflare stack as the multiplayer rooms (D1 or Durable Objects). A privacy policy update and a data deletion button are required, and both stores ask for in-app account deletion.
