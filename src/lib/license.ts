import { ed25519 } from "@noble/curves/ed25519";

import { ADMIN_ID, ADMIN_PUBLIC_KEY, KDF_ITERATIONS, KDF_SALT_PREFIX } from "@/lib/license-config";

/**
 * Offline passes.
 *
 * A "password" is a signed code: 4 bytes expiry (unix seconds, 0 = lifetime) + 4 bytes length
 * (minutes, 0 = lifetime) + a 64-byte Ed25519 signature over "HS1|role|id|expiry|minutes".
 * The app only contains the PUBLIC key, so it can check passes but cannot create them. The
 * private key is rebuilt from the admin password, which is never stored in the app.
 */

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_BYTES = 8 + 64;

export type Role = "user" | "admin";
export const adminId = () => ADMIN_ID.toLowerCase();

export function b32encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function b32decode(text: string): Uint8Array | null {
  const clean = text.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
    value &= (1 << bits) - 1;
  }
  return Uint8Array.from(out);
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function message(role: Role, username: string, exp: number, minutes: number): Uint8Array {
  return new TextEncoder().encode(`HS1|${role}|${username.toLowerCase()}|${exp}|${minutes}`);
}

function u32(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function readU32(bytes: Uint8Array, at: number): number {
  return ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
}

/** exp = unix seconds (0 = never), minutes = pass length (0 = lifetime). */
export function makeCode(seed: Uint8Array, role: Role, username: string, exp: number, minutes: number): string {
  const sig = ed25519.sign(message(role, username, exp, minutes), seed);
  const bytes = new Uint8Array(CODE_BYTES);
  bytes.set([...u32(exp), ...u32(minutes)], 0);
  bytes.set(sig, 8);
  return b32encode(bytes);
}

export type ParsedCode = { exp: number; minutes: number };

/** Returns the pass details if the code really was signed for this ID, otherwise null. */
export function checkCode(role: Role, username: string, code: string): ParsedCode | null {
  try {
    if (!ADMIN_PUBLIC_KEY) return null;
    const bytes = b32decode(code);
    if (!bytes || bytes.length !== CODE_BYTES) return null;
    const exp = readU32(bytes, 0);
    const minutes = readU32(bytes, 4);
    const ok = ed25519.verify(bytes.slice(8), message(role, username, exp, minutes), hexToBytes(ADMIN_PUBLIC_KEY));
    return ok ? { exp, minutes } : null;
  } catch {
    return null;
  }
}

/** Rebuilds the admin's signing key from the password; null when the password is wrong. */
export async function adminSeedFor(password: string): Promise<Uint8Array | null> {
  if (!ADMIN_PUBLIC_KEY || !password) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(KDF_SALT_PREFIX + adminId()), iterations: KDF_ITERATIONS },
    key,
    256,
  );
  const seed = new Uint8Array(bits);
  return bytesToHex(ed25519.getPublicKey(seed)) === ADMIN_PUBLIC_KEY ? seed : null;
}

/** Shows a code in readable chunks. Spaces and dashes are ignored when it is typed back in. */
export function groupCode(code: string): string {
  return code.match(/.{1,8}/g)?.join("-") ?? code;
}

// ── Pass lengths ────────────────────────────────────────────────────────

export function lengthText(minutes: number): string {
  if (minutes === 0) return "Lifetime";
  if (minutes % 1440 === 0) {
    const d = minutes / 1440;
    return `${d} Day${d === 1 ? "" : "s"}`;
  }
  if (minutes % 60 === 0) {
    const h = minutes / 60;
    return `${h} Hour${h === 1 ? "" : "s"}`;
  }
  return `${minutes} Min`;
}

export function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `user-${b32encode(bytes).slice(0, 5).toLowerCase()}`;
}
