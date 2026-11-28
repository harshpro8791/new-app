"use client";

import { useEffect } from "react";

type Props = {
  kind: "open" | "close";
  onDone: () => void;
};

/**
 * Anime "fight cut" transition: speed lines, crossing sword slashes, an impact
 * flash and a screen shake. Plays when a notebook page opens or closes.
 */
export default function AnimeFx({ kind, onDone }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDone, kind === "open" ? 520 : 460);
    return () => clearTimeout(timer);
  }, [kind, onDone]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-[85] overflow-hidden" aria-hidden="true">
      <div className={`fx-bg absolute inset-0 ${kind === "open" ? "fx-bg-open" : "fx-bg-close"}`} />

      <div className="fx-shake absolute inset-0">
        {/* radial speed lines */}
        <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className="fx-speed absolute inset-0 h-full w-full">
          {Array.from({ length: 28 }).map((_, i) => {
            const angle = (i / 28) * Math.PI * 2;
            const x1 = 200 + Math.cos(angle) * 90;
            const y1 = 400 + Math.sin(angle) * 160;
            const x2 = 200 + Math.cos(angle) * 420;
            const y2 = 400 + Math.sin(angle) * 760;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 4 === 0 ? "#4de8ff" : "#ffffff"}
                strokeOpacity={i % 3 === 0 ? 0.5 : 0.22}
                strokeWidth={i % 5 === 0 ? 3 : 1.4}
              />
            );
          })}
        </svg>

        {/* crossing slashes */}
        <svg viewBox="0 0 400 800" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path
            d="M-40 620 L440 180"
            className="fx-slash fx-slash-1"
            stroke="#ffffff"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M-40 620 L440 180"
            className="fx-slash fx-slash-1"
            stroke="#4de8ff"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M440 640 L-40 200"
            className="fx-slash fx-slash-2"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M440 640 L-40 200"
            className="fx-slash fx-slash-2"
            stroke="#ff6fa0"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>

        {/* impact star */}
        <svg viewBox="0 0 200 200" className="fx-impact absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2">
          <path
            d="M100 8l14 62 60-30-40 52 62 12-62 12 40 52-60-30-14 62-14-62-60 30 40-52-62-12 62-12-40-52 60 30Z"
            fill="#ffffff"
          />
          <path
            d="M100 34l10 44 42-21-28 37 44 8-44 8 28 37-42-21-10 44-10-44-42 21 28-37-44-8 44-8-28-37 42 21Z"
            fill="#4de8ff"
          />
        </svg>
      </div>

      <div className="fx-flash absolute inset-0 bg-white" />
    </div>
  );
}
