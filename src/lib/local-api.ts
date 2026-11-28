import { isValidKey, todayKey } from "@/lib/dates";
import { HABIT_COLORS } from "@/lib/habit-utils";
import * as db from "@/lib/local-db";
import { activeState, clearSession, login, toAccountInfo } from "@/lib/session";
import { normalizeAccent, THEMES } from "@/lib/themes";
import { METRIC_KINDS } from "@/lib/types";
import { isAttr } from "@/lib/xp";

/**
 * Offline "server": the screens still call fetch("/api/..."), and this answers those calls
 * from the phone itself. Every data call re-checks that the pass is valid and not expired.
 */

type Raw = Record<string, unknown>;
const MAX_IMAGE_CHARS = 700_000;
const RANGES: Record<string, [number, number]> = {
  weight: [20, 300],
  sleep: [0, 24],
  water: [0, 15],
  mood: [1, 5],
  energy: [1, 5],
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const fail = (error: string, status = 400) => json({ error }, status);

function bodyOf(init?: RequestInit): Raw {
  try {
    const parsed = init?.body ? JSON.parse(String(init.body)) : {};
    return parsed && typeof parsed === "object" ? (parsed as Raw) : {};
  } catch {
    return {};
  }
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim().replace(/\s+/g, " ");
  return t.length === 0 || t.length > max ? null : t;
}

async function guard(): Promise<Response | null> {
  const { state, session } = activeState();
  if (state === "none" || !session) return json({ error: "Please sign in.", reason: "none" }, 401);
  if (state === "expired") return json({ error: "Your pass has expired.", reason: "expired" }, 403);
  if (state === "clock") return json({ error: "Phone date/time looks wrong.", reason: "clock" }, 403);
  if (db.openedFor() !== session.username) await db.openUser(session.username);
  return null;
}

function publicPrefs(p: ReturnType<typeof db.getPrefs>) {
  return {
    mode: p.mode,
    accent: normalizeAccent(p.accent),
    username: p.username,
    notifyEnabled: p.notifyEnabled,
    hapticsEnabled: p.hapticsEnabled,
  };
}

async function route(path: string, method: string, url: URL, init?: RequestInit): Promise<Response> {
  const body = bodyOf(init);

  // ── Auth ──
  if (path === "/api/auth/login" && method === "POST") {
    const result = await login(String(body.username ?? ""), String(body.password ?? ""));
    if (!result.ok) {
      const status = result.reason === "expired" || result.reason === "clock" ? 403 : result.reason === "rate-limited" ? 429 : 401;
      return json({ error: result.error, reason: result.reason }, status);
    }
    return json({ ok: true, account: toAccountInfo(result.session) });
  }
  if (path === "/api/auth/logout" && method === "POST") {
    clearSession();
    return json({ ok: true });
  }
  if (path === "/api/auth/password") return fail("Passwords are fixed in the offline app. Ask the seller for a new one.");

  // ── Push (not available offline) ──
  if (path === "/api/push/key") return json({ publicKey: null });
  if (path.startsWith("/api/push/")) return json({ ok: true });

  const blocked = await guard();
  if (blocked) return blocked;
  const session = activeState().session!;

  if (path === "/api/auth/me") return json({ account: toAccountInfo(session) });

  if (path === "/api/state" && method === "GET") {
    const requested = url.searchParams.get("day");
    return json(db.getState(isValidKey(requested) ? requested : todayKey()));
  }

  // ── Habits ──
  if (path === "/api/habits" && method === "POST") {
    const name = cleanText(body.name, 60);
    if (!name) return fail("Give your habit a name (60 characters max).");
    const emoji = typeof body.emoji === "string" && body.emoji.length <= 8 ? body.emoji : "✨";
    const color = typeof body.color === "string" && HABIT_COLORS.some((c) => c.id === body.color) ? body.color : "lime";
    const attr = typeof body.attr === "string" && isAttr(body.attr) ? body.attr : "core";
    const goalRaw = Number(body.goal ?? 1);
    const goal = Number.isFinite(goalRaw) ? Math.min(12, Math.max(1, Math.round(goalRaw))) : 1;
    return json({ habit: await db.createHabit({ name, emoji, color, goal, attr }) }, 201);
  }

  const logMatch = path.match(/^\/api\/habits\/(\d+)\/log$/);
  if (logMatch && method === "POST") {
    const day = body.day;
    if (typeof day !== "string" || !isValidKey(day)) return fail("A valid day is required.");
    const result = await db.toggleHabitLog(Number(logMatch[1]), day);
    return result ? json(result) : fail("Habit not found.", 404);
  }

  const habitMatch = path.match(/^\/api\/habits\/(\d+)$/);
  if (habitMatch) {
    const id = Number(habitMatch[1]);
    if (method === "DELETE") return (await db.deleteHabit(id)) ? json({ ok: true }) : fail("Habit not found.", 404);
    if (method === "PATCH") {
      const patch: { name?: string; emoji?: string; color?: string; attr?: string; goal?: number; archived?: boolean } = {};
      if (body.name !== undefined) {
        const name = cleanText(body.name, 60);
        if (!name) return fail("Habit name must be 1-60 characters.");
        patch.name = name;
      }
      if (body.emoji !== undefined) {
        if (typeof body.emoji !== "string" || body.emoji.length > 8) return fail("Invalid icon.");
        patch.emoji = body.emoji;
      }
      if (body.color !== undefined) {
        if (typeof body.color !== "string" || !HABIT_COLORS.some((c) => c.id === body.color)) return fail("Invalid colour.");
        patch.color = body.color;
      }
      if (body.attr !== undefined) {
        if (typeof body.attr !== "string" || !isAttr(body.attr)) return fail("Invalid attribute.");
        patch.attr = body.attr;
      }
      if (body.goal !== undefined) {
        const goal = Number(body.goal);
        if (!Number.isFinite(goal)) return fail("Invalid goal.");
        patch.goal = Math.min(12, Math.max(1, Math.round(goal)));
      }
      if (body.archived !== undefined) patch.archived = Boolean(body.archived);
      return (await db.updateHabit(id, patch)) ? json({ ok: true }) : fail("Habit not found.", 404);
    }
  }

  // ── Focus ──
  if (path === "/api/focus") {
    if (method === "GET") return json({ sessions: db.getFocusSessions(200) });
    if (method === "POST") {
      const mode = body.mode === "free" || body.mode === "pomodoro" ? body.mode : null;
      const seconds = Math.round(Number(body.seconds));
      if (!mode || !Number.isFinite(seconds) || seconds < 5 || seconds > 12 * 3600) return fail("Invalid focus session.");
      const row = await db.logFocusSession(mode, seconds);
      return json({ ok: true, id: row.id }, 201);
    }
  }

  // ── Notes ──
  if (path === "/api/notes") {
    if (method === "GET") return json({ notes: db.getNotes() });
    if (method === "POST") {
      const title = typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
      const text = typeof body.body === "string" ? body.body.slice(0, 6000) : "";
      const image =
        typeof body.image === "string" && body.image.startsWith("data:image/") && body.image.length <= MAX_IMAGE_CHARS
          ? body.image
          : null;
      if (!text.trim() && !image && !title) return fail("Write something or attach a photo first.");
      return json({ note: await db.createNote({ title: title || "Untitled page", body: text, image }) }, 201);
    }
  }
  const noteMatch = path.match(/^\/api\/notes\/(\d+)$/);
  if (noteMatch) {
    const id = Number(noteMatch[1]);
    if (method === "DELETE") return (await db.deleteNote(id)) ? json({ ok: true }) : fail("Page not found.", 404);
    if (method === "PATCH") {
      const patch: { title?: string; body?: string; image?: string | null; pinned?: boolean } = {};
      if (typeof body.title === "string") patch.title = body.title.trim().slice(0, 80) || "Untitled page";
      if (typeof body.body === "string") patch.body = body.body.slice(0, 6000);
      if (body.image === null) patch.image = null;
      else if (typeof body.image === "string" && body.image.startsWith("data:image/")) {
        if (body.image.length > MAX_IMAGE_CHARS) return fail("Photo is too large.");
        patch.image = body.image;
      }
      if (typeof body.pinned === "boolean") patch.pinned = body.pinned;
      const note = await db.updateNote(id, patch);
      return note ? json({ note }) : fail("Page not found.", 404);
    }
  }

  // ── Measurements ──
  if (path === "/api/measurements") {
    if (method === "GET") return json({ measurements: db.getMeasurements() });
    if (method === "POST") {
      const kind = typeof body.kind === "string" ? body.kind : "";
      const day = typeof body.day === "string" && isValidKey(body.day) ? body.day : todayKey();
      const value = Number(body.value);
      if (!METRIC_KINDS.includes(kind as (typeof METRIC_KINDS)[number])) return fail("Unknown metric.");
      const [min, max] = RANGES[kind];
      if (!Number.isFinite(value) || value < min || value > max) return fail(`Value must be between ${min} and ${max}.`);
      return json({ measurement: await db.logMeasurement(day, kind, Math.round(value * 10) / 10) }, 201);
    }
  }

  // ── Preferences ──
  if (path === "/api/prefs") {
    if (method === "GET") return json({ prefs: publicPrefs(db.getPrefs()) });
    if (method === "PATCH") {
      const patch: Partial<ReturnType<typeof db.getPrefs>> = {};
      if (typeof body.notifyEnabled === "boolean") patch.notifyEnabled = body.notifyEnabled;
      if (typeof body.hapticsEnabled === "boolean") patch.hapticsEnabled = body.hapticsEnabled;
      if (body.mode === "dark" || body.mode === "light") patch.mode = body.mode;
      if (typeof body.accent === "string") {
        const norm = normalizeAccent(body.accent);
        if (THEMES.some((t) => t.id === norm)) patch.accent = norm;
      }
      if (typeof body.username === "string") {
        const name = body.username.trim().slice(0, 24);
        if (name) patch.username = name;
      }
      return json({ prefs: publicPrefs(await db.updatePrefs(patch)) });
    }
  }

  // ── Backup / reset ──
  if (path === "/api/backup") {
    if (method === "GET") return json(db.backupAll());
    if (method === "POST") {
      if (!Array.isArray(body.habits)) return fail("That file is not a valid backup.");
      await db.restoreAll(body);
      return json({ ok: true });
    }
  }
  if (path === "/api/reset" && method === "POST") {
    await db.resetAllData();
    return json({ ok: true });
  }

  return fail("Not found.", 404);
}

let installed = false;

export function installLocalApi() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.pathname + input.search : input.url;
    if (!raw.startsWith("/api/")) return original(input, init);
    const url = new URL(raw, "http://local");
    const path = url.pathname.replace(/\/+$/, "");
    const method = (init?.method ?? "GET").toUpperCase();
    return route(path, method, url, init).catch((error) => {
      console.error("local api", path, error);
      return fail("Something went wrong on this phone.", 500);
    });
  };
}
