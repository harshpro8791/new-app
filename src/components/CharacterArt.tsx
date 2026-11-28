type Props = {
  look: number;
  accent: string;
  uid: string;
};

const HAIR_DARK = "#14121c";
const HAIR_MID = "#221e2e";
const SKIN = "#f7ddcd";
const SKIN_SHADE = "#e9bfa9";

/** Back hair silhouette per look (behind the head). */
function HairBack({ look, accent, hairId }: { look: number; accent: string; hairId: string }) {
  const fill = `url(#${hairId})`;
  switch (look % 12) {
    case 0: // long straight
      return <path d="M60 24c33 0 41 26 39 62-2 22-7 38-13 50H34C28 124 23 108 21 86c-2-36 6-62 39-62Z" fill={fill} />;
    case 1: // twin tails
      return (
        <>
          <ellipse cx="60" cy="60" rx="33" ry="39" fill={fill} />
          <path d="M28 50c-16 16-19 46-12 76 5-14 9-26 12-42Z" fill={fill} />
          <path d="M92 50c16 16 19 46 12 76-5-14-9-26-12-42Z" fill={fill} />
          <circle cx="28" cy="48" r="5" fill={accent} opacity="0.85" />
          <circle cx="92" cy="48" r="5" fill={accent} opacity="0.85" />
        </>
      );
    case 2: // bob
      return <path d="M60 26c31 0 38 22 37 50 0 10-2 18-5 24H28c-3-6-5-14-5-24-1-28 6-50 37-50Z" fill={fill} />;
    case 3: // high ponytail
      return (
        <>
          <ellipse cx="60" cy="60" rx="31" ry="37" fill={fill} />
          <path d="M82 34c18 4 24 24 22 46-2 18-8 30-8 30-4-16-2-30-6-44-3-12-8-20-8-20Z" fill={fill} />
          <circle cx="83" cy="33" r="5.5" fill={accent} />
        </>
      );
    case 4: // wavy long
      return (
        <path d="M60 24c34 0 42 28 38 64-2 20-8 34-12 46l-10-8-6 10-6-10-6 10-6-10-6 10c-4-12-12-28-14-48-4-36 4-64 38-64Z" fill={fill} />
      );
    case 5: // short bob
      return <path d="M60 27c29 0 36 20 35 44 0 8-1 14-3 20H28c-2-6-3-12-3-20-1-24 6-44 35-44Z" fill={fill} />;
    case 6: // messy short (boy)
      return <ellipse cx="60" cy="58" rx="32" ry="35" fill={fill} />;
    case 7: // swept
      return <ellipse cx="60" cy="59" rx="31" ry="34" fill={fill} />;
    case 8: // spiky
      return (
        <>
          <ellipse cx="60" cy="60" rx="31" ry="34" fill={fill} />
          <path d="M32 34l8-14 4 12 8-16 3 14 9-15 3 15 8-13 3 14 7-9 2 12Z" fill={fill} />
        </>
      );
    case 9: // hood
      return (
        <>
          <path d="M60 22c30 0 42 22 42 50 0 20-8 34-16 44H34C26 106 18 92 18 72c0-28 12-50 42-50Z" fill="#191724" />
          <path d="M60 26c27 0 38 20 38 46 0 18-7 31-14 40H36c-7-9-14-22-14-40 0-26 11-46 38-46Z" fill={fill} />
        </>
      );
    case 10: // low ponytail
      return (
        <>
          <ellipse cx="60" cy="59" rx="31" ry="35" fill={fill} />
          <path d="M86 74c8 14 9 34 4 52l-10-2c5-16 4-30-2-44Z" fill={fill} />
        </>
      );
    default: // buzz + headband
      return <ellipse cx="60" cy="60" rx="29" ry="33" fill={fill} />;
  }
}

/** Front fringe + accessories per look. */
function HairFront({ look, accent, hairId }: { look: number; accent: string; hairId: string }) {
  const fill = `url(#${hairId})`;
  switch (look % 12) {
    case 0:
      return (
        <>
          <path d="M31 58c1-21 12-31 29-31s28 10 29 31c-5-11-11-16-17-16 3 7 3 13 1 19-4-13-9-18-15-18-6 0-11 5-14 17-2-6-2-12 0-18-6 1-11 5-13 16Z" fill={fill} />
          <path d="M32 46c-4 8-5 16-4 24l6-2c-1-8 0-16 3-22Z" fill={fill} />
          <path d="M88 46c4 8 5 16 4 24l-6-2c1-8 0-16-3-22Z" fill={fill} />
          <path d="M35 36l-8-6 4 10-9-2 8 8Z" fill={accent} opacity="0.9" />
        </>
      );
    case 1:
      return (
        <>
          <path d="M32 56c2-20 12-29 28-29s26 9 28 29c-4-9-9-13-14-14 2 6 2 11 0 16-4-11-8-15-14-15s-10 4-14 15c-2-5-2-10 0-16-5 1-10 5-14 14Z" fill={fill} />
          <path d="M34 40c-5 5-7 12-7 19l6-1c0-7 2-13 5-18Z" fill={fill} />
          <path d="M86 40c5 5 7 12 7 19l-6-1c0-7-2-13-5-18Z" fill={fill} />
        </>
      );
    case 2:
      return (
        <>
          <path d="M31 60c0-22 12-33 29-33s29 11 29 33c-3-10-6-16-9-19-2 6-4 9-8 11 1-6 0-10-2-13-3 9-8 13-16 13s-13-4-16-13c-2 3-3 7-2 13-4-2-6-5-8-11-3 3-6 9-9 19Z" fill={fill} />
          <rect x="76" y="40" width="13" height="4" rx="2" fill={accent} transform="rotate(24 76 40)" />
        </>
      );
    case 3:
      return (
        <>
          <path d="M32 54c2-19 12-28 28-28s26 9 28 28c-5-9-10-14-15-15 3 6 3 12 1 17-4-12-9-16-14-16s-10 4-14 16c-2-5-2-11 1-17-5 1-10 6-15 15Z" fill={fill} />
          <path d="M30 48c-6 6-8 14-6 22l7-2c-2-7-1-14 3-19Z" fill={fill} />
        </>
      );
    case 4:
      return (
        <>
          <path d="M31 57c2-21 12-31 29-31s27 10 29 31c-4-10-9-16-14-18 2 7 2 13 0 18-4-12-9-17-15-17s-11 5-15 17c-2-5-2-11 0-18-5 2-10 8-14 18Z" fill={fill} />
          <path d="M30 54c-6 12-6 26-2 38l7-3c-3-11-3-23 1-32Z" fill={fill} />
          <path d="M90 54c6 12 6 26 2 38l-7-3c3-11 3-23-1-32Z" fill={fill} />
          <circle cx="83" cy="40" r="5" fill={accent} opacity="0.9" />
          <circle cx="83" cy="40" r="2" fill="#fff" opacity="0.8" />
        </>
      );
    case 5:
      return (
        <>
          <path d="M32 58c0-22 12-32 28-32s28 10 28 32c-4-11-7-16-11-18-1 7-3 11-6 13 0-6-1-10-3-13-3 10-8 14-16 14s-11-3-14-9c-1 4-1 8 0 12-3-2-5-7-6-11-3 3-5 8-6 16Z" fill={fill} />
          <path d="M36 36h18v5H36Z" fill={accent} opacity="0.85" />
        </>
      );
    case 6: // messy boy fringe
      return (
        <>
          <path d="M31 56c1-20 12-30 29-30s28 10 29 30c-4-10-9-15-15-16 3 7 3 13 1 18-4-13-9-18-15-18s-11 5-15 18c-2-5-2-11 1-18-6 1-11 6-15 16Z" fill={fill} />
          <path d="M36 30l10-10 2 8 8-12 3 10 8-9 1 10Z" fill={fill} />
        </>
      );
    case 7: // swept + glasses
      return (
        <>
          <path d="M32 55c2-19 12-29 28-29s26 10 28 29c-5-10-10-14-16-15 4 7 5 13 3 19-5-13-10-18-16-18s-10 5-14 18c-2-6-1-12 2-19-5 1-10 5-15 15Z" fill={fill} />
          <g fill="none" stroke="#dfe6ff" strokeOpacity="0.75" strokeWidth="1.6">
            <rect x="38" y="60" width="17" height="12" rx="4" />
            <rect x="65" y="60" width="17" height="12" rx="4" />
            <path d="M55 66h10M38 64l-6-2M82 64l6-2" />
          </g>
        </>
      );
    case 8: // spiky boy
      return (
        <>
          <path d="M31 58c1-20 12-31 29-31s28 11 29 31c-4-9-8-14-13-16 2 6 2 12 1 17-4-12-9-17-15-17s-11 5-15 17c-1-5-1-11 1-17-5 2-9 7-13 16Z" fill={fill} />
          <path d="M40 26l8-12 3 9 8-13 3 11 9-10 1 12Z" fill={fill} />
        </>
      );
    case 9: // hood boy
      return (
        <>
          <path d="M33 58c2-19 12-29 27-29s25 10 27 29c-4-9-9-14-14-15 3 6 3 12 1 17-4-12-9-17-14-17s-10 5-14 17c-2-5-2-11 1-17-5 1-10 6-14 15Z" fill={fill} />
        </>
      );
    case 10: // low ponytail boy
      return (
        <>
          <path d="M32 56c2-19 12-29 28-29s26 10 28 29c-5-10-10-14-16-15 4 7 4 13 2 19-4-13-9-18-15-18s-11 5-15 18c-2-6-2-12 2-19-6 1-11 5-14 15Z" fill={fill} />
        </>
      );
    default: // buzz + headband
      return (
        <>
          <path d="M33 60c1-20 11-30 27-30s26 10 27 30c-5-12-11-18-17-18 3 5 4 10 3 14-4-10-8-14-13-14s-9 4-13 14c-1-4 0-9 3-14-6 0-12 6-17 18Z" fill={fill} />
          <path d="M29 46c14-8 48-8 62 0l-1 6c-14-7-46-7-60 0Z" fill={accent} opacity="0.85" />
        </>
      );
  }
}

/**
 * Hand-drawn anime portrait built entirely in SVG: 12 distinct looks
 * (6 girls, 6 boys) recoloured per character accent. Used for cast
 * members that have no raster portrait.
 */
export default function CharacterArt({ look, accent, uid }: Props) {
  const hairId = `hair-${uid}`;
  const isGirl = look < 6;
  const boyShift = 6;

  return (
    <svg viewBox="0 0 120 146" className="h-full w-full" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={hairId} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.75" />
          <stop offset="35%" stopColor={HAIR_MID} />
          <stop offset="100%" stopColor={HAIR_DARK} />
        </linearGradient>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="22%" r="80%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
          <stop offset="55%" stopColor={accent} stopOpacity="0.08" />
          <stop offset="100%" stopColor="#08080d" stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#fdeade" />
          <stop offset="100%" stopColor={SKIN_SHADE} />
        </linearGradient>
        <linearGradient id={`eye-${uid}`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="70%" stopColor={accent} stopOpacity="0.7" />
          <stop offset="100%" stopColor="#1a1220" />
        </linearGradient>
        <linearGradient id={`cloth-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1a29" />
          <stop offset="100%" stopColor="#0c0b12" />
        </linearGradient>
      </defs>

      <rect width="120" height="146" fill={`url(#bg-${uid})`} />

      {/* halo ring */}
      <circle cx="60" cy="58" r="44" fill="none" stroke={accent} strokeOpacity="0.18" strokeWidth="0.8" />
      <circle cx="60" cy="58" r="50" fill="none" stroke={accent} strokeOpacity="0.08" strokeWidth="0.6" />

      <HairBack look={look} accent={accent} hairId={hairId} />

      {/* shoulders / clothing */}
      <path d="M18 146c0-24 18-37 42-37s42 13 42 37Z" fill={`url(#cloth-${uid})`} />
      <path
        d="M18 146c0-24 18-37 42-37s42 13 42 37Z"
        fill="none"
        stroke={accent}
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      {/* collar */}
      {isGirl ? (
        <path d="M44 112c6 9 10 13 16 13s10-4 16-13l-6-4c-3 6-6 9-10 9s-7-3-10-9Z" fill={accent} opacity="0.5" />
      ) : (
        <>
          <path d="M44 110l16 14 16-14 7 4-23 20-23-20Z" fill="#15131e" />
          <path d="M44 110l16 14 16-14" fill="none" stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" />
        </>
      )}

      {/* neck */}
      <path d="M51 84h18v20c0 5-4 8-9 8s-9-3-9-8Z" fill={`url(#skin-${uid})`} />
      <path d="M51 92c5 4 13 4 18 0v6c-5 4-13 4-18 0Z" fill={SKIN_SHADE} opacity="0.55" />

      {/* ears */}
      <ellipse cx="29" cy="66" rx="4.6" ry="6.4" fill={SKIN} />
      <ellipse cx="91" cy="66" rx="4.6" ry="6.4" fill={SKIN} />

      {/* face */}
      <path
        d={
          isGirl
            ? "M60 29c17 0 29 11 29 29 0 19-12 35-29 35S31 77 31 58c0-18 12-29 29-29Z"
            : "M60 29c17 0 29 11 29 29 0 19-11 35-29 35S31 77 31 58c0-18 12-29 29-29Z"
        }
        fill={`url(#skin-${uid})`}
      />
      {/* jaw shading */}
      <path d="M37 66c2 15 11 25 23 25s21-10 23-25c-3 12-11 20-23 20s-20-8-23-20Z" fill={SKIN_SHADE} opacity="0.35" />

      {/* brows */}
      <path
        d={isGirl ? "M40 51q6-3 12 1" : "M39 50q6-4 13 1"}
        stroke="#241b26"
        strokeWidth={isGirl ? 1.7 : 2.4}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={isGirl ? "M68 52q6-4 12-1" : "M68 51q7-5 13-1"}
        stroke="#241b26"
        strokeWidth={isGirl ? 1.7 : 2.4}
        strokeLinecap="round"
        fill="none"
      />

      {/* eyes */}
      {[49, 71].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="65" rx="8.4" ry="9.2" fill="#fffaf7" />
          <circle cx={cx} cy="65.5" r="6.4" fill={`url(#eye-${uid})`} />
          <ellipse cx={cx} cy="66" rx="3" ry="4.6" fill="#1a1020" />
          <circle cx={cx - 2.2} cy="62.6" r="2.3" fill="#ffffff" opacity="0.95" />
          <circle cx={cx + 2.4} cy="69" r="1.2" fill="#ffffff" opacity="0.6" />
          {/* upper lash */}
          <path
            d={`M${cx - 8.6} 61.5q8.6-8 17.2 0`}
            stroke="#191220"
            strokeWidth={isGirl ? 2.6 : 2}
            strokeLinecap="round"
            fill="none"
          />
          {isGirl ? (
            <path d={`M${cx - 8.6} 59.6l-2.6-2.4`} stroke="#191220" strokeWidth="1.8" strokeLinecap="round" />
          ) : null}
          <path
            d={`M${cx - 7.4} 70.4q7.4 5.4 14.8 0`}
            stroke="#241b26"
            strokeOpacity="0.35"
            strokeWidth="0.9"
            fill="none"
          />
        </g>
      ))}

      {/* nose + mouth */}
      <path d="M60 74.5q1.6 2.4 0 3.4" stroke={SKIN_SHADE} strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path
        d={isGirl ? "M56 82q4 3.4 8 0" : "M56 82.5q4 2.4 8 0"}
        stroke="#a8656a"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* blush */}
      <ellipse cx="38" cy="77" rx="6" ry="3" fill="#ff9aa8" opacity={isGirl ? 0.35 : 0.18} />
      <ellipse cx="82" cy="77" rx="6" ry="3" fill="#ff9aa8" opacity={isGirl ? 0.35 : 0.18} />

      {/* Fringe sits above the eyes so the face stays readable at 40px. */}
      <g transform={isGirl ? "translate(0 -6)" : "translate(0 -7)"}>
        <HairFront look={isGirl ? look : look + boyShift} accent={accent} hairId={hairId} />
      </g>

      {/* rim light */}
      <path
        d="M88 44c4 10 5 22 2 32"
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
