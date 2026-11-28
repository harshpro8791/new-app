export type HabitLogs = Record<string, number>;

export type Habit = {
  id: number;
  name: string;
  emoji: string;
  color: string;
  attr: string;
  goal: number;
  sortOrder: number;
  archived: boolean;
  logs: HabitLogs;
};

export type AppState = {
  habits: Habit[];
  today: string;
};

export type HabitDraft = {
  name: string;
  emoji: string;
  color: string;
  goal: number;
  attr?: string;
};

export type FocusSession = {
  id: number;
  mode: string;
  seconds: number;
  createdAt: string;
};

export type Note = {
  id: number;
  title: string;
  body: string;
  image: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Measurement = {
  id: number;
  day: string;
  kind: string;
  value: number;
};

export type Tab = "today" | "grid" | "focus" | "stats" | "habits" | "you";

export type Prefs = {
  mode: string;
  accent: string;
  username: string;
  notifyEnabled: boolean;
  hapticsEnabled: boolean;
};


/** The signed-in person's subscription, as the browser sees it. */
export type AccountInfo = {
  username: string;
  plan: string;
  planLabel: string;
  /** ISO timestamp, or null for a lifetime plan. */
  expiresAt: string | null;
  lifetime: boolean;
  /** Admin accounts see an "Admin panel" button. */
  isAdmin: boolean;
};

export const METRIC_KINDS = ["weight", "sleep", "water", "mood", "energy"] as const;
