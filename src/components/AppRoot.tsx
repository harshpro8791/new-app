"use client";

import { useEffect, useState, type ReactNode } from "react";

import AccessGate from "@/components/AccessGate";
import HabitTracker from "@/components/HabitTracker";
import { todayKey } from "@/lib/dates";
import { installLocalApi } from "@/lib/local-api";
import * as db from "@/lib/local-db";
import { bootSession, toAccountInfo } from "@/lib/session";
import type { AccountInfo, AppState } from "@/lib/types";

type View =
  | { kind: "loading" }
  | { kind: "login" }
  | { kind: "expired"; expiresAt: string | null }
  | { kind: "clock" }
  | { kind: "app"; state: AppState; account: AccountInfo };

/** Opens the app: restores the saved pass (checked offline), then shows the gate or the tracker. */
export default function AppRoot() {
  const [view, setView] = useState<View>({ kind: "loading" });

  useEffect(() => {
    installLocalApi();
    let alive = true;
    void (async () => {
      const { state, session } = await bootSession();
      if (!alive) return;
      if (state === "ok" && session) {
        await db.openUser(session.username);
        if (!alive) return;
        setView({ kind: "app", state: db.getState(todayKey()), account: toAccountInfo(session) });
      } else if (state === "expired" && session) {
        setView({ kind: "expired", expiresAt: toAccountInfo(session).expiresAt });
      } else if (state === "clock") {
        setView({ kind: "clock" });
      } else {
        setView({ kind: "login" });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  let content: ReactNode;
  if (view.kind === "app") content = <HabitTracker initialState={view.state} initialAccount={view.account} />;
  else if (view.kind === "expired") content = <AccessGate mode="expired" expiresAt={view.expiresAt} />;
  else if (view.kind === "clock") content = <AccessGate mode="clock" />;
  else if (view.kind === "login") content = <AccessGate mode="login" />;
  else content = <div className="h-full w-full app-bg" />;

  return (
    <main className="relative flex min-h-dvh w-full justify-center bg-[#08080b] md:items-center md:py-10">
      <div
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            "radial-gradient(circle at 18% 20%, rgba(77,232,255,0.14), transparent 42%), radial-gradient(circle at 82% 78%, rgba(167,139,250,0.14), transparent 45%)",
        }}
      />
      <section
        aria-label="Habits tracker"
        className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-black md:h-[860px] md:max-h-[calc(100dvh-5rem)] md:rounded-[2.8rem] md:border-[10px] md:border-[#101013] md:shadow-[0_40px_90px_-30px_rgba(77,232,255,0.22)]"
      >
        {content}
      </section>
    </main>
  );
}
