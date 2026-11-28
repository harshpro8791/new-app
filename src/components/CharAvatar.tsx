"use client";

import { useMemo, useState } from "react";

import { portraitSvg } from "@/lib/anime-portrait";
import { mentorLook } from "@/lib/mentor-look";

type Props = {
  name: string;
  accent: string;
  face: number;
  glyph: string;
  gender?: "girl" | "boy";
  image?: string;
  size?: number;
  className?: string;
  /** Distinguishes gradient ids when the same character renders twice. */
  variantKey?: string;
};

/**
 * Character portrait. Uses a raster illustration when the character has one, otherwise an
 * original anime-style portrait (cute girls / handsome boys) generated from the mentor's own look.
 */
export default function CharAvatar({
  name,
  accent,
  face,
  glyph,
  gender = "girl",
  image,
  size = 90,
  className = "",
  variantKey = "main",
}: Props) {
  const height = Math.round(size * 1.22);
  // If a character's photo file is missing, fall back to the generated portrait instead of a broken icon.
  const [broken, setBroken] = useState(false);
  const useImage = Boolean(image) && !broken;
  const svg = useMemo(
    () => (useImage ? "" : portraitSvg(mentorLook(name, gender, accent, face), `${name}${face}${variantKey}`)),
    [useImage, name, gender, accent, face, variantKey],
  );

  if (useImage) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-[18px] border ${className}`}
        style={{ width: size, height, borderColor: `${accent}40` }}
      >
        <img
          src={image}
          alt={name}
          className="h-full w-full object-cover object-top"
          draggable={false}
          onError={() => setBroken(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[18px] border ${className}`}
      style={{ width: size, height, borderColor: `${accent}38`, background: "#08080d" }}
    >
      <div className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={name} dangerouslySetInnerHTML={{ __html: svg }} />

      {/* gender chip */}
      <span
        className="absolute bottom-1 right-1 grid h-[15px] w-[15px] place-items-center rounded-full text-[8px] font-bold"
        style={{ background: accent, color: "#0b0b12" }}
        aria-hidden="true"
      >
        {gender === "boy" ? "♂" : "♀"}
      </span>

      {/* affinity glyph */}
      <span className="absolute left-1 top-1 text-[10px] leading-none drop-shadow" aria-hidden="true">
        {glyph}
      </span>
    </div>
  );
}
