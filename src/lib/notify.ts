import { cancelNative, isNative, nativePermission, nativeRequest, scheduleNative, testNative, type NativeAccount, type NativePerm } from "@/lib/native-notify";
import { MENTORS, randomMentorQuote, type Mentor } from "@/lib/quotes";

// On the Android APK the phone delivers notifications itself (see native-notify.ts).
let nativePerm: NativePerm = "default";

export async function refreshNativePermission() {
  if (isNative()) nativePerm = await nativePermission();
}

/** Re-plans the phone's notifications. Returns false on the web (where the old in-page loop is used). */
export async function syncNotifications(quotes: boolean, account: NativeAccount): Promise<boolean> {
  if (!isNative()) return false;
  await refreshNativePermission();
  if (nativePerm !== "granted") await cancelNative();
  else await scheduleNative({ quotes, account });
  return true;
}

let reg: ServiceWorkerRegistration | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;

export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    reg = await navigator.serviceWorker.register("/sw.js");
    return reg;
  } catch {
    return null;
  }
}

export function notificationSupport(): "unsupported" | NotificationPermission {
  if (isNative()) return nativePerm;
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<"unsupported" | NotificationPermission> {
  if (isNative()) {
    nativePerm = await nativeRequest();
    return nativePerm;
  }
  if (typeof Notification === "undefined") return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

function iconFor(mentor: Mentor): string {
  const path = mentor.image ?? (mentor.gender === "boy" ? "images/char-jin.png" : "images/char-girl.png");
  return new URL(path, window.location.origin).href;
}

export function showQuoteNotification(mentor: Mentor, quote: string) {
  if (isNative()) return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const title = `${mentor.name} · ${mentor.title}`;
  const icon = iconFor(mentor);
  const payload = { type: "show-quote", title, body: quote, icon };
  if (reg?.active) {
    reg.active.postMessage(payload);
    return;
  }
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage(payload);
    return;
  }
  try {
    new Notification(title, { body: quote, icon, badge: icon, tag: "ritual-quote" });
  } catch {
    /* ignore */
  }
}

/** Subscription reminder shown by this device itself (used while the app is open). */
export function showExpiryNotification(title: string, body: string): boolean {
  if (isNative()) return false;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  const payload = { type: "show-expiry", title, body };
  if (reg?.active) {
    reg.active.postMessage(payload);
    return true;
  }
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage(payload);
    return true;
  }
  try {
    new Notification(title, { body, tag: "subscription-expiry" });
    return true;
  } catch {
    return false;
  }
}

export function sendRandomQuoteNotification() {
  if (isNative()) {
    void testNative();
    return;
  }
  const { mentor, quote } = randomMentorQuote();
  showQuoteNotification(mentor, quote);
}

/** Random ambient notifications while the app is open. */
export function startNotificationLoop() {
  if (isNative()) return;
  stopNotificationLoop();
  running = true;
  const tick = () => {
    if (!running) return;
    sendRandomQuoteNotification();
    timer = setTimeout(tick, 90_000 + Math.random() * 150_000);
  };
  timer = setTimeout(tick, 25_000 + Math.random() * 35_000);
}

export function stopNotificationLoop() {
  running = false;
  if (timer) clearTimeout(timer);
  timer = null;
}

export { MENTORS };
