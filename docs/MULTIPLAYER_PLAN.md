# Online 2-phone multiplayer: plan (not built)

Status: plan only (26 Dec 2026). The app has local "pass & play" (Play → A friend, same device). This document describes how to add play between two phones.

## Goal

Player A taps "Play online", gets a link (`legiochess.com/r/K7QX`), sends it by WhatsApp or similar; player B opens it and the game starts. No accounts. Normal chess and any battle setup.

## Architecture (Cloudflare, same account as the site)

- **One Durable Object per room.** It holds the game (start FEN, move list, clocks, who is White) and is the single source of truth, so the two phones can never disagree.
- **WebSockets** from both phones to that object (Durable Objects WebSocket Hibernation API, so an idle room costs almost nothing).
- **A Worker** in front, `/api/room` (create) and `/api/room/<code>/ws` (join). The Pages site stays static; the Worker is a small separate project or a Pages Function.
- **Moves are validated on the server** with chess.js (the same library the app uses), so a modified client cannot play illegal moves.
- **Room code:** 4–6 characters, random; the room deletes itself (storage alarm) 24 h after the last move.
- **Reconnects:** a phone that drops reconnects with the same room code plus a per-player secret kept in localStorage; the object resends the move list.
- **Optional later:** clocks (server-side timestamps), rematch with colours swapped, spectators (read-only sockets), a "draw?" / "takeback?" request flow.

## Privacy

No accounts, no names unless typed, no stored IPs beyond Cloudflare's own logs. The privacy text must mention that moves pass through our server and are deleted after 24 h.

## Cost (Cloudflare Workers Paid plan, prices to re-check before building)

- Workers Paid is about USD 5 / month and includes a large monthly allowance of requests and Durable Object usage.
- A chess game is tiny: about 80–150 WebSocket messages and a few KB of storage. With hibernation, rooms that wait do not bill duration.
- Rough estimate: thousands of games a month stay inside the included allowance, so the realistic cost is the USD 5 base until the app is large.

## Effort

| Part | Estimate |
|---|---|
| Worker + Durable Object (rooms, moves, validation, cleanup) | 1–1.5 days |
| App: "Play online" screen, share link, waiting room, reconnect | 1–1.5 days |
| Clocks, rematch, resign/draw/takeback requests | 1 day |
| Tests (two browsers), abuse limits (rooms per IP), privacy text | 0.5–1 day |
| **Total** | **about 3.5–5 days** |

## Decisions for Derviş

1. Build it now or after the stores? (It is independent of the store apps; the same backend serves web and app.)
2. Clocks from day one, or untimed first?
3. Workers Paid (about USD 5 / month) on the existing Cloudflare account: OK?
