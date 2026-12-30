// "Save my progress": optional sign-in by email link (Firebase Auth) and cloud save in our D1 via the
// Worker (/api/me/progress). The Firebase SDK loads only when needed, so the app stays light.
// Without the VITE_FIREBASE_* config (see .env.example) the feature is simply hidden.
import { useSyncExternalStore } from "react";
import type { Auth, User } from "firebase/auth";
import { merge, readLocal, same, writeLocal, type Progress } from "./merge";
import { subscribeProgress } from "./xp";
import { titlesOf } from "./titles";

const CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};
const EMULATOR = import.meta.env.VITE_AUTH_EMULATOR as string | undefined;
/** The config is in this build; the feature shows once the save server answers too (useCloud().status). */
export const CLOUD_ON = Boolean(CONFIG.apiKey && CONFIG.projectId);

const EMAIL_KEY = "legio.signinEmail";
/** The terms version the player agreed to (13+ and the terms, one checkbox) before the sign-in link was sent. */
const PENDING_TERMS = "legio.pendingTerms";
/** The Terms of Use / Privacy Policy version the app asks for (matches the Worker's TERMS_VERSION). */
export const TERMS_VERSION = "2026-12-27";

/** What the server knows about the signed-in player (GET /api/me/profile). */
export type Profile = {
  registered: boolean;
  needsTerms: boolean;
  username: string | null;
  friendCode: string | null;
  nameChangeAt: number | null;
  /** an anonymous guest account (Random Daily); signing up with an email keeps it, as a full account */
  guest?: boolean;
};

export type CloudState = {
  status: "off" | "loading" | "signed-out" | "link-sent" | "need-email" | "signing-in" | "signed-in";
  email: string | null;
  synced: number | null;
  error: string;
  profile: Profile | null;
  /** signed in as a guest (Firebase anonymous sign-in): no email, no cloud save, Daily games only */
  guest: boolean;
};
let state: CloudState = { status: CLOUD_ON ? "loading" : "off", email: null, synced: null, error: "", profile: null, guest: false };
const listeners = new Set<() => void>();
const set = (s: Partial<CloudState>) => {
  state = { ...state, ...s };
  listeners.forEach((f) => f());
};
export const useCloud = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => state,
  );

let auth: Auth | null = null;
let fb: typeof import("firebase/auth") | null = null;
let version = 0;
let lastPushed: Progress | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let stopWatch: (() => void) | null = null;

const MESSAGES: Record<string, string> = {
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/invalid-action-code": "This sign-in link has expired or was already used. Ask for a new one.",
  "auth/expired-action-code": "This sign-in link has expired. Ask for a new one.",
  "auth/too-many-requests": "Too many tries. Please wait a few minutes.",
  "auth/network-request-failed": "No connection. Try again when you're online.",
  "auth/requires-recent-login": "For safety, sign in again (password or a new link), then try once more.",
  // generic on purpose: never tells whether an email has an account
  "auth/invalid-credential": "Wrong email or password.",
  "auth/invalid-login-credentials": "Wrong email or password.",
  "auth/wrong-password": "Wrong email or password.",
  "auth/user-not-found": "Wrong email or password.",
  "auth/user-disabled": "Wrong email or password.",
  "auth/missing-password": "Type your password.",
  "auth/weak-password": "Use at least 8 characters.",
  // Anonymous sign-in switched off in the Firebase console: guest play fails softly
  "auth/operation-not-allowed": "Guest play isn't available right now. Sign in to play a random opponent.",
  "auth/admin-restricted-operation": "Guest play isn't available right now. Sign in to play a random opponent.",
  "auth/email-already-in-use":
    "This email already has an account. Sign in with your password, or tap “Email me a sign-in link instead” once and then set a password in Settings.",
};
/** Passwords: at least 8 characters (Firebase itself asks for 6). */
export const MIN_PASSWORD = 8;
const message = (e: unknown) => MESSAGES[(e as { code?: string })?.code ?? ""] ?? "Something went wrong. Please try again.";

async function load() {
  if (auth) return auth;
  const [{ initializeApp }, mod] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  fb = mod;
  auth = mod.getAuth(initializeApp(CONFIG));
  if (EMULATOR) mod.connectAuthEmulator(auth, EMULATOR, { disableWarnings: true });
  return auth;
}

/** Call once at start-up, before the URL is rewritten: it may hold an email sign-in link. */
export function initCloud() {
  if (!CLOUD_ON) return;
  const href = window.location.href;
  void (async () => {
    // The save server must be live: /api/me/status says {cloud: true} (200, so no console error).
    // Until then the feature stays hidden even though the Firebase config is in the build.
    const status = await fetch("/api/me/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!status || status.cloud !== true) {
      set({ status: "off" });
      // offline at the start: try again once the connection is back, so Friends' sign-in prompt returns without a
      // reload (Codex QA L17)
      if (!navigator.onLine) window.addEventListener("online", () => initCloud(), { once: true });
      return;
    }
    const a = await load();
    if (fb!.isSignInWithEmailLink(a, href)) {
      const email = localStorage.getItem(EMAIL_KEY);
      pendingLink = href;
      if (email) await completeSignIn(email);
      else set({ status: "need-email" });
    }
    fb!.onAuthStateChanged(a, (u) => {
      if (u) {
        set({ status: "signed-in", email: u.email, error: "", guest: u.isAnonymous });
        void afterSignIn(u);
      } else {
        stopSync();
        if (state.status !== "need-email" && state.status !== "link-sent" && state.status !== "signing-in")
          set({ status: "signed-out", email: null, synced: null, profile: null, guest: false });
      }
    });
  })().catch(() => set({ status: "signed-out", error: "Sign-in is not available right now." }));
}

let pendingLink: string | null = null;

/** Sends the sign-in link. `agreed`: the player ticked "I am 13 or older and I agree…" on this screen. */
export async function sendLink(email: string, agreed = false) {
  set({ error: "" });
  try {
    if (agreed) localStorage.setItem(PENDING_TERMS, TERMS_VERSION);
    const a = await load();
    await fb!.sendSignInLinkToEmail(a, email.trim(), { url: `${window.location.origin}/?signin=1`, handleCodeInApp: true });
    localStorage.setItem(EMAIL_KEY, email.trim());
    set({ status: "link-sent", email: email.trim() });
  } catch (e) {
    set({ error: message(e) });
  }
}

/** Finishes an email link (asks for the address when the link was opened on another device). */
export async function completeSignIn(email: string) {
  if (!pendingLink) return;
  set({ status: "signing-in", error: "" });
  try {
    const a = await load();
    await fb!.signInWithEmailLink(a, email.trim(), pendingLink);
    localStorage.removeItem(EMAIL_KEY);
    pendingLink = null;
  } catch (e) {
    set({ status: pendingLink && !localStorage.getItem(EMAIL_KEY) ? "need-email" : "signed-out", error: message(e) });
  }
}

export async function signOutCloud() {
  await pushNow().catch(() => undefined);
  const a = await load();
  await fb!.signOut(a);
  set({ status: "signed-out", email: null, synced: null, profile: null, guest: false });
}

/** Creates an account with email + password. `agreed`: the 13+ / terms checkbox was ticked on this screen. */
export async function signUpPassword(email: string, password: string): Promise<boolean> {
  set({ error: "" });
  if (password.length < MIN_PASSWORD) {
    set({ error: MESSAGES["auth/weak-password"] });
    return false;
  }
  try {
    const a = await load();
    localStorage.setItem(PENDING_TERMS, TERMS_VERSION);
    // a guest keeps their games and rating: the email is linked to the same account (same Firebase uid)
    if (a.currentUser?.isAnonymous) {
      const u = a.currentUser;
      await fb!.linkWithCredential(u, fb!.EmailAuthProvider.credential(email.trim(), password));
      await u.getIdToken(true);
      set({ email: u.email, guest: false });
      await afterSignIn(u);
      return true;
    }
    await fb!.createUserWithEmailAndPassword(a, email.trim(), password);
    return true;
  } catch (e) {
    set({ error: message(e) });
    return false;
  }
}

/**
 * Random Daily as a guest: the 13+ / terms box was ticked on this screen. A Firebase anonymous sign-in, then the
 * server registers it as a guest with an automatic name (Legionary_7KQ2). Nothing is saved to the cloud.
 */
/** null when the guest is ready, else the reason to show. */
export async function playAsGuest(): Promise<string | null> {
  set({ error: "" });
  try {
    const a = await load();
    const cred = await fb!.signInAnonymously(a);
    // registered here (not through PENDING_TERMS), so a refusal (a few new guests a day per network) is seen: the
    // anonymous sign-in is then deleted again, nothing is left behind
    const r = await apiCall<{ guest?: boolean; guestLimit?: boolean }>("me/register", "POST", { age: "13+", terms: TERMS_VERSION });
    if (!r.ok) {
      await fb!.deleteUser(cred.user).catch(() => fb!.signOut(a));
      return (r.data as { error?: string }).error ?? "Couldn't start a guest game. Try again.";
    }
    await refreshProfile();
    for (let i = 0; i < 40 && !(state.profile?.username && !state.profile.needsTerms); i++) await new Promise((r2) => setTimeout(r2, 150));
    return state.profile?.username ? null : "Couldn't start a guest game. Try again.";
  } catch (e) {
    return message(e);
  }
}

/** Signs in with email + password (stays inside the app: works in an iOS home-screen app). */
export async function signInPassword(email: string, password: string): Promise<boolean> {
  set({ error: "" });
  try {
    const a = await load();
    await fb!.signInWithEmailAndPassword(a, email.trim(), password);
    return true;
  } catch (e) {
    set({ error: message(e) });
    return false;
  }
}

/**
 * "Forgot password": Firebase emails a reset link. The answer is the same whether or not the address has an
 * account (only a malformed address or rate limit shows an error).
 */
export async function resetPassword(email: string): Promise<string | null> {
  set({ error: "" });
  try {
    const a = await load();
    await fb!.sendPasswordResetEmail(a, email.trim(), { url: `${window.location.origin}/?view=about`, handleCodeInApp: false });
  } catch (e) {
    const code = (e as { code?: string })?.code ?? "";
    if (code !== "auth/user-not-found") return message(e);
  }
  return null;
}

/** Sets (or changes) the password of the signed-in account, e.g. one made with an email link. */
export async function setPassword(password: string): Promise<string | null> {
  if (password.length < MIN_PASSWORD) return MESSAGES["auth/weak-password"];
  try {
    const a = await load();
    const u = a.currentUser;
    if (!u) return "Sign in first.";
    await fb!.updatePassword(u, password);
    return null;
  } catch (e) {
    return message(e);
  }
}

/** A valid Firebase ID token for the signed-in player (null when signed out). */
export async function idToken(): Promise<string | null> {
  const u = auth?.currentUser;
  return u ? u.getIdToken() : null;
}

/** Calls our Worker as the signed-in player. */
export async function apiCall<T = Record<string, unknown>>(path: string, method: "GET" | "POST" = "GET", body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const token = await idToken();
  const res = await fetch(`/api/${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {} as T;
  try {
    data = (await res.json()) as T;
  } catch {
    /* empty */
  }
  // the Worker answers ordinary refusals ("That name is taken.") with 200 + {error, code}: no console error
  const refused = typeof (data as { error?: unknown }).error === "string";
  return { ok: res.ok && !refused, status: refused ? Number((data as { code?: number }).code) || 400 : res.status, data };
}

export async function refreshProfile(): Promise<Profile | null> {
  const r = await apiCall<Profile>("me/profile").catch(() => null);
  if (!r?.ok) return null;
  set({ profile: r.data });
  return r.data;
}

/** After sign-in: the terms step if it was ticked before the link, then cloud save. */
async function afterSignIn(u: User) {
  let p = await refreshProfile();
  if (p?.needsTerms && localStorage.getItem(PENDING_TERMS) === TERMS_VERSION) {
    const r = await apiCall("me/register", "POST", { age: "13+", terms: TERMS_VERSION }).catch(() => null);
    if (r?.ok) {
      localStorage.removeItem(PENDING_TERMS);
      p = await refreshProfile();
    }
  }
  // accounts made before the age step keep saving; a brand-new one saves once it is registered; a guest saves nothing
  if (p?.registered && !u.isAnonymous) void startSync(u);
}

/** The terms step (13+ and the terms) for a signed-in player who has not ticked it yet. */
export async function register(): Promise<boolean> {
  const r = await apiCall("me/register", "POST", { age: "13+", terms: TERMS_VERSION }).catch(() => null);
  if (!r?.ok) {
    set({ error: "Couldn't save that. Try again." });
    return false;
  }
  const p = await refreshProfile();
  const u = auth?.currentUser;
  if (u && p?.registered && !stopWatch) void startSync(u);
  return true;
}

/** Deletes the cloud copy and the sign-in. The progress on this device stays. */
export async function deleteAccount(): Promise<boolean> {
  set({ error: "" });
  try {
    const a = await load();
    const u = a.currentUser;
    if (!u) return false;
    const res = await fetch("/api/me", { method: "DELETE", headers: { authorization: `Bearer ${await u.getIdToken()}` } });
    if (!res.ok) throw new Error("server");
    stopSync();
    await fb!.deleteUser(u);
    set({ status: "signed-out", email: null, synced: null, profile: null, guest: false });
    return true;
  } catch (e) {
    if ((e as { code?: string })?.code === "auth/requires-recent-login" && auth?.currentUser?.email) await sendLink(auth.currentUser.email);
    set({ error: message(e) });
    return false;
  }
}

async function api(u: User, method: "GET" | "PUT", body?: unknown) {
  const res = await fetch("/api/me/progress", {
    method,
    headers: { authorization: `Bearer ${await u.getIdToken()}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: (await res.json()) as { data: Progress | null; version: number; conflict?: boolean } };
}

/** Pull, merge with this device, write both ways; then save a few seconds after every change. */
async function startSync(u: User) {
  try {
    const { json } = await api(u, "GET");
    version = json.version;
    const merged = merge(readLocal(), json.data);
    if (!same(merged, readLocal())) writeLocal(merged);
    if (!json.data || !same(merged, json.data)) await push(u, merged);
    else lastPushed = merged;
    set({ synced: Date.now(), error: "" });
  } catch {
    set({ error: "Couldn't reach the save server. Your progress is safe on this device; we'll try again." });
  }
  stopWatch?.();
  stopWatch = subscribeProgress(() => {
    clearTimeout(timer);
    timer = setTimeout(() => void pushNow().catch(() => undefined), 2500);
  });
}

function stopSync() {
  stopWatch?.();
  stopWatch = null;
  clearTimeout(timer);
  lastPushed = null;
  version = 0;
}

// one save at a time from this device: two at once raced each other into a version conflict (a 409 in the console)
let pushing: Promise<void> = Promise.resolve();
function pushNow(): Promise<void> {
  const run = async () => {
    const u = auth?.currentUser;
    if (!u) return;
    const p = readLocal();
    if (lastPushed && same(p, lastPushed)) return;
    await push(u, p);
    set({ synced: Date.now() });
  };
  const next = pushing.then(run, run);
  pushing = next.catch(() => undefined);
  return next;
}

async function push(u: User, p: Progress) {
  for (let i = 0; i < 3; i++) {
    const r = await api(u, "PUT", { data: p, version, titles: titlesOf(p), soft: true });
    // a conflict comes back as 200 + {conflict} (soft): merge and try again, as for a 409
    if (r.status === 200 && r.json?.conflict) {
      version = r.json.version;
      p = merge(p, r.json.data);
      writeLocal(p);
      continue;
    }
    if (r.status === 200) {
      version = r.json.version;
      lastPushed = p;
      return;
    }
    if (r.status !== 409) throw new Error(`save ${r.status}`);
    // Another device saved first: merge its copy in and try again.
    version = r.json.version;
    p = merge(p, r.json.data);
    writeLocal(p);
  }
}
