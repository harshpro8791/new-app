"use client";

import { useEffect, useState } from "react";

import { CloseIcon } from "@/components/icons";
import { SUPPORT_LABEL } from "@/lib/config";
import { expiryKey, expiryMessage, expiryStage } from "@/lib/expiry";
import { ensureServiceWorker, notificationSupport, refreshNativePermission, requestNotificationPermission, showExpiryNotification } from "@/lib/notify";
import { isNative } from "@/lib/native-notify";
import { enablePush } from "@/lib/push-client";
import type { AccountInfo } from "@/lib/types";

type Props = {
  account: AccountInfo;
  onToast: (message: string) => void;
};

/**
 * "Your subscription is getting over soon — tomorrow."
 * Shows a banner in the app and fires a system notification once per reminder stage
 * (2 days left, tomorrow, today, last hours). Background reminders for a closed app come
 * from the server (Web Push) once the user has tapped "Enable".
 */
export default function ExpiryBanner({ account, onToast }: Props) {
  const [now, setNow] = useState<Date | null>(null);
  const [perm, setPerm] = useState<ReturnType<typeof notificationSupport>>("unsupported");
  const [dismissedStage, setDismissedStage] = useState<string | null>(null);
  const [asked, setAsked] = useState(true);

  const askKey = `hs-alerts-asked:${account.username}`;

  useEffect(() => {
    // State is set from timer callbacks (not synchronously) so the first paint matches the server.
    void refreshNativePermission().then(() => setPerm(notificationSupport()));
    const first = setTimeout(() => {
      setNow(new Date());
      setPerm(notificationSupport());
      try {
        setAsked(localStorage.getItem(askKey) === "1");
      } catch {
        setAsked(false);
      }
    }, 0);
    void ensureServiceWorker();
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [askKey]);

  const stage = now && account.expiresAt ? expiryStage(account.expiresAt, account.plan, now) : null;

  // Fire the system notification once per reminder stage per device.
  useEffect(() => {
    if (!stage || stage === "expired" || !account.expiresAt || perm !== "granted") return;
    const key = `hs-expiry-notified:${account.username}:${expiryKey(account.expiresAt)}:${stage}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      /* private mode — worst case the user gets it again next time */
    }
    const message = expiryMessage(stage, account.expiresAt, new Date());
    void ensureServiceWorker().then(() => showExpiryNotification(message.title, message.body));
  }, [stage, perm, account.expiresAt, account.username]);

  const markAsked = () => {
    setAsked(true);
    try {
      localStorage.setItem(askKey, "1");
    } catch {
      /* ignore */
    }
  };

  const enable = async () => {
    let result: Awaited<ReturnType<typeof enablePush>>;
    if (isNative()) {
      result = (await requestNotificationPermission()) === "granted" ? "ok" : "denied";
      window.dispatchEvent(new Event("hs-notif-perm"));
    } else {
      result = await enablePush();
    }
    setPerm(notificationSupport());
    if (result === "ok" || result === "no-key") onToast("Subscription reminders on 🔔");
    else if (result === "denied") onToast("Allow notifications in your browser settings.");
    else if (result === "unsupported") onToast("This browser can't show notifications.");
    else onToast("Could not turn on reminders.");
    markAsked();
  };

  if (!now) return null;

  if (stage && stage !== "expired" && account.expiresAt && dismissedStage !== stage) {
    const message = expiryMessage(stage, account.expiresAt, now);
    const danger = message.tone === "danger";
    return (
      <div
        role="status"
        className={`animate-rise mx-5 mb-2 rounded-2xl border px-3.5 py-2.5 ${
          danger ? "border-[#ff5f6d]/50 bg-[#ff5f6d]/10" : "border-[#f5b94d]/50 bg-[#f5b94d]/10"
        }`}
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold app-tx">{message.title}</p>
            <p className="mt-0.5 text-[10.5px] leading-snug app-soft">{message.body}</p>
            <p className="mt-1 text-[10.5px] font-semibold app-ac-tx">Renew: {SUPPORT_LABEL}</p>
            {perm === "default" ? (
              <button
                type="button"
                onClick={() => void enable()}
                className="tap mt-2 rounded-full app-ac px-3 py-1.5 text-[10.5px] font-semibold app-onac"
              >
                🔔 Turn on reminders
              </button>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setDismissedStage(stage)}
            className="tap grid h-6 w-6 shrink-0 place-items-center rounded-full app-card2 app-soft"
          >
            <CloseIcon className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  // One-time nudge so reminders are set up long before the subscription runs low.
  if (!stage && perm === "default" && !account.lifetime && !asked) {
    return (
      <div className="animate-rise mx-5 mb-2 flex items-center gap-2.5 rounded-2xl border app-line app-card px-3.5 py-2.5">
        <span className="text-[15px]">🔔</span>
        <p className="min-w-0 flex-1 text-[10.5px] leading-snug app-soft">
          Get a reminder before your subscription ends — never lose your streak access.
        </p>
        <button
          type="button"
          onClick={() => void enable()}
          className="tap shrink-0 rounded-full app-ac px-3 py-1.5 text-[10.5px] font-semibold app-onac"
        >
          Enable
        </button>
        <button
          type="button"
          aria-label="Not now"
          onClick={markAsked}
          className="tap grid h-6 w-6 shrink-0 place-items-center rounded-full app-card2 app-soft"
        >
          <CloseIcon className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return null;
}
