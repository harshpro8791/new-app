import { idbGet, idbSet } from "@/lib/idb";
import { formatDateTime } from "@/lib/expiry";
import { adminId, adminSeedFor, checkCode, lengthText, makeCode, type Role } from "@/lib/license";
import type { AccountInfo } from "@/lib/types";

/** The signed-in person on this phone. Everything is re-checked against the signature each time. */
export type StoredSession = { username: string; role: Role; exp: number; minutes: number; code: string };

const SESSION_KEY = "hs_session";
const SEEN_KEY = "hs_seen";
const FAIL_KEY = "hs_fail";
const CLOCK_SLACK_MS = 10 * 60_000;

let current: StoredSession | null = null;
let adminSeed: Uint8Array | null = null;
let seenMax = 0;
let seenSaved = 0;

export const getAdminSeed = () => adminSeed;
export const setAdminSeed = (seed: Uint8Array | null) => {
  adminSeed = seed;
};

// ── Phone clock guard (blocks "set the date back to keep the pass alive") ──

function touchClock(): boolean {
  const now = Date.now();
  if (now + CLOCK_SLACK_MS < seenMax) return false;
  if (now > seenMax) seenMax = now;
  if (now - seenSaved > 60_000) {
    seenSaved = now;
    try {
      localStorage.setItem(SEEN_KEY, String(seenMax));
    } catch {
      /* ignore */
    }
    void idbSet(SEEN_KEY, seenMax).catch(() => undefined);
  }
  return true;
}

async function loadSeen() {
  let seen = 0;
  try {
    seen = Number(localStorage.getItem(SEEN_KEY)) || 0;
  } catch {
    /* ignore */
  }
  const stored = await idbGet<number>(SEEN_KEY).catch(() => undefined);
  seenMax = Math.max(seenMax, seen, typeof stored === "number" ? stored : 0);
}

// ── Helpers ─────────────────────────────────────────────────────────────

function planFor(s: StoredSession): string {
  if (s.minutes === 0) return "monarch";
  return s.minutes <= 1440 ? "trial" : "hunter";
}

export function toAccountInfo(s: StoredSession): AccountInfo {
  const isAdmin = s.role === "admin";
  return {
    username: s.username,
    plan: planFor(s),
    planLabel: isAdmin ? "Admin · Lifetime" : s.minutes === 0 ? "Lifetime Pass" : `${lengthText(s.minutes)} Pass`,
    expiresAt: s.exp === 0 ? null : new Date(s.exp * 1000).toISOString(),
    lifetime: s.exp === 0,
    isAdmin,
  };
}

export type Active = "ok" | "none" | "expired" | "clock";

/** Cheap synchronous check, used before every data call. */
export function activeState(): { state: Active; session: StoredSession | null } {
  if (!current) return { state: "none", session: null };
  if (!touchClock()) return { state: "clock", session: current };
  if (current.exp !== 0 && current.exp * 1000 <= Date.now()) return { state: "expired", session: current };
  return { state: "ok", session: current };
}

function remember(s: StoredSession) {
  current = s;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function clearSession() {
  current = null;
  adminSeed = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Runs once when the app opens: restores the saved login if its signature is still valid. */
export async function bootSession(): Promise<{ state: Active; session: StoredSession | null }> {
  await loadSeen();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  if (!raw) return { state: "none", session: null };
  try {
    const s = JSON.parse(raw) as StoredSession;
    const role: Role = s.role === "admin" ? "admin" : "user";
    const parsed = checkCode(role, String(s.username), String(s.code));
    if (!parsed || (role === "admin" && String(s.username).toLowerCase() !== adminId())) {
      clearSession();
      return { state: "none", session: null };
    }
    current = { username: String(s.username).toLowerCase(), role, exp: parsed.exp, minutes: parsed.minutes, code: s.code };
    return activeState();
  } catch {
    clearSession();
    return { state: "none", session: null };
  }
}

// ── Sign in ─────────────────────────────────────────────────────────────

export type LoginResult =
  | { ok: true; session: StoredSession }
  | { ok: false; error: string; reason: "missing" | "bad-credentials" | "expired" | "clock" | "rate-limited" };

function lockedFor(): number {
  try {
    const f = JSON.parse(localStorage.getItem(FAIL_KEY) ?? "{}") as { n?: number; until?: number };
    return f.until && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0;
  } catch {
    return 0;
  }
}

function recordFail() {
  try {
    const f = JSON.parse(localStorage.getItem(FAIL_KEY) ?? "{}") as { n?: number; until?: number };
    const n = (f.n ?? 0) + 1;
    localStorage.setItem(FAIL_KEY, JSON.stringify(n >= 6 ? { n: 0, until: Date.now() + 5 * 60_000 } : { n }));
  } catch {
    /* ignore */
  }
}

export async function login(usernameRaw: string, passwordRaw: string): Promise<LoginResult> {
  const username = usernameRaw.trim().toLowerCase();
  const password = passwordRaw.trim();
  if (!username || !password) return { ok: false, error: "Enter your ID and password.", reason: "missing" };

  const wait = lockedFor();
  if (wait > 0) {
    return { ok: false, error: `Too many wrong attempts. Try again in ${Math.ceil(wait / 60)} min.`, reason: "rate-limited" };
  }
  await loadSeen();
  if (!touchClock()) {
    return { ok: false, error: "Your phone's date/time looks wrong. Set automatic date & time and try again.", reason: "clock" };
  }

  const bad = { ok: false as const, error: "Wrong ID or password.", reason: "bad-credentials" as const };

  if (username === adminId()) {
    const seed = await adminSeedFor(password);
    if (!seed) {
      recordFail();
      return bad;
    }
    const code = makeCode(seed, "admin", username, 0, 0);
    setAdminSeed(seed);
    const session: StoredSession = { username, role: "admin", exp: 0, minutes: 0, code };
    remember(session);
    return { ok: true, session };
  }

  const parsed = checkCode("user", username, password);
  if (!parsed) {
    recordFail();
    return bad;
  }
  if (parsed.exp !== 0 && parsed.exp * 1000 <= Date.now()) {
    return {
      ok: false,
      error: `Your pass expired on ${formatDateTime(new Date(parsed.exp * 1000))}.`,
      reason: "expired",
    };
  }
  const session: StoredSession = { username, role: "user", exp: parsed.exp, minutes: parsed.minutes, code: password.trim() };
  remember(session);
  return { ok: true, session };
}
