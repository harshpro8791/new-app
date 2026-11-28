"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import AdminPanel from "@/components/AdminPanel";
import BottomNav from "@/components/BottomNav";
import ExpiryBanner from "@/components/ExpiryBanner";
import FocusView from "@/components/FocusView";
import HabitSheet from "@/components/HabitSheet";
import HabitsView from "@/components/HabitsView";
import HeatmapView from "@/components/HeatmapView";
import LevelUpOverlay from "@/components/LevelUpOverlay";
import PlayerView from "@/components/PlayerView";
import TodayView from "@/components/TodayView";
import YouView from "@/components/YouView";
import { CheckIcon } from "@/components/icons";
import { todayKey } from "@/lib/dates";
import { nextCount } from "@/lib/habit-utils";
import { soundEngine } from "@/lib/sounds";
import { normalizeAccent } from "@/lib/themes";
import { HAPTIC, haptic, setHapticsEnabled } from "@/lib/haptics";
import { ensureServiceWorker, notificationSupport, startNotificationLoop, stopNotificationLoop, syncNotifications } from "@/lib/notify";
import { currentEndpoint, syncPush } from "@/lib/push-client";
import type { AccountInfo, AppState, FocusSession, Habit, HabitDraft, Prefs, Tab } from "@/lib/types";
import { computeXp, XP_CHECKIN, XP_PARTIAL } from "@/lib/xp";

type Props = {
  initialState: AppState;
  initialAccount: AccountInfo;
};

type LevelUpInfo = {
  level: number;
  rank: string;
  rankCode: string;
  totalXp: number;
};

export default function HabitTracker({ initialState, initialAccount }: Props) {
  const [state, setState] = useState<AppState>(initialState);
  const [day, setDay] = useState(initialState.today);
  const [tab, setTab] = useState<Tab>("today");
  const [sheet, setSheet] = useState<{ habit: Habit | null } | null>(null);
  const [pending, setPending] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [levelUp, setLevelUp] = useState<LevelUpInfo | null>(null);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [account, setAccount] = useState<AccountInfo>(initialAccount);
  const [adminOpen, setAdminOpen] = useState(false);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inFlight = useRef<Set<number>>(new Set());

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const fetchSessions = useCallback(() => {
    fetch("/api/focus", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sessions?: FocusSession[] } | null) => {
        if (data?.sessions) setSessions(data.sessions);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const fetchPrefs = useCallback(() => {
    fetch("/api/prefs", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { prefs?: Prefs } | null) => {
        if (!data?.prefs) return;
        setPrefs(data.prefs);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetchPrefs();
  }, [fetchPrefs]);

  // Keep the subscription in sync: a renewal shows up by itself, and an expiry /
  // disable / sign-out elsewhere sends the person to the right screen.
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!alive) return;
        if (res.status === 401 || res.status === 403) {
          window.location.reload();
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { account?: AccountInfo };
        const next = data.account;
        if (next) {
          setAccount((prev) =>
            prev.expiresAt === next.expiresAt && prev.plan === next.plan ? prev : next,
          );
        }
      } catch {
        /* offline — try again later */
      }
    };
    const timer = setInterval(() => void check(), 5 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // If reminders were already allowed on this phone, make sure the server knows this device.
  useEffect(() => {
    if (notificationSupport() === "granted") void syncPush();
  }, []);

  // Apply theme mode + accent as CSS variables on the document root.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = prefs?.mode === "light" ? "light" : "dark";
    root.dataset.accent = normalizeAccent(prefs?.accent);
    setHapticsEnabled(prefs?.hapticsEnabled ?? true);
    if (prefs?.notifyEnabled && notificationSupport() === "granted") {
      void ensureServiceWorker().then(() => startNotificationLoop());
    } else {
      stopNotificationLoop();
    }
  }, [prefs]);

  useEffect(() => () => stopNotificationLoop(), []);

  // Android APK: plan the phone's own notifications (random quotes + pass-expiry reminders).
  const planNotifications = useCallback(() => {
    void syncNotifications(Boolean(prefs?.notifyEnabled), {
      expiresAt: account.expiresAt,
      plan: account.plan,
      lifetime: account.lifetime,
    });
  }, [prefs?.notifyEnabled, account.expiresAt, account.plan, account.lifetime]);

  useEffect(() => {
    planNotifications();
    window.addEventListener("hs-notif-perm", planNotifications);
    return () => window.removeEventListener("hs-notif-perm", planNotifications);
  }, [planNotifications]);

  const refresh = useCallback(async (forDay: string) => {
    setSyncing(true);
    try {
      const res = await fetch(`/api/state?day=${forDay}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not refresh");
      const data = (await res.json()) as AppState;
      setState(data);
    } finally {
      setSyncing(false);
    }
  }, []);

  // Align the app with the phone's local date once hydrated.
  useEffect(() => {
    const deviceToday = todayKey();
    if (deviceToday !== state.today) {
      setDay(deviceToday);
      void refresh(deviceToday).catch(() => {
        showToast("Couldn't sync. Showing last loaded data.");
      });
    }
  }, [refresh, showToast, state.today]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (tab === "stats") fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const xp = useMemo(
    () => computeXp(state.habits, sessions, state.today),
    [state.habits, sessions, state.today],
  );

  const buzz = (pattern: number | number[] = 10) => haptic(pattern);

  const toggleHabit = useCallback(
    async (habit: Habit, targetDay?: string) => {
      if (inFlight.current.has(habit.id)) return;
      inFlight.current.add(habit.id);
      const target = targetDay ?? day;
      const optimistic = nextCount(habit, target);
      haptic(HAPTIC.toggle);

      const beforeLevel = computeXp(state.habits, sessions, state.today).level;
      const optimisticHabits = state.habits.map((item) => {
        if (item.id !== habit.id) return item;
        const logs = { ...item.logs };
        if (optimistic === 0) delete logs[target];
        else logs[target] = optimistic;
        return { ...item, logs };
      });
      const after = computeXp(optimisticHabits, sessions, state.today);
      if (after.level > beforeLevel) {
        setLevelUp({
          level: after.level,
          rank: after.rank.title,
          rankCode: after.rank.code,
          totalXp: after.total,
        });
        haptic(HAPTIC.levelUp);
        soundEngine.chime("break");
      }

      setPending((list) => [...list, habit.id]);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((item) => {
          if (item.id !== habit.id) return item;
          const logs = { ...item.logs };
          if (optimistic === 0) delete logs[target];
          else logs[target] = optimistic;
          return { ...item, logs };
        }),
      }));

      try {
        const res = await fetch(`/api/habits/${habit.id}/log`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ day: target }),
        });
        if (!res.ok) throw new Error("check-in failed");
        const data = (await res.json()) as { count: number; goal: number };

        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((item) => {
            if (item.id !== habit.id) return item;
            const logs = { ...item.logs };
            if (data.count <= 0) delete logs[target];
            else logs[target] = data.count;
            return { ...item, logs };
          }),
        }));

        if (data.count > 0) {
          const gain = data.count >= data.goal ? XP_CHECKIN : XP_PARTIAL;
          showToast(
            data.count >= data.goal
              ? `${habit.name} — done! +${gain} XP`
              : `${habit.name} — ${data.count}/${data.goal} · +${gain} XP`,
          );
        }
      } catch {
        showToast("Couldn't save that check-in.");
        void refresh(target).catch(() => undefined);
      } finally {
        inFlight.current.delete(habit.id);
        setPending((list) => list.filter((id) => id !== habit.id));
      }
    },
    [day, refresh, sessions, showToast, state.habits, state.today],
  );

  const saveHabit = useCallback(
    async (draft: HabitDraft) => {
      const editing = sheet?.habit ?? null;
      setSaving(true);
      try {
        const res = await fetch(editing ? `/api/habits/${editing.id}` : "/api/habits", {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error ?? "Could not save that habit.");
        }
        await refresh(day);
        setSheet(null);
        showToast(editing ? "Habit updated" : "Habit added 🌱");
        if (!editing) setTab("today");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not save that habit.");
      } finally {
        setSaving(false);
      }
    },
    [day, refresh, sheet, showToast],
  );

  const quickAddHabit = useCallback(
    async (draft: HabitDraft) => {
      setSaving(true);
      try {
        const res = await fetch("/api/habits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw new Error("Could not add habit.");
        await refresh(day);
        showToast(`${draft.emoji} ${draft.name} added`);
      } catch {
        showToast("Could not add that habit.");
      } finally {
        setSaving(false);
      }
    },
    [day, refresh, showToast],
  );

  const removeHabit = useCallback(
    async (habit: Habit) => {
      setSaving(true);
      try {
        const res = await fetch(`/api/habits/${habit.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Could not delete habit.");
        await refresh(day);
        showToast("Habit deleted");
      } catch {
        showToast("Could not delete that habit.");
      } finally {
        setSaving(false);
      }
    },
    [day, refresh, showToast],
  );

  const dark = prefs ? prefs.mode !== "light" : true;

  const handleRestored = useCallback(() => {
    void refresh(day);
    fetchSessions();
    fetchPrefs();
  }, [day, refresh, fetchSessions, fetchPrefs]);

  const handleSignOut = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: await currentEndpoint() }),
      });
    } finally {
      window.location.reload();
    }
  }, []);

  return (
    <div
      id="app-shell"
      className={`relative flex h-full min-h-0 w-full flex-col transition-colors duration-300 ${
        dark ? "app-bg" : "app-bg"
      }`}
    >
      <div className="shrink-0 px-5 pb-1.5 pt-[max(env(safe-area-inset-top),0.85rem)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`grid h-8 w-8 place-items-center rounded-[11px] ${
                dark ? "app-ac app-onac" : "app-ac app-onac"
              }`}
            >
              <CheckIcon className="h-4 w-4" strokeWidth={3} />
            </span>
            <span
              className={`text-[15.5px] font-semibold tracking-[-0.02em] ${
                dark ? "app-tx" : "app-tx"
              }`}
            >
              habits<span className="text-[var(--ac)]">.</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("you")}
            aria-label="You: theme, colour and account"
            className="tap relative grid h-8 w-8 place-items-center rounded-full border app-line app-card2 text-[13px]"
          >
            🎨
          </button>
          <button
            type="button"
            onClick={() => setTab("stats")}
            aria-label={`Level ${xp.level}, ${xp.rank.title}, ${xp.pct}% to next level`}
            className={`tap flex items-center gap-2 rounded-full border px-2.5 py-1.5 ${
              dark ? "app-line app-card2" : "app-line app-card"
            }`}
          >
            <span
              className="grid h-[18px] w-[18px] place-items-center rounded-full text-[9px] font-bold text-[#0b0b0e]"
              style={{ background: xp.rank.color }}
            >
              {xp.rank.code}
            </span>
            <span className="flex flex-col items-start">
              <span
                className={`text-[9px] font-semibold leading-none ${
                  dark ? "app-soft" : "app-tx"
                }`}
              >
                LV {xp.level}
              </span>
              <span className="mt-[3px] block h-[3px] w-12 overflow-hidden rounded-full bg-black/15">
                <span
                  className="block h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${xp.pct}%`,
                    background: "var(--ac)",
                  }}
                />
              </span>
            </span>
          </button>
          </div>
        </div>
      </div>

      <ExpiryBanner account={account} onToast={showToast} />

      <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {tab === "today" ? (
          <TodayView
            habits={state.habits}
            today={state.today}
            day={day}
            onSelectDay={setDay}
            onToggle={toggleHabit}
            onAdd={() => setSheet({ habit: null })}
            onManage={() => setTab("habits")}
            onOpenGrid={() => setTab("grid")}
            pending={pending}
          />
        ) : null}

        {tab === "grid" ? (
          <HeatmapView
            habits={state.habits}
            today={state.today}
            onToggle={toggleHabit}
            onAdd={() => setSheet({ habit: null })}
            onManage={() => setTab("habits")}
            pending={pending}
          />
        ) : null}

        {tab === "stats" ? (
          <PlayerView
            habits={state.habits}
            today={state.today}
            sessions={sessions}
            onToast={showToast}
          />
        ) : null}

        {tab === "habits" ? (
          <HabitsView
            habits={state.habits}
            today={state.today}
            onAdd={() => setSheet({ habit: null })}
            onEdit={(habit) => setSheet({ habit })}
            onDelete={removeHabit}
            onQuickAdd={quickAddHabit}
            busy={saving}
          />
        ) : null}

        {tab === "you" && prefs ? (
          <YouView
            prefs={prefs}
            level={xp.level}
            rank={{ code: xp.rank.code, title: xp.rank.title, color: xp.rank.color }}
            onToast={showToast}
            onPrefsUpdated={fetchPrefs}
            onRestored={handleRestored}
            account={account}
            onSignOut={() => void handleSignOut()}
            onOpenAdmin={() => setAdminOpen(true)}
          />
        ) : null}

        {/* Always mounted so the timer & sounds survive tab switches. */}
        <div className={tab === "focus" ? undefined : "hidden"}>
          <FocusView onToast={showToast} />
        </div>
      </div>

      <BottomNav
        active={tab}
        onChange={(t) => {
          haptic(HAPTIC.tap);
          setTab(t);
        }}
        onAdd={() => setSheet({ habit: null })}
        dark={dark}
      />

      {sheet ? (
        <HabitSheet
          key={sheet.habit?.id ?? "new"}
          habit={sheet.habit}
          saving={saving}
          onClose={() => {
            if (!saving) setSheet(null);
          }}
          onSave={saveHabit}
        />
      ) : null}

      {toast && !levelUp ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-[5.4rem] z-40 flex justify-center px-5">
          <div
            className={`animate-fade rounded-full px-4 py-2.5 text-center text-[11.5px] font-semibold shadow-[0_16px_30px_-16px_rgba(0,0,0,0.9)] ${
              dark
                ? "border app-acbd app-bg app-ac-tx"
                : "app-ac app-onac"
            }`}
          >
            {toast}
          </div>
        </div>
      ) : null}

      {adminOpen && account.isAdmin ? <AdminPanel onClose={() => setAdminOpen(false)} /> : null}

      {levelUp ? (
        <LevelUpOverlay
          level={levelUp.level}
          rank={levelUp.rank}
          rankCode={levelUp.rankCode}
          totalXp={levelUp.totalXp}
          onClose={() => setLevelUp(null)}
        />
      ) : null}

    </div>
  );
}
