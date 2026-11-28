import { Capacitor } from "@capacitor/core";
import { LocalNotifications, type LocalNotificationSchema } from "@capacitor/local-notifications";

import { expiryMessage, expiryStage } from "@/lib/expiry";
import { MENTORS } from "@/lib/quotes";

/**
 * Notifications that the phone itself delivers, even when the app is closed (Android APK only).
 * The app schedules a batch ahead of time every time it is opened.
 */

export type NativePerm = "granted" | "denied" | "default";
export type NativeAccount = { expiresAt: string | null; plan: string; lifetime: boolean };

const CHANNEL = "habits";
const QUOTE_DAYS = 14;
const QUOTE_ID_BASE = 1000;
const EXPIRY_ID_BASE = 10;
// Four time slots a day, a random minute inside each one.
const SLOTS: Array<[number, number]> = [[9, 12], [12, 15], [15, 18], [18, 21]];

export const isNative = () => typeof window !== "undefined" && Capacitor.isNativePlatform();

function toPerm(display: string): NativePerm {
  return display === "granted" ? "granted" : display === "denied" ? "denied" : "default";
}

export async function nativePermission(): Promise<NativePerm> {
  try {
    return toPerm((await LocalNotifications.checkPermissions()).display);
  } catch {
    return "denied";
  }
}

export async function nativeRequest(): Promise<NativePerm> {
  try {
    return toPerm((await LocalNotifications.requestPermissions()).display);
  } catch {
    return "denied";
  }
}

async function ensureChannel() {
  try {
    await LocalNotifications.createChannel({ id: CHANNEL, name: "Reminders & quotes", importance: 4, visibility: 1 });
  } catch {
    /* not Android, or already there */
  }
}

export async function cancelNative() {
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
  } catch {
    /* ignore */
  }
}

function pickQuote(): { title: string; body: string } {
  const mentor = MENTORS[Math.floor(Math.random() * MENTORS.length)];
  const quote = mentor.quotes[Math.floor(Math.random() * mentor.quotes.length)];
  return { title: `${mentor.name} · ${mentor.title}`, body: quote };
}

function note(id: number, title: string, body: string, at: Date): LocalNotificationSchema {
  return { id, title, body, channelId: CHANNEL, schedule: { at, allowWhileIdle: true } };
}

function expiryNotes(account: NativeAccount, now: Date): LocalNotificationSchema[] {
  if (account.lifetime || !account.expiresAt) return [];
  const end = new Date(account.expiresAt);
  const at = (days: number, hour: number) => {
    const d = new Date(end);
    d.setDate(d.getDate() - days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const hour = 3_600_000;
  const times = [at(2, 10), at(1, 10), at(0, 9), new Date(end.getTime() - 3 * hour), new Date(end.getTime() - hour)];
  const out: LocalNotificationSchema[] = [];
  let id = EXPIRY_ID_BASE;
  for (const when of times) {
    if (when.getTime() <= now.getTime() + 60_000 || when.getTime() >= end.getTime()) continue;
    const stage = expiryStage(end, account.plan, when);
    if (!stage || stage === "expired") continue;
    const message = expiryMessage(stage, end, when);
    out.push(note(id, message.title, message.body, when));
    id += 1;
  }
  out.push(note(id, "Your pass has ended", "Get a new password to keep going — your habits and streaks are safe.", end));
  return out.filter((n) => (n.schedule?.at?.getTime() ?? 0) > now.getTime() + 60_000);
}

function quoteNotes(now: Date): LocalNotificationSchema[] {
  const out: LocalNotificationSchema[] = [];
  let id = QUOTE_ID_BASE;
  for (let day = 0; day < QUOTE_DAYS; day += 1) {
    for (const [from, to] of SLOTS) {
      const when = new Date(now);
      when.setDate(now.getDate() + day);
      when.setHours(from, Math.floor(Math.random() * (to - from) * 60), 0, 0);
      if (when.getTime() <= now.getTime() + 60_000) continue;
      const q = pickQuote();
      out.push(note(id, q.title, q.body, when));
      id += 1;
    }
  }
  return out;
}

/** Replaces everything that was scheduled before with a fresh batch. */
export async function scheduleNative(opts: { quotes: boolean; account: NativeAccount }) {
  const now = new Date();
  await cancelNative();
  await ensureChannel();
  const list = [...expiryNotes(opts.account, now), ...(opts.quotes ? quoteNotes(now) : [])];
  if (list.length === 0) return;
  try {
    await LocalNotifications.schedule({ notifications: list });
  } catch {
    /* ignore */
  }
}

/** Fires one quote a few seconds from now (for the "test" button). */
export async function testNative() {
  await ensureChannel();
  const q = pickQuote();
  try {
    await LocalNotifications.schedule({
      notifications: [note(9, q.title, q.body, new Date(Date.now() + 3000))],
    });
  } catch {
    /* ignore */
  }
}
