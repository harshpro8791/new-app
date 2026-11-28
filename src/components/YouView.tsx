"use client";

import { useEffect, useRef, useState } from "react";

import { LockIcon, UserIcon } from "@/components/icons";
import { THEMES } from "@/lib/themes";
import { HAPTIC, haptic } from "@/lib/haptics";
import { SUPPORT_LABEL } from "@/lib/config";
import { expiryStage, formatDateTime, timeLeftText } from "@/lib/expiry";
import {
  ensureServiceWorker,
  notificationSupport,
  requestNotificationPermission,
  sendRandomQuoteNotification,
} from "@/lib/notify";
import { currentEndpoint, enablePush } from "@/lib/push-client";
import type { AccountInfo, Prefs } from "@/lib/types";

type Props = {
  prefs: Prefs;
  level: number;
  rank: { code: string; title: string; color: string };
  onToast: (message: string) => void;
  onPrefsUpdated: () => void;
  onRestored: () => void;
  account: AccountInfo;
  onSignOut: () => void;
  onOpenAdmin?: () => void;
};

function expiryText(expiresAt: string | null): string {
  if (!expiresAt) return "Never expires";
  const ms = new Date(expiresAt).getTime() - Date.now();
  return ms <= 0 ? "Expired" : `${timeLeftText(ms)} left`;
}

export default function YouView({ prefs, level, rank, onToast, onPrefsUpdated, onRestored, account, onSignOut, onOpenAdmin }: Props) {
  const [nameDraft, setNameDraft] = useState(prefs.username);
  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [alertsOn, setAlertsOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const patchPrefs = async (patch: Record<string, string | boolean>) => {
    try {
      const res = await fetch("/api/prefs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) onPrefsUpdated();
    } catch {
      onToast("Could not save preference.");
    }
  };

  const exportBackup = async () => {
    try {
      const res = await fetch("/api/backup", { cache: "no-store" });
      if (!res.ok) throw new Error("export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `habits-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast("Backup downloaded 💾");
    } catch {
      onToast("Could not export backup.");
    }
  };

  const importBackup = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as Record<string, unknown>;
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("restore failed");
      onRestored();
      onToast("Backup restored ✅");
    } catch {
      onToast("That file is not a valid backup.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let alive = true;
    void currentEndpoint().then((endpoint) => {
      if (alive) setAlertsOn(endpoint !== null && notificationSupport() === "granted");
    });
    return () => {
      alive = false;
    };
  }, []);

  const changePassword = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: curPw, next: newPw }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onToast(data.error ?? "Could not change the password.");
        return;
      }
      setPwOpen(false);
      setCurPw("");
      setNewPw("");
      haptic(HAPTIC.success);
      onToast("Password changed ✅ Other devices were signed out.");
    } catch {
      onToast("Could not change the password.");
    } finally {
      setBusy(false);
    }
  };

  const enableAlerts = async () => {
    const result = await enablePush();
    if (result === "ok") {
      setAlertsOn(true);
      onToast("Subscription reminders on 🔔");
    } else if (result === "no-key") {
      onToast("Notifications allowed — they'll show while the app is open.");
    } else if (result === "denied") {
      onToast("Allow notifications in your phone settings.");
    } else if (result === "unsupported") {
      onToast("This browser can't show notifications.");
    } else {
      onToast("Could not turn on reminders.");
    }
  };

  const toggleNotify = async () => {
    if (prefs.notifyEnabled) {
      await patchPrefs({ notifyEnabled: false });
      onToast("Notifications off");
      return;
    }
    const perm = await requestNotificationPermission();
    if (perm === "granted") {
      await ensureServiceWorker();
      await patchPrefs({ notifyEnabled: true });
      window.dispatchEvent(new Event("hs-notif-perm"));
      onToast("Notifications on 🔔");
    } else {
      onToast(perm === "unsupported" ? "Notifications not supported here." : "Permission denied — allow in browser settings.");
    }
  };

  const clearData = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error("reset failed");
      setConfirmClear(false);
      onRestored();
      haptic(HAPTIC.success);
      onToast("All data cleared 🧹");
    } catch {
      onToast("Could not clear data.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast("Copied 📋");
    } catch {
      onToast("Copy not available.");
    }
  };

  const stage = account.expiresAt ? expiryStage(account.expiresAt, account.plan) : null;
  const endingSoon = stage !== null && stage !== "expired";

  return (
    <div className="animate-rise min-h-full app-bg px-5 pb-6 pt-2 app-tx">
      <header className="py-2">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.28em] app-ac-tx">Account</p>
        <h1 className="mt-1 text-[20px] font-semibold tracking-[-0.01em]">You</h1>
      </header>

      {/* Profile */}
      <section className="rounded-[24px] border app-line app-card p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl app-ac app-onac">
            <UserIcon className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-semibold">{prefs.username}</p>
            <p className="text-[10.5px] app-soft">
              Level {level} · Rank {rank.code} {rank.title}
            </p>
          </div>
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: rank.color }} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={24}
            placeholder="username"
            className="min-w-0 flex-1 rounded-full border app-line app-card2 px-3 py-2 text-[12px] font-semibold outline-none"
          />
          <button
            type="button"
            onClick={() => {
              void patchPrefs({ username: nameDraft });
              onToast("Username saved");
            }}
            className="tap rounded-full app-ac px-4 py-2 text-[11.5px] font-semibold app-onac"
          >
            Save
          </button>
        </div>
        <p className="mt-2 text-[9.5px] app-faint">
          This is the name shown in the app. Your login ID stays the same.
        </p>
      </section>

      {/* Appearance */}
      <section className="mt-3 rounded-[24px] border app-line app-card p-4">
        <h2 className="text-[14px] font-semibold">Theme & colour</h2>
        <p className="mt-0.5 text-[10px] app-soft">Every shade re-derives cleanly — no mixed palettes.</p>

        <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl app-card2 p-1">
          {[
            { id: "dark", label: "⬛ Black" },
            { id: "light", label: "⬜ White" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => void patchPrefs({ mode: m.id })}
              className={`tap rounded-xl py-2 text-[12px] font-semibold ${
                prefs.mode === m.id ? "app-ac app-onac" : "app-soft"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {THEMES.map((t) => {
            const selected = prefs.accent === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => void patchPrefs({ accent: t.id })}
                className={`tap rounded-[18px] border p-2.5 text-left ${
                  selected ? "app-acbd app-acsoft" : "app-line app-card2"
                }`}
              >
                <span className="flex h-8 w-full overflow-hidden rounded-full border app-line">
                  {t.stops.map((stop, i) => (
                    <span key={i} className="h-full flex-1" style={{ background: stop }} />
                  ))}
                </span>
                <span className="mt-2 flex items-center justify-between gap-1">
                  <span className={`truncate text-[12px] font-semibold ${selected ? "app-ac-tx" : ""}`}>
                    {t.name}
                  </span>
                  {selected ? (
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full app-ac text-[9px] app-onac">✓</span>
                  ) : t.premium ? (
                    <span className="shrink-0 text-[11px]">👑</span>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-[9.5px] app-soft">{t.sub}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[9.5px] app-faint">
          👑 = premium theme — included with your subscription.
        </p>
      </section>

      {/* Backup */}
      <section className="mt-3 rounded-[24px] border app-line app-card p-4">
        <h2 className="text-[14px] font-semibold">Backup data</h2>
        <p className="mt-0.5 text-[10px] app-soft">Habits, logs, notes, metrics & focus history in one file.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void exportBackup()}
            className="tap rounded-2xl app-ac py-2.5 text-[12px] font-semibold app-onac"
          >
            💾 Export
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="tap rounded-2xl border app-line app-card2 py-2.5 text-[12px] font-semibold disabled:opacity-60"
          >
            📥 Restore
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void importBackup(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </section>

      {/* Notifications & haptics */}
      <section className="mt-3 rounded-[24px] border app-line app-card p-4">
        <h2 className="text-[14px] font-semibold">Notifications & feedback</h2>
        <p className="mt-0.5 text-[10px] app-soft">
          Random mentor quotes pop up as notifications, with the character&apos;s face.
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl app-card2 px-3 py-2.5">
          <div>
            <p className="text-[12px] font-semibold">Quote notifications</p>
            <p className="text-[9.5px] app-faint">A few random quotes through the day</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleNotify()}
            aria-pressed={prefs.notifyEnabled}
            className={`tap relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              prefs.notifyEnabled ? "app-ac" : "app-line border"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                prefs.notifyEnabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl app-card2 px-3 py-2.5">
          <div>
            <p className="text-[12px] font-semibold">Haptic feedback</p>
            <p className="text-[9.5px] app-faint">Vibrate on taps, check-ins & level-ups</p>
          </div>
          <button
            type="button"
            onClick={() => {
              haptic(HAPTIC.tap);
              void patchPrefs({ hapticsEnabled: !prefs.hapticsEnabled });
            }}
            aria-pressed={prefs.hapticsEnabled}
            className={`tap relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              prefs.hapticsEnabled ? "app-ac" : "app-line border"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                prefs.hapticsEnabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            sendRandomQuoteNotification();
            haptic(HAPTIC.success);
            onToast("Test notification sent 🔔");
          }}
          className="tap mt-2 w-full rounded-2xl border app-line app-card2 py-2.5 text-[12px] font-semibold"
        >
          🔔 Send a test notification
        </button>
      </section>

      {/* Danger zone */}
      <section className="mt-3 rounded-[24px] border app-line app-card p-4">
        <h2 className="text-[14px] font-semibold">Clear data</h2>
        <p className="mt-0.5 text-[10px] app-soft">
          Remove all pre-filled / demo habits, logs, notes, metrics and focus history.
        </p>
        {confirmClear ? (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="tap flex-1 rounded-2xl border app-line app-card2 py-2.5 text-[12px] font-semibold"
            >
              Keep
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void clearData()}
              className="tap flex-1 rounded-2xl bg-[#ff5f6d] py-2.5 text-[12px] font-semibold text-white disabled:opacity-60"
            >
              Yes, clear all
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="tap mt-3 w-full rounded-2xl border border-[#ff5f6d]/40 bg-[#ff5f6d]/10 py-2.5 text-[12px] font-semibold text-[#ff5f6d]"
          >
            🗑 Clear all data
          </button>
        )}
      </section>

      {/* Subscription & login */}
      <section className="mt-3 rounded-[24px] border app-line app-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
              <LockIcon className="h-4 w-4 app-ac-tx" /> Subscription & login
            </h2>
            <p className="mt-0.5 text-[10px] app-soft">Your private ID & password — your data is only yours.</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase ${
              endingSoon ? "bg-[#ff5f6d]/15 text-[#ff6b5b]" : "app-acsoft app-ac-tx"
            }`}
          >
            {account.isAdmin ? "Admin" : account.lifetime ? "Lifetime" : endingSoon ? "Ending soon" : "Active"}
          </span>
        </div>

        <div className="mt-3 rounded-2xl app-acsoft p-3">
          <p className="text-[11px] font-semibold app-ac-tx">{account.planLabel}</p>
          <p className="mt-0.5 text-[10.5px] app-soft">
            ID: <span className="font-semibold app-tx">{account.username}</span>
          </p>
          <p className="mt-0.5 text-[10.5px] app-soft">
            {account.expiresAt ? (
              <>
                Ends {formatDateTime(account.expiresAt)} ·{" "}
                <span className="font-semibold app-tx">{expiryText(account.expiresAt)}</span>
              </>
            ) : (
              "Never expires"
            )}
          </p>
        </div>

        {!account.lifetime ? (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl app-card2 px-3 py-2.5">
            <div>
              <p className="text-[12px] font-semibold">Expiry reminders</p>
              <p className="text-[9.5px] app-faint">2 days before, the day before & on the last day</p>
            </div>
            {alertsOn ? (
              <span className="rounded-full app-acsoft px-2.5 py-1 text-[10px] font-bold uppercase app-ac-tx">On</span>
            ) : (
              <button
                type="button"
                onClick={() => void enableAlerts()}
                className="tap rounded-full app-ac px-3 py-1.5 text-[10.5px] font-semibold app-onac"
              >
                Turn on
              </button>
            )}
          </div>
        ) : null}

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {account.isAdmin ? (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="tap rounded-full border app-acbd app-acsoft px-3 py-1.5 text-[10.5px] font-semibold app-ac-tx"
            >
              🛠 Create passes
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSignOut}
            className="tap rounded-full app-ac px-3 py-1.5 text-[10.5px] font-semibold app-onac"
          >
            Sign out
          </button>
        </div>

        {!account.lifetime ? (
          <p className="mt-3 text-[10px] leading-snug app-faint">To renew, contact: {SUPPORT_LABEL}.</p>
        ) : null}
      </section>

      <p className="mt-4 pb-2 text-center text-[9.5px] app-faint">
        Your data stays on this phone only. Back it up often.
      </p>
    </div>
  );
}
