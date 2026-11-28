import type { Gender, PortraitSpec } from "@/lib/anime-portrait";
import { ROSTER } from "@/lib/quotes-roster";

/**
 * Gives every mentor their own look (hair, eyes, outfit, accessory, mood).
 * Roster mentors are numbered in order, so no two share the same combination;
 * anyone else falls back to a look derived from their name.
 */

const GIRL_HAIR = ["#1f1822", "#5a3a2c", "#ece9f6", "#f08fb4", "#4a6fd6", "#8e63d8", "#f2d27a", "#c8453b", "#3fb8aa", "#b9a4f0", "#2b3a6e", "#e0709a"];
const BOY_HAIR = ["#1b1722", "#3d2b24", "#6a4833", "#d9dbe8", "#f0cf7a", "#263a78", "#7d93c9", "#8a3a2c", "#2f8f8a", "#5a3d8f", "#2a2a33", "#a0643c"];
const EYES = ["#d4324f", "#4f86f0", "#3fa66b", "#9b5de5", "#e8a33a", "#2e9ad6", "#e56fa3", "#d6a23a"];
const GIRL_OUTFIT = ["#efe3ef", "#cdb8f0", "#a9cdf5", "#f3b6cf", "#2f2c3c", "#bfe8d6", "#f3e6c8", "#e7d0ff"];
const BOY_OUTFIT = ["#2f5fd0", "#2a2a38", "#2f4a45", "#6a2a3a", "#e8e8f0", "#3a3f8f", "#4a4036", "#1f3a5f"];
const ACCENTS = ["#f7eefa", "#ff7ba5", "#9fd3ff", "#ffd36b", "#c7a0ff", "#7ee0c2", "#ff9a76", "#ff5f6d"];

function mixHex(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

function hash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function build(gender: Gender, accent: string, n: number): PortraitSpec {
  const girl = gender === "girl";
  const hairs = girl ? GIRL_HAIR : BOY_HAIR;
  const outfits = girl ? GIRL_OUTFIT : BOY_OUTFIT;
  return {
    gender,
    hairStyle: (n + Math.floor(n / 12)) % 3,
    hair: hairs[(n * 5 + (girl ? 1 : 2)) % hairs.length],
    eye: EYES[(n * 3 + (girl ? 2 : 5)) % EYES.length],
    outfit: (n + Math.floor(n / 4)) % 4,
    outfitColor: n % 3 === 0 ? mixHex(accent, girl ? "#ffffff" : "#0a0a14", girl ? 0.3 : 0.45) : outfits[(n * 2 + 1) % outfits.length],
    accessory: (n * 5 + 2) % 6,
    accessoryColor: ACCENTS[(n * 3 + 1) % ACCENTS.length],
    mood: (n * 3 + 1) % 4,
    skin: n % 9 === 4 ? 1 : n % 13 === 7 ? 2 : 0,
    doodle: n % 5,
    accent,
  };
}

const LOOKS = new Map<string, PortraitSpec>();
{
  let girls = 0;
  let boys = 0;
  for (const m of ROSTER) {
    const gender: Gender = m.gender === "boy" ? "boy" : "girl";
    const n = gender === "girl" ? girls++ : boys++;
    LOOKS.set(m.name.toLowerCase(), build(gender, m.accent, n));
  }
}

export function mentorLook(name: string, gender: Gender, accent: string, face: number): PortraitSpec {
  return LOOKS.get(name.toLowerCase()) ?? build(gender, accent, (hash(name) + face) % 40);
}
