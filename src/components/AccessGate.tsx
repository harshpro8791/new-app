"use client";

import { useState } from "react";

import { LockIcon } from "@/components/icons";
import { SUPPORT_LABEL } from "@/lib/config";
import { formatDateTime } from "@/lib/expiry";

type Props = {
  mode: "login" | "expired" | "disabled" | "clock";
  expiresAt?: string | null;
};

type Blocked = { reason: "expired" | "disabled" | "clock"; message: string };

/** Accepts a pasted "ID: x / Password: y" message as well as the two separate fields. */
function readCredentials(username: string, password: string) {
  const combined = `${username}\n${password}`;
  const match = combined.match(/id\s*[:=]\s*(\S+)[\s\S]*?pass(?:word)?\s*[:=]\s*(\S+)/i);
  if (match) return { username: match[1], password: match[2] };
  return { username: username.trim(), password: password.trim() };
}

/** Sign-in screen, and the "pass expired / wrong phone time" wall. */
export default function AccessGate({ mode, expiresAt }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);

  const login = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setBlocked(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(readCredentials(username, password)),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; reason?: string };
      if (res.ok) {
        window.location.reload();
        return;
      }
      if (data.reason === "expired" || data.reason === "disabled" || data.reason === "clock") {
        setBlocked({ reason: data.reason, message: data.error ?? "" });
      } else {
        setError(data.error ?? "Could not sign in.");
      }
    } catch {
      setError("Could not sign in on this phone.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } finally {
      window.location.reload();
    }
  };

  // ── Signed in, but the subscription ran out (or the account was disabled) ──
  if (mode === "expired" || mode === "disabled" || mode === "clock") {
    const expired = mode === "expired";
    const clock = mode === "clock";
    return (
      <div className="flex h-full w-full flex-col items-center justify-center app-bg px-7 text-center app-tx">
        <div className="grid h-16 w-16 place-items-center rounded-3xl app-acsoft app-ac-tx">
          <LockIcon className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-[22px] font-semibold">{clock ? "Check your phone time" : expired ? "Pass expired" : "Account disabled"}</h1>
        <p className="mt-2 max-w-[290px] text-[12px] leading-relaxed app-soft">
          {clock
            ? "Your phone's date or time looks wrong. Turn on automatic date & time, then open the app again."
            : expired
              ? `Your pass ended${expiresAt ? ` on ${formatDateTime(expiresAt)}` : ""}. Get a new password to continue — your habits, streaks and notes are safe and will be waiting.`
              : "This account has been disabled by the seller."}
        </p>
        <p className="mt-3 max-w-[290px] text-[11.5px] font-semibold app-ac-tx">Renew: {SUPPORT_LABEL}</p>
        <div className="mt-6 w-full max-w-[300px] space-y-2.5">
          <button
            type="button"
            onClick={() => (clock ? window.location.reload() : void signOut())}
            className="tap w-full rounded-2xl app-ac py-3 text-[13px] font-semibold app-onac"
          >
            {clock ? "Check again" : "Enter new password"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void signOut()}
            className="tap w-full rounded-2xl border app-line app-card2 py-2.5 text-[12px] font-semibold disabled:opacity-60"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // ── Not signed in ──
  return (
    <div className="flex h-full w-full flex-col items-center justify-center app-bg px-7 app-tx">
      <div className="grid h-16 w-16 place-items-center rounded-3xl app-acsoft app-ac-tx">
        <LockIcon className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-[22px] font-semibold">Sign in</h1>
      <p className="mt-1 text-center text-[11.5px] app-soft">Paste the ID & password you received with your pass.</p>

      <form
        className="mt-6 w-full max-w-[300px] space-y-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          void login();
        }}
      >
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="ID / username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          className="w-full rounded-2xl border app-line app-card px-4 py-3 text-[13px] font-semibold outline-none"
        />
        <div className="relative">
          <input
            type={showPass ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (long code)"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="current-password"
            className="w-full rounded-2xl border app-line app-card px-4 py-3 pr-14 text-[13px] font-semibold outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="tap absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold app-ac-tx"
          >
            {showPass ? "hide" : "show"}
          </button>
        </div>

        {error ? <p className="text-[11px] font-semibold text-[#ff6b5b]">{error}</p> : null}

        {blocked ? (
          <div className="rounded-2xl border border-[#ff5f6d]/40 bg-[#ff5f6d]/10 p-3">
            <p className="text-[11.5px] font-semibold text-[#ff6b5b]">
              {blocked.reason === "expired" ? "Pass expired" : blocked.reason === "clock" ? "Check your phone time" : "Account disabled"}
            </p>
            <p className="mt-0.5 text-[10.5px] app-soft">{blocked.message}</p>
            <p className="mt-1.5 text-[10.5px] font-semibold app-ac-tx">Renew: {SUPPORT_LABEL}</p>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || !username.trim() || !password.trim()}
          className="tap w-full rounded-2xl app-ac py-3 text-[13px] font-semibold app-onac disabled:opacity-60"
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
      </form>

      <p className="mt-6 max-w-[280px] text-center text-[10.5px] leading-relaxed app-faint">
        Don&apos;t have an ID yet? Contact: {SUPPORT_LABEL}.
      </p>
    </div>
  );
}
