"use client";

import { useEffect, useRef, useState } from "react";

import { CloseIcon } from "@/components/icons";
import { formatDateTime, timeLeftText } from "@/lib/expiry";
import { adminId, adminSeedFor, groupCode, lengthText, makeCode, randomId } from "@/lib/license";
import { getAdminSeed, setAdminSeed } from "@/lib/session";

type Issued = { username: string; note: string; exp: number; minutes: number; code: string; createdAt: number };

const ISSUED_KEY = "hs_issued";
const PRESETS: Array<{ label: string; minutes: number }> = [
  { label: "5 hours", minutes: 300 },
  { label: "1 day", minutes: 1440 },
  { label: "2 days", minutes: 2880 },
  { label: "3 days", minutes: 4320 },
  { label: "7 days", minutes: 10080 },
  { label: "30 days", minutes: 43200 },
  { label: "Lifetime", minutes: 0 },
  { label: "Custom", minutes: -1 },
];

const input = "w-full rounded-xl border app-line app-card px-3 py-2.5 text-[13px] font-semibold outline-none";
const pill = "tap rounded-full border app-line app-card2 px-3 py-1.5 text-[10.5px] font-semibold";

function loadIssued(): Issued[] {
  try {
    const list = JSON.parse(localStorage.getItem(ISSUED_KEY) ?? "[]") as Issued[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveIssued(list: Issued[]) {
  try {
    localStorage.setItem(ISSUED_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function messageFor(p: Issued): string {
  const valid = p.exp === 0 ? "Lifetime" : `${lengthText(p.minutes)} (till ${formatDateTime(new Date(p.exp * 1000))})`;
  return `Habits app login\nID: ${p.username}\nPassword: ${groupCode(p.code)}\nValid: ${valid}`;
}

/** Admin-only screen: sign new ID + password passes right on this phone, no server needed. */
export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [unlocked, setUnlocked] = useState(() => getAdminSeed() !== null);
  const [adminPw, setAdminPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [id, setId] = useState("");
  const [note, setNote] = useState("");
  const [preset, setPreset] = useState(1440);
  const [customAmount, setCustomAmount] = useState("2");
  const [customUnit, setCustomUnit] = useState<"hours" | "days">("days");

  const [issued, setIssued] = useState<Issued[]>([]);
  const [latest, setLatest] = useState<Issued | null>(null);
  const top = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIssued(loadIssued());
  }, []);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 2200);
  };

  const unlock = async () => {
    setBusy(true);
    setError(null);
    try {
      const seed = await adminSeedFor(adminPw);
      if (!seed) {
        setError("Wrong admin password.");
        return;
      }
      setAdminSeed(seed);
      setUnlocked(true);
      setAdminPw("");
    } finally {
      setBusy(false);
    }
  };

  const create = () => {
    setError(null);
    const seed = getAdminSeed();
    if (!seed) {
      setUnlocked(false);
      return;
    }
    const username = (id.trim() || randomId()).toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      setError("ID must be 3-24 characters: letters, numbers, dot, dash or underscore.");
      return;
    }
    if (username === adminId()) {
      setError("That ID is reserved for the admin.");
      return;
    }
    let minutes = preset;
    if (preset === -1) {
      const amount = Number(customAmount);
      const max = customUnit === "days" ? 3650 : 24 * 365;
      if (!Number.isInteger(amount) || amount < 1 || amount > max) {
        setError(`Enter a whole number between 1 and ${max}.`);
        return;
      }
      minutes = amount * (customUnit === "days" ? 1440 : 60);
    }
    const exp = minutes === 0 ? 0 : Math.floor(Date.now() / 1000) + minutes * 60;
    const entry: Issued = {
      username,
      note: note.trim().slice(0, 80),
      exp,
      minutes,
      code: makeCode(seed, "user", username, exp, minutes),
      createdAt: Date.now(),
    };
    const next = [entry, ...issued.filter((p) => p.username !== username)];
    setIssued(next);
    saveIssued(next);
    setLatest(entry);
    setId("");
    setNote("");
  };

  const copy = async (p: Issued) => flash((await copyText(messageFor(p))) ? "Copied — paste it to the buyer 📋" : "Could not copy");

  const remove = (p: Issued) => {
    const next = issued.filter((x) => x.username !== p.username);
    setIssued(next);
    saveIssued(next);
    if (latest?.username === p.username) setLatest(null);
  };

  const renew = (p: Issued) => {
    setId(p.username);
    setNote(p.note);
    setLatest(null);
    top.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto app-bg px-5 pb-12 pt-[max(env(safe-area-inset-top),1rem)] app-tx">
      <div ref={top} className="flex items-center justify-between">
        <h1 className="text-[18px] font-semibold">Create passes</h1>
        <button type="button" onClick={onClose} aria-label="Close" className="tap grid h-8 w-8 place-items-center rounded-full app-card2 app-soft">
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1 text-[11px] leading-snug app-soft">
        Make an ID + password for a buyer. It works on their phone with no internet and stops by itself when the time is over.
      </p>

      {notice ? <p className="mt-2 text-[11px] font-semibold app-ac-tx">{notice}</p> : null}

      {!unlocked ? (
        <form
          className="mt-5 space-y-2.5 rounded-2xl border app-line app-card p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void unlock();
          }}
        >
          <p className="text-[12px] font-semibold">Enter your admin password to unlock</p>
          <input
            type="password"
            value={adminPw}
            onChange={(e) => setAdminPw(e.target.value)}
            placeholder="Admin password"
            autoCapitalize="none"
            autoComplete="current-password"
            className={input}
          />
          {error ? <p className="text-[11px] font-semibold text-[#ff6b5b]">{error}</p> : null}
          <button type="submit" disabled={busy || !adminPw} className="tap w-full rounded-2xl app-ac py-2.5 text-[13px] font-semibold app-onac disabled:opacity-60">
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>
      ) : (
        <section className="mt-5 space-y-3 rounded-2xl border app-line app-card p-4">
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="ID (leave empty for a random one)" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={input} />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for you (buyer name) — optional" className={input} />

          <div>
            <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider app-faint">How long?</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPreset(p.minutes)}
                  className={`tap rounded-full px-3 py-1.5 text-[11px] font-semibold ${preset === p.minutes ? "app-ac app-onac" : "border app-line app-card2"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {preset === -1 ? (
              <div className="mt-2 flex gap-2">
                <input value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} inputMode="numeric" className={input} />
                <select value={customUnit} onChange={(e) => setCustomUnit(e.target.value as "hours" | "days")} className={input}>
                  <option value="hours">hours</option>
                  <option value="days">days</option>
                </select>
              </div>
            ) : null}
          </div>

          {error ? <p className="text-[11px] font-semibold text-[#ff6b5b]">{error}</p> : null}
          <button type="button" onClick={create} className="tap w-full rounded-2xl app-ac py-3 text-[13px] font-semibold app-onac">
            Generate ID + password
          </button>
          <p className="text-[10px] leading-snug app-faint">
            The time starts now. A pass can&apos;t be switched off early — it simply ends at its time. To extend, generate a new password for the same ID.
          </p>
        </section>
      )}

      {latest ? (
        <section className="mt-4 rounded-2xl border app-acbd app-acsoft p-4">
          <p className="text-[11px] font-semibold app-ac-tx">New pass ready</p>
          <p className="mt-2 text-[12px]">
            ID: <span className="font-semibold">{latest.username}</span>
          </p>
          <p className="mt-1 break-all rounded-xl app-card2 p-2 font-mono text-[11px] leading-relaxed">{groupCode(latest.code)}</p>
          <p className="mt-1.5 text-[10.5px] app-soft">
            {latest.exp === 0 ? "Lifetime" : `${lengthText(latest.minutes)} · ends ${formatDateTime(new Date(latest.exp * 1000))}`}
          </p>
          <button type="button" onClick={() => void copy(latest)} className="tap mt-3 w-full rounded-2xl app-ac py-2.5 text-[12px] font-semibold app-onac">
            Copy message for buyer
          </button>
        </section>
      ) : null}

      {issued.length > 0 ? (
        <section className="mt-5">
          <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider app-faint">Passes made on this phone</p>
          <div className="space-y-2">
            {issued.map((p) => {
              const left = p.exp === 0 ? null : p.exp * 1000 - Date.now();
              const expired = left !== null && left <= 0;
              return (
                <div key={p.username} className="rounded-2xl border app-line app-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[13px] font-semibold">{p.username}</p>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${expired ? "bg-rose-500/15 text-rose-300" : "bg-emerald-500/15 text-emerald-300"}`}>
                      {left === null ? "Lifetime" : expired ? "Expired" : timeLeftText(left)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] app-soft">
                    {lengthText(p.minutes)}
                    {p.note ? ` · ${p.note}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" className={pill} onClick={() => void copy(p)}>Copy message</button>
                    <button type="button" className={pill} onClick={() => renew(p)}>Renew</button>
                    <button type="button" className={pill} onClick={() => remove(p)}>Remove from list</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
