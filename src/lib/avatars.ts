// Player avatars (Astra, design-lab/astra-avatars/; Derviş approved, 28 Dec 2026): 31 portraits, three for each of
// the ten ranks (each rank opens its three, earlier ones stay) and the Aquilifer (all 50 March stops). Shown as WebP
// (128 px up to 64 px on screen, 256 px for the 96 px profile) under the recolourable ring (Army A red, Army B blue,
// none = neutral). The choice is kept on the device and in the cloud save / backup code; the server checks it
// against the saved progress (worker/src/titles.ts) before friends see it.
import { useSyncExternalStore } from "react";
import { notifyProgress, RANKS, rankIndex } from "./xp";

/** rankIndex -1 = the Aquilifer title. */
export type AvatarDef = { id: string; rank: string; rankIndex: number; label: string };
export const AVATARS: AvatarDef[] = [
  { id: "tiro-recruit", rank: "Tiro", rankIndex: 0, label: "Recruit" },
  { id: "tiro-slinger", rank: "Tiro", rankIndex: 0, label: "Slinger" },
  { id: "tiro-archer", rank: "Tiro", rankIndex: 0, label: "Auxiliary archer" },
  { id: "miles-helmet", rank: "Miles", rankIndex: 1, label: "Imperial-Gallic helmet" },
  { id: "miles-pilum", rank: "Miles", rankIndex: 1, label: "Pilum bearer" },
  { id: "miles-shield", rank: "Miles", rankIndex: 1, label: "Shield bearer" },
  { id: "immunis-surveyor", rank: "Immunis", rankIndex: 2, label: "Surveyor" },
  { id: "immunis-medic", rank: "Immunis", rankIndex: 2, label: "Medic" },
  { id: "immunis-engineer", rank: "Immunis", rankIndex: 2, label: "Engineer" },
  { id: "tesserarius-tablet", rank: "Tesserarius", rankIndex: 3, label: "Tablet keeper" },
  { id: "tesserarius-lantern", rank: "Tesserarius", rankIndex: 3, label: "Lantern watch" },
  { id: "tesserarius-gate", rank: "Tesserarius", rankIndex: 3, label: "Gate watch" },
  { id: "optio-deputy", rank: "Optio", rankIndex: 4, label: "Deputy" },
  { id: "optio-escort", rank: "Optio", rankIndex: 4, label: "Escort" },
  { id: "optio-guard", rank: "Optio", rankIndex: 4, label: "Guard" },
  { id: "signifer-disc", rank: "Signifer", rankIndex: 5, label: "Disc standard" },
  { id: "signifer-hand", rank: "Signifer", rankIndex: 5, label: "Hand finial" },
  { id: "signifer-wreath", rank: "Signifer", rankIndex: 5, label: "Wreath standard" },
  { id: "centurio-commander", rank: "Centurio", rankIndex: 6, label: "Commander" },
  { id: "centurio-veteran", rank: "Centurio", rankIndex: 6, label: "Veteran" },
  { id: "centurio-officer", rank: "Centurio", rankIndex: 6, label: "Cohort officer" },
  { id: "primuspilus-laurel", rank: "Primus Pilus", rankIndex: 7, label: "Laurel and crest" },
  { id: "primuspilus-phalerae", rank: "Primus Pilus", rankIndex: 7, label: "Stacked phalerae" },
  { id: "primuspilus-torc", rank: "Primus Pilus", rankIndex: 7, label: "Veteran with torc" },
  { id: "tribunus-plume", rank: "Tribunus", rankIndex: 8, label: "Plumed helmet" },
  { id: "tribunus-stripe", rank: "Tribunus", rankIndex: 8, label: "Broad stripe" },
  { id: "tribunus-cuirass", rank: "Tribunus", rankIndex: 8, label: "Muscle cuirass" },
  { id: "legatus-laurel", rank: "Legatus", rankIndex: 9, label: "Laurel" },
  { id: "legatus-cloak", rank: "Legatus", rankIndex: 9, label: "Command cloak" },
  { id: "legatus-shield", rank: "Legatus", rankIndex: 9, label: "Ceremonial shield" },
  { id: "aquilifer", rank: "Aquilifer", rankIndex: -1, label: "Eagle-bearer" },
];
export const DEFAULT_AVATAR = "tiro-recruit";
const BY_ID = new Map(AVATARS.map((a) => [a.id, a]));
export const avatarDef = (id: string | null | undefined) => BY_ID.get(id ?? "") ?? BY_ID.get(DEFAULT_AVATAR)!;
export const avatarSrc = (id: string | null | undefined, big = false) => `/avatars/${big ? 256 : 128}/${avatarDef(id).id}.webp`;
/** "Escort, Optio" (the accessible name). */
export const avatarName = (id: string | null | undefined) => {
  const a = avatarDef(id);
  return a.rankIndex < 0 ? "Eagle-bearer, Aquilifer" : `${a.label}, ${a.rank}`;
};
export function isUnlocked(id: string, xp: number, aquilifer: boolean): boolean {
  const a = BY_ID.get(id);
  if (!a) return false;
  return a.rankIndex < 0 ? aquilifer : a.rankIndex <= rankIndex(xp);
}
/** "Unlock at Signifer", "Complete all 50 March stops". */
export const unlockText = (a: AvatarDef) => (a.rankIndex < 0 ? "Complete all 50 March stops" : `Unlock at ${a.rank} (${RANKS[a.rankIndex].xp.toLocaleString("en-US")} XP)`);
export const unlockedCount = (xp: number, aquilifer: boolean) => AVATARS.filter((a) => isUnlocked(a.id, xp, aquilifer)).length;

// the choice on this device: {id, at} (at: when chosen, so the newer choice wins when two devices merge)
const KEY = "legio.avatar";
const SEEN = "legio.avatarSeen";
const listeners = new Set<() => void>();
type Pick = { id: string; at: number };
function read(): Pick | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Pick | null;
    return p && BY_ID.has(p.id) ? p : null;
  } catch {
    return null;
  }
}
let current = read();
export const avatarPick = () => current;
export const myAvatar = () => current?.id ?? DEFAULT_AVATAR;
export function setAvatar(id: string, at = Date.now()) {
  if (!BY_ID.has(id)) return;
  current = { id, at };
  localStorage.setItem(KEY, JSON.stringify(current));
  for (const l of listeners) l();
  // the cloud save carries it (and the server then shows it to friends)
  notifyProgress();
}
/** From a merged save (cloud or a backup code). */
export function loadAvatarPick(p: Pick | undefined | null) {
  if (!p || !BY_ID.has(p.id) || (current && current.at >= p.at)) return;
  current = p;
  localStorage.setItem(KEY, JSON.stringify(p));
  for (const l of listeners) l();
}
export const useMyAvatar = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    myAvatar,
  );

/** The one-time "New avatars unlocked" dot: more unlocked than the picker has shown. */
export const avatarsSeen = () => Number(localStorage.getItem(SEEN)) || 3;
export function markAvatarsSeen(n: number) {
  localStorage.setItem(SEEN, String(n));
  for (const l of listeners) l();
}
export const useAvatarsSeen = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    avatarsSeen,
  );
