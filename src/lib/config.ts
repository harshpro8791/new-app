/** App-wide settings for the subscription system. */

/** Calendar days ("tomorrow", "today") are counted in this timezone. */
export const APP_TZ = "Asia/Kolkata";

/** How long a login stays valid on a device. */
export const SESSION_DAYS = 30;

/**
 * Your contact, shown on the login / expired screens (just the contact, e.g. "Telegram @yourhandle").
 * Change this text (or set NEXT_PUBLIC_SUPPORT_LABEL) to your Telegram / Instagram handle.
 */
export const SUPPORT_LABEL =
  process.env.NEXT_PUBLIC_SUPPORT_LABEL ?? "Message the seller on Telegram or Instagram";

/** Reminders are only pushed between these hours (APP_TZ) so nobody is woken at night. */
export const QUIET_HOURS = { from: 9, to: 22 };
