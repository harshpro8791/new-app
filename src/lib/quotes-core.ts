// Mentor characters for the top banner. Each character has its own colour
// theme, portrait and a pool of ~50 English quotes. A random quote is drawn
// per character on every page load so repeats stay rare.

import { SYSTEM_QUOTES } from "@/lib/quotes-pool";

export type Mentor = {
  id: string;
  name: string;
  title: string;
  image?: string;
  /** Primary accent — used for the banner tint, dots and name colour. */
  accent: string;
  /** Two-stop banner background, matched to the character's palette. */
  banner?: [string, string];
  /** Procedural avatar look (used when no portrait art exists). */
  gender?: "girl" | "boy";
  face?: number;
  glyph?: string;
  quotes: string[];
};

// The cast now lives entirely in quotes-roster.ts (illustrated portraits).
export const CORE_MENTORS: Mentor[] = [];
