// "Back up my progress": the local progress as one short code (no accounts, nothing uploaded).
// Format: "LC1." + base64url(deflate-raw(JSON)); "LC0." without compression where the browser lacks it.
import { notifyProgress } from "./xp";

const KEYS = ["legio.xp", "legio.xpLog", "legio.lamps", "legio.stitches", "legio.puzzles", "legio.ladder", "legio.puzzleRating"] as const;

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function exportCode(): Promise<string> {
  const data: Record<string, string> = {};
  for (const k of KEYS) {
    const v = localStorage.getItem(k);
    if (v === null) continue;
    // Only the last 5 XP events travel (the rank sheet shows 5), which keeps the code short.
    data[k.slice(6)] = k === "legio.xpLog" ? JSON.stringify((JSON.parse(v) as unknown[]).slice(0, 5)) : v;
  }
  const raw = new TextEncoder().encode(JSON.stringify(data));
  if (typeof CompressionStream === "function") return "LC1." + b64(await pipe(raw, new CompressionStream("deflate-raw")));
  return "LC0." + b64(raw);
}

/** Restores a code. Returns an error message, or null when done. */
export async function importCode(code: string): Promise<string | null> {
  const c = code.trim().replace(/\s+/g, "");
  const m = /^LC([01])\.([A-Za-z0-9_-]+)$/.exec(c);
  if (!m) return "That doesn't look like a Legio Chess backup code.";
  try {
    let bytes = unb64(m[2]);
    if (m[1] === "1") {
      if (typeof DecompressionStream !== "function") return "This browser can't read compressed codes.";
      bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    }
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object") throw new Error("shape");
    const entries = Object.entries(data).filter(([k, v]) => KEYS.includes(`legio.${k}` as (typeof KEYS)[number]) && typeof v === "string");
    if (!entries.length) return "The code holds no progress.";
    for (const [k, v] of entries) {
      if (k !== "xp") JSON.parse(v as string); // every other value is JSON
      else if (!Number.isFinite(Number(v))) throw new Error("xp");
    }
    for (const [k, v] of entries) localStorage.setItem(`legio.${k}`, v as string);
    notifyProgress();
    return null;
  } catch {
    return "The code is damaged or incomplete. Copy it again in full.";
  }
}
