// Username rules (docs/SOCIAL_PLAN.md): 3-20 characters [A-Za-z0-9_], unique ignoring case, no reserved names,
// and a small EN + TR filter for slurs and insults. Before the check the name is folded: lower case, leetspeak
// (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s, 8→b, 9→g), underscores and digits between letters dropped,
// repeated letters squeezed. The server is the judge; the app checks only the format while typing.

export const NAME_RE = /^[A-Za-z0-9_]{3,20}$/;

const RESERVED = [
  "legio", "legiochess", "admin", "administrator", "moderator", "mod", "support", "help", "stockfish", "decidein3",
  "decide", "official", "staff", "system", "root", "owner", "team", "tiro", "miles", "decurio", "centurio",
  "anonymous", "guest", "null", "undefined", "friend", "you", "legionary",
];

// Strong words: rejected anywhere inside the folded name.
const ANYWHERE = [
  // English slurs and insults
  "nigga", "faggot", "retard", "tranny", "wetback", "fuck", "fuk", "shit", "cunt", "bitch", "whore", "slut",
  "pussy", "penis", "vagina", "rapist", "nazi", "hitler", "porn", "wank", "bastard", "asshole", "motherf", "suicide",
  // Turkish insults and slurs
  "orospu", "orosbu", "siktir", "sikis", "sikik", "sikerim", "yarrak", "amcik", "aminako", "aminakoy", "gotveren",
  "pezevenk", "kahpe", "ibne", "pust", "kaltak", "surtuk", "yavsak", "gavat", "serefsiz", "kancik", "dalyarak",
  "tasak",
];
// Short or ambiguous words: rejected only as the whole name or a whole underscore-separated part
// (so "Assassin", "Skill", "Grape", "Stamina", "Picasso" and "Torpedo" stay fine).
const WHOLE = [
  "ass", "sik", "sikim", "am", "amina", "got", "gote", "fag", "cum", "tit", "tits", "sex", "anal", "pic", "piç",
  "nigger", "niger", "kike", "spic", "chink", "coon", "paki", "dick", "cock", "rape", "pedo", "kill", "amk", "aq", "oc",
  "yarak",
];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", $: "s" };

/** Lower case, Turkish letters to ASCII, leetspeak folded, repeated letters squeezed. */
export function fold(s: string): string {
  const tr: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u" };
  return s
    .toLowerCase()
    .replace(/[çğıİöşü]/g, (c) => tr[c] ?? c)
    .replace(/[0-9@$]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z_]/g, "")
    .replace(/(.)\1+/g, "$1");
}

const ANY_F = [...new Set(ANYWHERE.map(fold))];
const WHOLE_F = WHOLE.map(fold);
const RESERVED_F = RESERVED.map(fold);

/** null when the name is fine, else a short reason for the app to show. */
export function nameProblem(name: string): string | null {
  if (!NAME_RE.test(name)) return "Use 3 to 20 letters, digits or _.";
  const parts = fold(name).split("_").filter(Boolean);
  const joined = parts.join("");
  if (RESERVED_F.includes(joined) || RESERVED_F.some((r) => r.length >= 5 && joined.startsWith(r))) return "That name is reserved.";
  // guests' automatic names (Legionary_7KQ2) are the server's own: nobody picks one
  if (/^legionar/.test(joined)) return "That name is reserved.";
  if (ANY_F.some((w) => joined.includes(w))) return "Please choose another name.";
  if (WHOLE_F.some((w) => joined === w || parts.includes(w))) return "Please choose another name.";
  return null;
}

/** A guest's automatic name: "Legionary_" + 4 characters without look-alikes (no 0/O, 1/I/L), e.g. Legionary_7KQ2. */
export function guestName(): string {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return "Legionary_" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => A[x % A.length]).join("");
}
