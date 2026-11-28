import { ensureServiceWorker } from "@/lib/notify";

/** Browser side of Web Push: subscribe this device so reminders arrive even when the app is closed. */

export type PushResult = "ok" | "unsupported" | "denied" | "no-key" | "error";

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function urlBase64ToUint8Array(base64: string) {
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export async function currentEndpoint(): Promise<string | null> {
  if (!pushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  } catch {
    return null;
  }
}

/** Subscribes this device and tells the server (no permission prompt — needs permission already granted). */
export async function syncPush(): Promise<PushResult> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission !== "granted") return "denied";
  try {
    const reg = await ensureServiceWorker();
    if (!reg) return "error";
    await navigator.serviceWorker.ready;

    const keyRes = await fetch("/api/push/key", { cache: "no-store" });
    if (!keyRes.ok) return "error";
    const { publicKey } = (await keyRes.json()) as { publicKey: string | null };
    if (!publicKey) return "no-key";

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
    return res.ok ? "ok" : "error";
  } catch {
    return "error";
  }
}

/** Asks for notification permission (must come from a tap), then subscribes. */
export async function enablePush(): Promise<PushResult> {
  if (typeof Notification === "undefined") return "unsupported";
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  return syncPush();
}
