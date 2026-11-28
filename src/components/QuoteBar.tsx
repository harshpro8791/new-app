"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import CharAvatar from "@/components/CharAvatar";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { bannerFor, MENTORS } from "@/lib/quotes";
import { SYSTEM_QUOTES } from "@/lib/quotes-pool";

type Slide = { mentor: (typeof MENTORS)[number]; quote: string };

/**
 * Swipeable mentor banner with a cast of illustrated characters. Each slide has its own
 * quote and a banner background derived from that character's accent colour.
 * Quotes are drawn after mount so server HTML stays deterministic.
 */
export default function QuoteBar() {
  const [deck, setDeck] = useState<Slide[]>([]);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [showRoster, setShowRoster] = useState(false);
  const startX = useRef<number | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);

  // Shuffle the cast and the shared quote pool once per page load, then deal
  // quotes round-robin so consecutive swipes show different lines.
  useEffect(() => {
    const cast = [...MENTORS].sort(() => Math.random() - 0.5);
    const pool = [...SYSTEM_QUOTES].sort(() => Math.random() - 0.5);
    setDeck(cast.map((mentor, i) => ({ mentor, quote: pool[i % pool.length] })));
    setIndex(Math.floor(Math.random() * MENTORS.length));
  }, []);

  const go = useCallback((next: number) => {
    setIndex(((next % MENTORS.length) + MENTORS.length) % MENTORS.length);
    setDragX(0);
  }, []);

  // Keep the selected roster chip in view.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const chip = strip.children[index] as HTMLElement | undefined;
    chip?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index, showRoster]);

  const onPointerDown = (event: React.PointerEvent) => {
    startX.current = event.clientX;
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (startX.current === null) return;
    setDragX(event.clientX - startX.current);
  };

  const endDrag = () => {
    if (startX.current === null) return;
    const delta = dragX;
    startX.current = null;
    setDragX(0);
    if (Math.abs(delta) > 45) go(delta < 0 ? index + 1 : index - 1);
  };

  const loaded = deck.length === MENTORS.length;
  const active = loaded ? deck[index] : null;
  const accent = active?.mentor.accent ?? "#4de8ff";
  const banner = active ? (active.mentor.banner ?? bannerFor(accent)) : ["#0d1424", "#0b0b0e"];
  const width = 100 / Math.max(1, deck.length);

  return (
    <section
      className="relative overflow-hidden rounded-[24px] border transition-colors duration-500"
      aria-label="Daily mentor quote"
      aria-live="polite"
      style={{
        borderColor: `${accent}38`,
        background: `linear-gradient(135deg, ${banner[0]} 0%, ${banner[1]} 100%)`,
      }}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full blur-3xl transition-colors duration-500"
        style={{ background: accent, opacity: 0.2 }}
      />
      <div
        className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full blur-3xl"
        style={{ background: banner[0], opacity: 0.85 }}
      />

      <div className="relative flex items-center justify-between px-3.5 pt-3">
        <button
          type="button"
          onClick={() => setShowRoster((v) => !v)}
          aria-expanded={showRoster}
          className="tap flex items-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-[0.22em]"
          style={{ color: `${accent}c0` }}
        >
          Daily mentor
          <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[8px] font-bold tracking-normal text-white/60">
            browse
          </span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous mentor"
            className="tap grid h-6 w-6 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/60"
          >
            <ChevronLeftIcon className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next mentor"
            className="tap grid h-6 w-6 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/60"
          >
            <ChevronRightIcon className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div
        className="relative flex touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className="flex items-stretch transition-transform duration-300"
          style={{
            width: loaded ? `${deck.length * 100}%` : "100%",
            transform: loaded ? `translateX(calc(${-index * width}% + ${dragX}px))` : undefined,
          }}
        >
          {loaded
            ? deck.map((item, i) => (
                <div
                  key={item.mentor.id}
                  className="flex items-center gap-3 px-3.5 py-3"
                  style={{ width: `${width}%` }}
                  aria-hidden={i !== index}
                >
                  <CharAvatar
                    name={item.mentor.name}
                    accent={item.mentor.accent}
                    face={item.mentor.face ?? 0}
                    glyph={item.mentor.glyph ?? "✨"}
                    gender={item.mentor.gender ?? "girl"}
                    image={item.mentor.image}
                    size={90}
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[9px] font-semibold uppercase tracking-[0.2em]"
                      style={{ color: item.mentor.accent }}
                    >
                      {item.mentor.name}
                      <span className="ml-1.5 font-medium normal-case tracking-normal text-white/35">
                        {item.mentor.title}
                      </span>
                    </p>
                    <p className="mt-1.5 text-[13px] font-semibold leading-[1.4] text-white/95">
                      “{item.quote}”
                    </p>
                    <p className="mt-1.5 text-[8.5px] font-medium uppercase tracking-[0.12em] text-white/30">
                      {item.mentor.quotes.length} quotes in their pool
                    </p>
                  </div>
                </div>
              ))
            : null}
        </div>

        {!loaded ? (
          <div className="flex w-full items-center gap-3 px-3.5 py-3">
            <div className="h-[110px] w-[90px] shrink-0 animate-pulse rounded-[18px] bg-white/[0.06]" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-2 w-24 animate-pulse rounded-full bg-white/[0.08]" />
              <div className="h-3 w-full animate-pulse rounded-full bg-white/[0.06]" />
              <div className="h-3 w-3/4 animate-pulse rounded-full bg-white/[0.06]" />
            </div>
          </div>
        ) : null}
      </div>

      {/* Roster — jump to any of the cast */}
      {showRoster ? (
        <div className="relative border-t border-white/10 px-3 pb-2.5 pt-2">
          <div ref={stripRef} className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {deck.map((item, i) => {
              const isActive = i === index;
              return (
                <button
                  key={item.mentor.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${item.mentor.name} — ${item.mentor.title}`}
                  aria-pressed={isActive}
                  className={`tap flex w-[42px] shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-1 ${
                    isActive ? "bg-white/[0.12]" : ""
                  }`}
                  style={isActive ? { boxShadow: `inset 0 0 0 1.5px ${item.mentor.accent}80` } : undefined}
                >
                  <CharAvatar
                    name={item.mentor.name}
                    accent={item.mentor.accent}
                    face={item.mentor.face ?? 0}
                    glyph={item.mentor.glyph ?? "✨"}
                    gender={item.mentor.gender ?? "girl"}
                    image={item.mentor.image}
                    size={32}
                    variantKey="strip"
                  />
                  <span
                    className="w-full truncate text-center text-[7.5px] font-semibold"
                    style={{ color: isActive ? item.mentor.accent : "rgba(255,255,255,0.45)" }}
                  >
                    {item.mentor.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="relative flex items-center justify-between px-3.5 pb-2.5">
          <p className="text-[8px] font-medium uppercase tracking-[0.14em] text-white/25">
            swipe · tap “browse” to pick a mentor
          </p>
        </div>
      )}
    </section>
  );
}
