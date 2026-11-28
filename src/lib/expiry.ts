import { APP_TZ } from "@/lib/config";

/**
 * Subscription-expiry reminder logic. Pure functions, shared by the browser
 * (in-app banner + notifications) and the server (push reminders cron), so
 * both always agree on what "tomorrow" means.
 */

export type ExpiryStage = "two-days" | "tomorrow" | "today" | "hours" | "expired";

const HOUR = 3_600_000;
/** Final alert window: "your subscription ends in 2h 10m". */
export const HOURS_WINDOW = 3 * HOUR;

function dayNumber(date: Date): number {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function hourInAppTz(date: Date): number {
  const h = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TZ,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return Number(h) % 24;
}

/**
 * Which reminder applies right now?
 *  - two-days: expires the day after tomorrow
 *  - tomorrow: expires tomorrow
 *  - today:    expires later today
 *  - hours:    less than 3 hours left
 *  - expired:  already over
 * Lifetime plans (expiresAt = null) never get a stage. 1-day trials skip the
 * "days" reminders (they would fire instantly) and only get the final-hours alert.
 */
export function expiryStage(
  expiresAt: Date | string | null | undefined,
  plan: string | null | undefined,
  now: Date = new Date(),
): ExpiryStage | null {
  if (!expiresAt) return null;
  const end = new Date(expiresAt);
  const ms = end.getTime() - now.getTime();
  if (ms <= 0) return "expired";
  if (ms <= HOURS_WINDOW) return "hours";
  if (plan === "trial") return null;
  const diff = dayNumber(end) - dayNumber(now);
  if (diff <= 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === 2) return "two-days";
  return null;
}

/** Stable key for "this particular expiry date" — renewing produces a new key. */
export function expiryKey(expiresAt: Date | string): string {
  return new Date(expiresAt).toISOString();
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(date));
}

export function formatTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date(date))
    .toUpperCase();
}

function formatDay(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TZ,
    day: "numeric",
    month: "short",
  }).format(new Date(date));
}

/** "2d 4h", "5h 12m", "42m". */
export function timeLeftText(ms: number): string {
  if (ms <= 0) return "expired";
  const totalMin = Math.max(1, Math.floor(ms / 60_000));
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d >= 1) return `${d}d ${h}h`;
  if (h >= 1) return `${h}h ${m}m`;
  return `${m}m`;
}

export type ExpiryMessage = {
  title: string;
  body: string;
  tone: "warn" | "danger";
};

export function expiryMessage(
  stage: ExpiryStage,
  expiresAt: Date | string,
  now: Date = new Date(),
): ExpiryMessage {
  const end = new Date(expiresAt);
  switch (stage) {
    case "two-days":
      return {
        title: "Subscription ending soon ⏳",
        body: `Your subscription is getting over soon — only 2 days left (ends ${formatDay(end)}). Renew to keep your streaks safe.`,
        tone: "warn",
      };
    case "tomorrow":
      return {
        title: "Subscription ends tomorrow ⚠️",
        body: `Your subscription is getting over soon — tomorrow at ${formatTime(end)}. Renew today so you don't lose access.`,
        tone: "danger",
      };
    case "today":
      return {
        title: "Subscription ends today ⚠️",
        body: `Your subscription is getting over today at ${formatTime(end)}. Renew now to keep your streaks going.`,
        tone: "danger",
      };
    case "hours":
      return {
        title: "Last hours of your subscription 🔴",
        body: `Your subscription ends in ${timeLeftText(end.getTime() - now.getTime())}. Renew now to avoid losing access.`,
        tone: "danger",
      };
    case "expired":
    default:
      return {
        title: "Subscription expired",
        body: "Your subscription has expired. Renew to continue using the app.",
        tone: "danger",
      };
  }
}
