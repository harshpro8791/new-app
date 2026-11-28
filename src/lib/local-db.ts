import { idbGet, idbSet } from "@/lib/idb";
import { addDays, isValidKey } from "@/lib/dates";
import { HABIT_COLORS } from "@/lib/habit-utils";
import { METRIC_KINDS, type AppState, type Habit, type HabitDraft, type Note } from "@/lib/types";
import { isAttr } from "@/lib/xp";

/**
 * All habit data lives on the phone (IndexedDB), one private set per login ID.
 * These functions mirror what the old server queries did, so the screens did not need to change.
 */

export const LOG_WINDOW_DAYS = 180;

type HabitRow = {
  id: number; name: string; emoji: string; color: string; attr: string;
  goal: number; sortOrder: number; archived: boolean; createdAt: string;
};
type LogRow = { habitId: number; day: string; count: number };
type MeasureRow = { id: number; day: string; kind: string; value: number };
type FocusRow = { id: number; mode: string; seconds: number; createdAt: string };
type PrefsRow = { mode: string; accent: string; username: string; notifyEnabled: boolean; hapticsEnabled: boolean };

type Store = {
  user: string;
  habits: HabitRow[];
  logs: LogRow[];
  notes: Note[];
  measures: MeasureRow[];
  focus: FocusRow[];
  prefs: PrefsRow;
  seq: number;
};

type Key = Exclude<keyof Store, "user">;

let S: Store | null = null;

export function openedFor(): string | null {
  return S?.user ?? null;
}

function store(): Store {
  if (!S) throw new Error("Store is not open");
  return S;
}

export async function openUser(user: string): Promise<void> {
  const get = async <T,>(key: Key, fallback: T): Promise<T> => ((await idbGet<T>(`u:${user}:${key}`)) ?? fallback);
  S = {
    user,
    habits: await get("habits", []),
    logs: await get("logs", []),
    notes: await get("notes", []),
    measures: await get("measures", []),
    focus: await get("focus", []),
    prefs: await get("prefs", {
      mode: "dark",
      accent: "amber",
      username: user.slice(0, 24),
      notifyEnabled: false,
      hapticsEnabled: true,
    }),
    seq: await get("seq", 0),
  };
}

async function save(...keys: Key[]): Promise<void> {
  const s = store();
  await Promise.all([...new Set<Key>([...keys, "seq"])].map((k) => idbSet(`u:${s.user}:${k}`, s[k])));
}

function nextId(): number {
  const s = store();
  s.seq += 1;
  return s.seq;
}

const nowIso = () => new Date().toISOString();

// ── Habits ──────────────────────────────────────────────────────────────

function mapHabit(row: HabitRow, logs: Record<string, number>): Habit {
  return {
    id: row.id, name: row.name, emoji: row.emoji, color: row.color, attr: row.attr,
    goal: row.goal, sortOrder: row.sortOrder, archived: row.archived, logs,
  };
}

export function getState(day: string): AppState {
  const s = store();
  const rows = s.habits.filter((h) => !h.archived).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  const from = addDays(day, -LOG_WINDOW_DAYS);
  const byHabit = new Map<number, Record<string, number>>();
  for (const log of s.logs) {
    if (log.day < from) continue;
    const bucket = byHabit.get(log.habitId) ?? {};
    bucket[log.day] = log.count;
    byHabit.set(log.habitId, bucket);
  }
  return { habits: rows.map((h) => mapHabit(h, byHabit.get(h.id) ?? {})), today: day };
}

export async function createHabit(draft: HabitDraft): Promise<Habit> {
  const s = store();
  const maxOrder = s.habits.reduce((m, h) => Math.max(m, h.sortOrder), -1);
  const row: HabitRow = {
    id: nextId(), name: draft.name, emoji: draft.emoji, color: draft.color, attr: draft.attr ?? "core",
    goal: draft.goal, sortOrder: maxOrder + 1, archived: false, createdAt: nowIso(),
  };
  s.habits.push(row);
  await save("habits");
  return mapHabit(row, {});
}

export async function updateHabit(id: number, patch: Partial<HabitDraft> & { archived?: boolean }): Promise<boolean> {
  const row = store().habits.find((h) => h.id === id);
  if (!row) return false;
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.emoji !== undefined) row.emoji = patch.emoji;
  if (patch.color !== undefined) row.color = patch.color;
  if (patch.attr !== undefined) row.attr = patch.attr;
  if (patch.goal !== undefined) row.goal = patch.goal;
  if (patch.archived !== undefined) row.archived = patch.archived;
  await save("habits");
  return true;
}

export async function deleteHabit(id: number): Promise<boolean> {
  const s = store();
  const before = s.habits.length;
  s.habits = s.habits.filter((h) => h.id !== id);
  if (s.habits.length === before) return false;
  s.logs = s.logs.filter((l) => l.habitId !== id);
  await save("habits", "logs");
  return true;
}

export async function toggleHabitLog(id: number, day: string): Promise<{ count: number; goal: number } | null> {
  const s = store();
  const habit = s.habits.find((h) => h.id === id);
  if (!habit) return null;
  const goal = Math.max(1, habit.goal);
  const existing = s.logs.find((l) => l.habitId === id && l.day === day);
  const current = existing?.count ?? 0;

  if (current >= goal) {
    s.logs = s.logs.filter((l) => !(l.habitId === id && l.day === day));
    await save("logs");
    return { count: 0, goal };
  }
  const next = current + 1;
  if (existing) existing.count = next;
  else s.logs.push({ habitId: id, day, count: next });
  await save("logs");
  return { count: next, goal };
}

// ── Focus ───────────────────────────────────────────────────────────────

export function getFocusSessions(limit = 200): FocusRow[] {
  return [...store().focus].sort((a, b) => b.id - a.id).slice(0, limit);
}

export async function logFocusSession(mode: string, seconds: number): Promise<{ id: number }> {
  const row: FocusRow = { id: nextId(), mode, seconds, createdAt: nowIso() };
  store().focus.push(row);
  await save("focus");
  return { id: row.id };
}

// ── Notebook ────────────────────────────────────────────────────────────

export function getNotes(): Note[] {
  return [...store().notes].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
  );
}

export async function createNote(input: { title: string; body: string; image: string | null }): Promise<Note> {
  const stamp = nowIso();
  const note: Note = { id: nextId(), title: input.title, body: input.body, image: input.image, pinned: false, createdAt: stamp, updatedAt: stamp };
  store().notes.push(note);
  await save("notes");
  return note;
}

export async function updateNote(
  id: number,
  patch: { title?: string; body?: string; image?: string | null; pinned?: boolean },
): Promise<Note | null> {
  const note = store().notes.find((n) => n.id === id);
  if (!note) return null;
  if (patch.title !== undefined) note.title = patch.title;
  if (patch.body !== undefined) note.body = patch.body;
  if (patch.image !== undefined) note.image = patch.image;
  if (patch.pinned !== undefined) note.pinned = patch.pinned;
  note.updatedAt = nowIso();
  await save("notes");
  return note;
}

export async function deleteNote(id: number): Promise<boolean> {
  const s = store();
  const before = s.notes.length;
  s.notes = s.notes.filter((n) => n.id !== id);
  if (s.notes.length === before) return false;
  await save("notes");
  return true;
}

// ── Measurements ────────────────────────────────────────────────────────

export function getMeasurements(limit = 400): MeasureRow[] {
  return [...store().measures].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id).slice(0, limit);
}

export async function logMeasurement(day: string, kind: string, value: number): Promise<MeasureRow> {
  const s = store();
  let row = s.measures.find((m) => m.day === day && m.kind === kind);
  if (row) row.value = value;
  else {
    row = { id: nextId(), day, kind, value };
    s.measures.push(row);
  }
  await save("measures");
  return row;
}

// ── Preferences ─────────────────────────────────────────────────────────

export function getPrefs(): PrefsRow {
  return store().prefs;
}

export async function updatePrefs(patch: Partial<PrefsRow>): Promise<PrefsRow> {
  const s = store();
  s.prefs = { ...s.prefs, ...patch };
  await save("prefs");
  return s.prefs;
}

// ── Backup / restore / reset ────────────────────────────────────────────

export function backupAll() {
  const s = store();
  return {
    version: 2,
    exportedAt: nowIso(),
    habits: s.habits,
    habitLogs: s.logs,
    notes: s.notes,
    measurements: s.measures,
    focusSessions: s.focus,
    prefs: { mode: s.prefs.mode, accent: s.prefs.accent, username: s.prefs.username },
  };
}

type Raw = Record<string, unknown>;
const LIMITS = { habits: 200, habitLogs: 60_000, notes: 500, measurements: 20_000, focusSessions: 20_000 };
const MAX_IMAGE_CHARS = 700_000;

function records(value: unknown, limit: number): Raw[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, limit).filter((i): i is Raw => typeof i === "object" && i !== null && !Array.isArray(i));
}

function validIso(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") return nowIso();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? nowIso() : d.toISOString();
}

function dayOf(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const day = value.slice(0, 10);
  return isValidKey(day) ? day : null;
}

/** Replaces this phone's data with an uploaded backup; every field is checked and re-numbered. */
export async function restoreAll(data: Raw): Promise<void> {
  const s = store();
  s.habits = [];
  s.logs = [];
  s.notes = [];
  s.measures = [];
  s.focus = [];

  const idMap = new Map<number, number>();
  records(data.habits, LIMITS.habits).forEach((item, index) => {
    const name = typeof item.name === "string" ? item.name.trim().replace(/\s+/g, " ").slice(0, 60) : "";
    if (!name) return;
    const goalRaw = Number(item.goal ?? 1);
    const row: HabitRow = {
      id: nextId(),
      name,
      emoji: typeof item.emoji === "string" && item.emoji.length <= 8 ? item.emoji : "✨",
      color: typeof item.color === "string" && HABIT_COLORS.some((c) => c.id === item.color) ? item.color : "lime",
      attr: typeof item.attr === "string" && isAttr(item.attr) ? item.attr : "core",
      goal: Number.isFinite(goalRaw) ? Math.min(12, Math.max(1, Math.round(goalRaw))) : 1,
      sortOrder: Number.isInteger(item.sortOrder) ? (item.sortOrder as number) : index,
      archived: item.archived === true,
      createdAt: validIso(item.createdAt),
    };
    s.habits.push(row);
    if (typeof item.id === "number") idMap.set(item.id, row.id);
  });

  const seen = new Set<string>();
  for (const item of records(data.habitLogs, LIMITS.habitLogs)) {
    const habitId = typeof item.habitId === "number" ? idMap.get(item.habitId) : undefined;
    const day = dayOf(item.day);
    const count = Math.round(Number(item.count));
    if (!habitId || !day || !Number.isFinite(count) || count < 1 || seen.has(`${habitId}|${day}`)) continue;
    seen.add(`${habitId}|${day}`);
    s.logs.push({ habitId, day, count: Math.min(50, count) });
  }

  for (const item of records(data.notes, LIMITS.notes)) {
    s.notes.push({
      id: nextId(),
      title: (typeof item.title === "string" ? item.title.trim().slice(0, 80) : "") || "Untitled page",
      body: typeof item.body === "string" ? item.body.slice(0, 6000) : "",
      image:
        typeof item.image === "string" && item.image.startsWith("data:image/") && item.image.length <= MAX_IMAGE_CHARS
          ? item.image
          : null,
      pinned: item.pinned === true,
      createdAt: validIso(item.createdAt),
      updatedAt: validIso(item.updatedAt),
    });
  }

  const seenM = new Set<string>();
  for (const item of records(data.measurements, LIMITS.measurements)) {
    const day = dayOf(item.day);
    const value = Number(item.value);
    if (!day || !Number.isFinite(value)) continue;
    if (typeof item.kind !== "string" || !METRIC_KINDS.includes(item.kind as (typeof METRIC_KINDS)[number])) continue;
    if (seenM.has(`${day}|${item.kind}`)) continue;
    seenM.add(`${day}|${item.kind}`);
    s.measures.push({ id: nextId(), day, kind: item.kind, value });
  }

  for (const item of records(data.focusSessions, LIMITS.focusSessions)) {
    const seconds = Math.round(Number(item.seconds));
    if (!Number.isFinite(seconds) || seconds < 5 || seconds > 12 * 3600) continue;
    s.focus.push({ id: nextId(), mode: item.mode === "free" ? "free" : "pomodoro", seconds, createdAt: validIso(item.createdAt) });
  }

  await save("habits", "logs", "notes", "measures", "focus");
}

/** Wipes habits, logs, notes, metrics and focus history (keeps preferences). */
export async function resetAllData(): Promise<void> {
  const s = store();
  s.habits = [];
  s.logs = [];
  s.notes = [];
  s.measures = [];
  s.focus = [];
  await save("habits", "logs", "notes", "measures", "focus");
}
