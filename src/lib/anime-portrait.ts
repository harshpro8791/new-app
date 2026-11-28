/**
 * Original anime-style portraits, drawn as SVG from a small "spec" (hair, eyes, outfit, accessory, mood).
 * Every mentor gets their own combination, so the whole cast looks different — no copied artwork.
 * viewBox is 200 x 244 (same 1 : 1.22 ratio as the avatar frame).
 */

export type Gender = "girl" | "boy";

export type PortraitSpec = {
  gender: Gender;
  hairStyle: number; // 0..2
  hair: string;
  eye: string;
  outfit: number; // 0..3
  outfitColor: string;
  accessory: number; // 0..5
  accessoryColor: string;
  mood: number; // 0 smile, 1 calm, 2 wink, 3 sleepy
  skin: number; // 0..2
  doodle: number; // 0..4
  accent: string;
};

// ── colour helpers ───────────────────────────────────────────────────────

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
}
/** t = 0 → a, t = 1 → b */
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
const dark = (c: string, t: number) => mix(c, "#05030a", t);
const light = (c: string, t: number) => mix(c, "#ffffff", t);

const SKINS = [
  { top: "#fff3ec", bottom: "#f8d9cb", shade: "#e8b9a6" },
  { top: "#ffe9db", bottom: "#f3c9b3", shade: "#dca58f" },
  { top: "#f6d2b8", bottom: "#e7b08f", shade: "#c98f72" },
];

// ── building blocks ──────────────────────────────────────────────────────

function eye(cx: number, cy: number, s: -1 | 1, spec: PortraitSpec, id: string, mode: "open" | "happy" | "sleepy"): string {
  const lash = "#1b1220";
  const girl = spec.gender === "girl";
  const sk = SKINS[spec.skin % SKINS.length];
  if (mode === "happy") {
    return `<path d="M${cx - 12} ${cy + 4} Q${cx} ${cy - 10} ${cx + 12} ${cy + 4}" fill="none" stroke="${lash}" stroke-width="3" stroke-linecap="round"/>
<path d="M${cx + s * 11} ${cy + 3} l${s * 4} -3" stroke="${lash}" stroke-width="2" stroke-linecap="round"/>`;
  }
  const rx = girl ? 13.2 : 11.8;
  const ry = girl ? 14.6 : 10.4;
  const top = cy - ry - 1.5;
  const lidFill =
    mode === "sleepy"
      ? `<path d="M${cx - 16} ${top - 4} H${cx + 16} V${cy - 1} Q${cx} ${cy + 5} ${cx - 16} ${cy - 1} Z" fill="${sk.top}"/>`
      : "";
  const sleepy =
    mode === "sleepy"
      ? `<path d="M${cx - 13} ${cy - 1} Q${cx} ${cy + 4} ${cx + 13} ${cy - 1}" fill="none" stroke="${lash}" stroke-width="2.8" stroke-linecap="round"/>`
      : "";
  return `<clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fffafa"/>
<g clip-path="url(#${id})">
<ellipse cx="${cx}" cy="${cy + 1.5}" rx="${rx - 2}" ry="${ry - 0.5}" fill="url(#${id}i)"/>
<ellipse cx="${cx}" cy="${cy + 1}" rx="${girl ? 5.4 : 4.4}" ry="${girl ? 7.2 : 5.2}" fill="${dark(spec.eye, 0.78)}"/>
<ellipse cx="${cx}" cy="${cy + ry - 2}" rx="${rx - 4}" ry="3.2" fill="${light(spec.eye, 0.55)}" opacity=".55"/>
<circle cx="${cx - 3.8}" cy="${cy - (girl ? 5.2 : 3.6)}" r="${girl ? 3.8 : 2.8}" fill="#fff"/>
<circle cx="${cx + 4}" cy="${cy + 5}" r="1.7" fill="#fff" opacity=".95"/>
<circle cx="${cx + 5.4}" cy="${cy - 3}" r=".9" fill="#fff" opacity=".8"/>
${lidFill}</g>${sleepy}
<path d="M${cx - rx - 1.5} ${cy + 1} C${cx - rx + 1} ${top - 1} ${cx + rx - 1} ${top - 1.5} ${cx + rx + 1.5} ${cy}" fill="none" stroke="${lash}" stroke-width="${girl ? 3.6 : 3.8}" stroke-linecap="round"/>
<path d="M${cx + s * (rx + 1.5)} ${cy + 0.5} l${s * (girl ? 4.2 : 3.2)} ${girl ? -3.6 : -2}" stroke="${lash}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M${cx - rx + 3} ${top - 2.6} Q${cx} ${top - 5.4} ${cx + rx - 3} ${top - 2.4}" fill="none" stroke="${dark(sk.shade, 0.25)}" stroke-width=".9" opacity=".7"/>
<path d="M${cx - rx + 3} ${cy + ry - 1.5} Q${cx} ${cy + ry + 1.8} ${cx + rx - 3} ${cy + ry - 1.5}" fill="none" stroke="${lash}" stroke-width=".9" opacity=".55"/>`;
}

function mouth(mood: number, girl: boolean): string {
  const c = "#a24b5c";
  if (mood === 0) {
    return `<path d="M92.5 147 Q100 156 107.5 147 Q100 150.5 92.5 147 Z" fill="#c75a6d" stroke="${c}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M96 150.6 Q100 153 104 150.6" fill="none" stroke="#ffb0bd" stroke-width="1" opacity=".8"/>`;
  }
  if (mood === 2) {
    return `<path d="M93.5 147.5 Q100 154 106.5 147.5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
<path d="M104.5 146.6 q2.2 .6 3 2.6" fill="none" stroke="${c}" stroke-width="1" opacity=".6"/>`;
  }
  if (mood === 3) {
    return `<ellipse cx="100" cy="149" rx="2.6" ry="2.2" fill="#c75a6d" stroke="${c}" stroke-width="1"/>`;
  }
  return girl
    ? `<path d="M95.5 148.5 Q100 151.2 104.5 148.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`
    : `<path d="M94.5 149 Q99 150.6 105.5 147.6" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
}

function backHair(spec: PortraitSpec, fill: string, tie: string): string {
  if (spec.gender === "boy") {
    // hood / nothing behind; the top hair mass covers the head
    return spec.accessory % 6 === 2 && spec.outfit % 4 === 2
      ? `<path d="M42 200 C34 120 56 60 100 58 C144 60 166 120 158 200 Z" fill="${dark(spec.outfitColor, 0.25)}"/>`
      : "";
  }
  switch (spec.hairStyle % 3) {
    case 0: // long
      return `<path d="M100 32 C52 30 34 70 38 116 C40 150 24 180 28 226 C54 238 76 218 82 196 L118 196 C124 218 146 238 172 226 C176 180 160 150 162 116 C166 70 148 30 100 32 Z" fill="${fill}"/>`;
    case 1: // twin tails
      return `<path d="M100 32 C56 32 40 70 42 112 C44 138 52 150 62 152 L138 152 C148 150 156 138 158 112 C160 70 144 32 100 32 Z" fill="${fill}"/>
<path d="M54 108 C26 118 14 164 24 214 C42 206 56 168 62 130 Z" fill="${fill}"/>
<path d="M146 108 C174 118 186 164 176 214 C158 206 144 168 138 130 Z" fill="${fill}"/>
<circle cx="54" cy="108" r="6" fill="${tie}"/><circle cx="146" cy="108" r="6" fill="${tie}"/>`;
    default: // bob
      return `<path d="M100 32 C54 32 36 70 38 118 C38 152 44 170 58 180 C74 188 88 180 92 170 L108 170 C112 180 126 188 142 180 C156 170 162 152 162 118 C164 70 146 32 100 32 Z" fill="${fill}"/>`;
  }
}

function sideLocks(spec: PortraitSpec, fill: string): string {
  if (spec.gender === "boy") return "";
  switch (spec.hairStyle % 3) {
    case 0:
      return `<path d="M64 98 C52 130 52 170 44 214 C60 208 72 186 74 154 C76 128 72 112 64 98 Z" fill="${fill}"/>
<path d="M136 98 C148 130 148 170 156 214 C140 208 128 186 126 154 C124 128 128 112 136 98 Z" fill="${fill}"/>`;
    case 1:
      return `<path d="M62 100 C54 122 56 142 62 156 C70 144 74 124 72 104 Z" fill="${fill}"/>
<path d="M138 100 C146 122 144 142 138 156 C130 144 126 124 128 104 Z" fill="${fill}"/>`;
    default:
      return `<path d="M62 100 C52 128 54 156 62 176 C76 172 80 150 76 122 Z" fill="${fill}"/>
<path d="M138 100 C148 128 146 156 138 176 C124 172 120 150 124 122 Z" fill="${fill}"/>`;
  }
}

function bangs(spec: PortraitSpec, fill: string, shine: string, line: string): string {
  if (spec.gender === "girl") {
    const blunt = spec.hairStyle % 3 === 2;
    const body = blunt
      ? `M56 112 C50 66 74 42 100 42 C126 42 150 66 144 112 C130 104 114 102 100 102 C86 102 70 104 56 112 Z`
      : `M56 116 C48 70 72 40 100 40 C128 40 152 70 144 116 C141 98 133 84 121 79 C119 94 109 100 100 78 C95 96 83 98 79 80 C67 88 59 102 56 116 Z`;
    return `<path d="${body}" fill="${fill}"/>
<path d="${blunt ? "M70 60 C84 48 116 48 130 60" : "M68 62 C84 47 116 47 132 62"}" fill="none" stroke="${shine}" stroke-width="5.5" stroke-linecap="round" opacity=".55" filter="url(#SOFT)"/>
<path d="M78 56 C76 70 74 84 76 96 M96 48 C94 62 94 74 98 88 M120 52 C124 64 126 76 124 90" fill="none" stroke="${line}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`;
  }
  switch (spec.hairStyle % 3) {
    case 0: // messy
      return `<path d="M54 112 C46 62 70 34 102 34 C136 34 156 64 146 112 C143 100 140 90 134 84 L130 100 L120 82 L112 98 L102 80 L92 98 L84 82 L74 98 L68 88 C62 96 58 104 54 112 Z" fill="${fill}"/>
<path d="M70 46 L62 28 L82 38 L90 22 L102 36 L114 22 L120 38 L140 30 L132 52 Z" fill="${fill}"/>
<path d="M70 58 C84 44 118 44 134 58" fill="none" stroke="${shine}" stroke-width="5" stroke-linecap="round" opacity=".5" filter="url(#SOFT)"/>
<path d="M84 52 L88 80 M102 48 L104 78 M120 52 L118 80 M72 66 L80 92" fill="none" stroke="${line}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
    case 1: // spiky
      return `<path d="M54 114 C46 66 66 40 100 38 C136 38 156 66 146 114 C144 100 140 92 134 86 L132 104 L122 84 L114 100 L100 76 L88 100 L80 84 L68 104 L66 88 C60 96 56 104 54 114 Z" fill="${fill}"/>
<path d="M66 52 L50 30 L78 40 L84 16 L98 38 L112 12 L120 38 L146 22 L140 54 Z" fill="${fill}"/>
<path d="M72 60 C86 46 116 46 132 60" fill="none" stroke="${shine}" stroke-width="5" stroke-linecap="round" opacity=".5" filter="url(#SOFT)"/>
<path d="M86 50 L90 78 M102 44 L102 74 M118 50 L114 78 M74 64 L80 90" fill="none" stroke="${line}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
    default: // side part, longer fringe
      return `<path d="M52 118 C44 64 70 34 104 34 C138 34 156 66 146 112 C138 96 128 88 116 86 C104 100 82 98 62 108 C58 112 54 116 52 118 Z" fill="${fill}"/>
<path d="M62 100 C74 96 96 92 108 74 C110 90 100 102 84 108 Z" fill="${fill}"/>
<path d="M72 56 C88 42 120 44 134 58" fill="none" stroke="${shine}" stroke-width="5" stroke-linecap="round" opacity=".5" filter="url(#SOFT)"/>
<path d="M84 50 C82 66 80 80 76 94 M104 46 C104 60 108 72 112 84" fill="none" stroke="${line}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`;
  }
}

function body(spec: PortraitSpec, id: string): string {
  const girl = spec.gender === "girl";
  const sk = SKINS[spec.skin % SKINS.length];
  const c = spec.outfitColor;
  const cDark = dark(c, 0.28);
  const neck = `<path d="M86 150 L86 182 C90 192 110 192 114 182 L114 150 Z" fill="${sk.bottom}"/>
<path d="M86 160 C94 170 106 170 114 160 L114 150 L86 150 Z" fill="${sk.shade}" opacity=".55"/>`;
  let torso: string;
  if (girl) {
    switch (spec.outfit % 4) {
      case 0: // off-shoulder knit + ribbons
        torso = `<path d="M10 244 C12 206 50 190 100 192 C150 190 188 206 190 244 Z" fill="${c}"/>
<path d="M56 196 C70 214 130 214 144 196 C136 184 64 184 56 196 Z" fill="${sk.top}"/>
<path d="M60 196 C74 212 126 212 140 196" fill="none" stroke="${cDark}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
<path d="M12 232 C40 218 60 224 74 244 L10 244 Z" fill="${light(c, 0.12)}"/>
<path d="M100 206 l-12 -6 l0 12 Z M100 206 l12 -6 l0 12 Z" fill="#161018"/><circle cx="100" cy="206" r="2.6" fill="#e9e1ee"/>`;
        break;
      case 1: // school uniform + tie
        torso = `<path d="M12 244 C16 208 52 192 100 194 C148 192 184 208 188 244 Z" fill="${dark(c, 0.1)}"/>
<path d="M76 192 L100 222 L124 192 C116 188 84 188 76 192 Z" fill="#fbf7fb"/>
<path d="M100 202 l-7 8 l7 30 l7 -30 Z" fill="#1c1626"/><path d="M96 200 h8 l-2 6 h-4 Z" fill="#2a2236"/>
<path d="M76 192 L92 214 L84 226 L62 200 Z M124 192 L108 214 L116 226 L138 200 Z" fill="#fbf7fb" opacity=".95"/>`;
        break;
      case 2: // hoodie
        torso = `<path d="M8 244 C10 206 50 190 100 192 C150 190 190 206 192 244 Z" fill="${c}"/>
<path d="M64 194 C80 218 120 218 136 194 C126 182 74 182 64 194 Z" fill="${dark(c, 0.22)}"/>
<path d="M88 206 V236 M112 206 V236" stroke="${light(c, 0.5)}" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="88" cy="238" r="2.4" fill="${light(c, 0.5)}"/><circle cx="112" cy="238" r="2.4" fill="${light(c, 0.5)}"/>`;
        break;
      default: // strap dress + bow
        torso = `<path d="M16 244 C20 210 56 194 100 196 C144 194 180 210 184 244 Z" fill="${c}"/>
<path d="M62 200 C76 212 124 212 138 200 L142 192 C124 184 76 184 58 192 Z" fill="${sk.top}"/>
<path d="M70 196 L66 244 M130 196 L134 244" stroke="${cDark}" stroke-width="5" stroke-linecap="round"/>
<path d="M100 204 C88 194 84 210 98 208 C86 214 92 222 100 212 C108 222 114 214 102 208 C116 210 112 194 100 204 Z" fill="${light(c, 0.35)}"/>`;
    }
  } else {
    switch (spec.outfit % 4) {
      case 0: // track jacket
        torso = `<path d="M6 244 C8 204 48 188 100 190 C152 188 192 204 194 244 Z" fill="${c}"/>
<path d="M78 192 L100 244 L122 192 C112 188 88 188 78 192 Z" fill="#f6f3ff"/>
<path d="M82 190 L100 244" stroke="${cDark}" stroke-width="2"/><path d="M118 190 L100 244" stroke="${cDark}" stroke-width="2"/>
<path d="M70 190 L56 244 M130 190 L144 244" stroke="#ffffff" stroke-width="3" opacity=".85" stroke-linecap="round"/>
<path d="M62 188 L82 190 L90 206 L72 214 Z M138 188 L118 190 L110 206 L128 214 Z" fill="${light(c, 0.14)}"/>`;
        break;
      case 1: // blazer + tie
        torso = `<path d="M8 244 C12 206 50 190 100 192 C150 190 188 206 192 244 Z" fill="${dark(c, 0.15)}"/>
<path d="M82 192 L100 226 L118 192 C110 188 90 188 82 192 Z" fill="#f7f4fa"/>
<path d="M100 200 l-6 8 l6 36 l6 -36 Z" fill="${spec.accessoryColor}"/>
<path d="M82 192 L96 222 L74 244 L58 204 Z M118 192 L104 222 L126 244 L142 204 Z" fill="${dark(c, 0.3)}"/>`;
        break;
      case 2: // hoodie
        torso = `<path d="M4 244 C8 206 46 190 100 192 C154 190 192 206 196 244 Z" fill="${c}"/>
<path d="M62 194 C80 220 120 220 138 194 C126 182 74 182 62 194 Z" fill="${dark(c, 0.25)}"/>
<path d="M90 208 V240 M110 208 V240" stroke="${light(c, 0.5)}" stroke-width="2.6" stroke-linecap="round"/>`;
        break;
      default: // open-collar dark shirt
        torso = `<path d="M8 244 C12 206 50 190 100 192 C150 190 188 206 192 244 Z" fill="${dark(c, 0.3)}"/>
<path d="M80 192 L100 232 L120 192 Z" fill="${sk.bottom}"/>
<path d="M80 192 L100 232 L68 214 L66 196 Z M120 192 L100 232 L132 214 L134 196 Z" fill="${dark(c, 0.42)}"/>
<path d="M92 212 C98 218 104 218 108 212" fill="none" stroke="${light(spec.accessoryColor, 0.2)}" stroke-width="1.4"/><circle cx="100" cy="220" r="2.2" fill="${spec.accessoryColor}"/>`;
    }
  }
  return `${neck}${torso}`;
}

function accessory(spec: PortraitSpec, hairShade: string): string {
  const a = spec.accessoryColor;
  const girl = spec.gender === "girl";
  if (girl) {
    switch (spec.accessory % 6) {
      case 0: // big bow on the side
        return `<g transform="translate(138 56) rotate(14)"><path d="M0 0 C-22 -18 -30 6 -22 18 C-14 22 -6 10 0 0 Z M0 0 C22 -18 30 6 22 18 C14 22 6 10 0 0 Z" fill="${a}"/>
<path d="M0 0 C-12 -8 -16 4 -12 10 M0 0 C12 -8 16 4 12 10" fill="none" stroke="${light(a, 0.45)}" stroke-width="1.4" opacity=".8"/><circle cx="0" cy="2" r="5" fill="${dark(a, 0.2)}"/><path d="M-3 6 L-10 28 L-2 22 Z M3 6 L10 28 L2 22 Z" fill="${a}"/></g>`;
      case 1: // hair pins
        return `<g transform="rotate(-18 128 76)"><rect x="118" y="73" width="22" height="4.4" rx="2.2" fill="${a}"/><rect x="118" y="82" width="22" height="4.4" rx="2.2" fill="${light(a, 0.3)}"/></g><circle cx="122" cy="62" r="3" fill="${light(a, 0.5)}"/>`;
      case 2: // cat ears headband
        return `<path d="M58 62 L52 22 L88 46 Z" fill="${hairShade}"/><path d="M60 56 L57 32 L80 48 Z" fill="${light(a, 0.1)}" opacity=".85"/>
<path d="M142 62 L148 22 L112 46 Z" fill="${hairShade}"/><path d="M140 56 L143 32 L120 48 Z" fill="${light(a, 0.1)}" opacity=".85"/>`;
      case 3: // flower
        return `<g transform="translate(60 62)">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-9" rx="6.5" ry="9" fill="${a}" transform="rotate(${r})"/>`).join("")}<circle r="5" fill="#ffe27a"/></g>`;
      case 4: // star clip + earring
        return `<path d="M134 74 l3.2 7 l7.6 .8 l-5.7 5.2 l1.7 7.6 l-6.8 -3.9 l-6.8 3.9 l1.7 -7.6 l-5.7 -5.2 l7.6 -.8 Z" fill="${a}"/><circle cx="62" cy="140" r="3.2" fill="${a}"/><path d="M62 143 v7" stroke="${a}" stroke-width="1.4"/>`;
      default: // small ribbon headband
        return `<path d="M62 70 C80 48 120 48 138 70" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round" opacity=".9"/><g transform="translate(78 54)"><path d="M0 0 C-10 -8 -12 4 -8 8 C-3 8 -1 4 0 0 Z M0 0 C10 -8 12 4 8 8 C3 8 1 4 0 0 Z" fill="${a}"/><circle r="2.8" fill="${dark(a, 0.2)}"/></g>`;
    }
  }
  switch (spec.accessory % 6) {
    case 0: // headphones on the head
      return `<path d="M54 118 C50 40 150 40 146 118" fill="none" stroke="${dark(a, 0.25)}" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="52" cy="124" rx="9" ry="15" fill="${a}"/><ellipse cx="148" cy="124" rx="9" ry="15" fill="${a}"/>
<ellipse cx="55" cy="124" rx="4.6" ry="9.5" fill="${dark(a, 0.35)}"/><ellipse cx="145" cy="124" rx="4.6" ry="9.5" fill="${dark(a, 0.35)}"/>`;
    case 1: // glasses
      return `<g fill="none" stroke="${a}" stroke-width="2.4"><rect x="62" y="104" width="32" height="28" rx="10"/><rect x="106" y="104" width="32" height="28" rx="10"/><path d="M94 116 H106"/></g><path d="M68 108 l8 -2 M112 108 l8 -2" stroke="#fff" stroke-width="1.4" opacity=".5" stroke-linecap="round"/>`;
    case 2: // hood is drawn behind; add a small earring
      return `<circle cx="60" cy="142" r="2.8" fill="${a}"/>`;
    case 3: // bandage on cheek
      return `<g transform="rotate(-24 122 142)"><rect x="110" y="138" width="24" height="9" rx="2.5" fill="#f5e7c8"/><path d="M118 138 v9 M126 138 v9" stroke="#e0c99a" stroke-width="1"/></g>`;
    case 4: // earring + hair clip
      return `<circle cx="140" cy="138" r="3" fill="${a}"/><path d="M140 141 v8" stroke="${a}" stroke-width="1.4"/><path d="M66 70 l14 -6 M68 78 l14 -6" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`;
    default: // none, just a tiny sparkle
      return `<path d="M148 70 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 Z" fill="${light(a, 0.4)}" opacity=".9"/>`;
  }
}

function doodle(kind: number, color: string): string {
  const s = `fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"`;
  switch (kind % 5) {
    case 0:
      return `<path d="M26 64 C16 52 4 62 14 74 C18 78 24 80 26 84 C28 80 34 78 38 74 C46 66 40 54 30 62" ${s} transform="translate(8 8) scale(.8)"/>
<path d="M170 120 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" ${s}/>`;
    case 1:
      return `<path d="M26 74 C18 66 12 76 20 82 C26 78 28 76 26 74 Z M26 74 C34 66 40 76 32 82 C26 78 24 76 26 74 Z M26 78 l-5 14 M26 78 l5 14" ${s}/>
<circle cx="166" cy="62" r="3" ${s}/><circle cx="176" cy="92" r="1.6" ${s}/>`;
    case 2:
      return `<path d="M20 70 q6 -8 12 0 q6 8 12 0" ${s}/><path d="M168 56 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1 Z" ${s}/>`;
    case 3:
      return `<path d="M168 70 h14 l-14 14 h14" ${s}/><path d="M154 54 h9 l-9 9 h9" ${s} transform="scale(.8) translate(40 12)"/><path d="M22 100 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" ${s}/>`;
    default:
      return `<circle cx="24" cy="70" r="4" ${s}/><circle cx="36" cy="92" r="2" ${s}/><path d="M168 66 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" ${s}/><circle cx="176" cy="108" r="2.4" ${s}/>`;
  }
}

/** Full SVG markup. `uid` keeps gradient / clip ids unique when several portraits are on screen. */
export function portraitSvg(spec: PortraitSpec, uidRaw: string): string {
  const uid = uidRaw.replace(/[^a-zA-Z0-9]/g, "");
  const girl = spec.gender === "girl";
  const sk = SKINS[spec.skin % SKINS.length];
  const hairLight = light(spec.hair, 0.22);
  const hairDark = dark(spec.hair, 0.4);
  const shine = light(spec.hair, 0.72);
  const lineHair = dark(spec.hair, 0.6);
  const glow = spec.accent;
  const mood = spec.mood % 4;
  const eyeMode = mood === 2 ? "open" : mood === 3 ? "sleepy" : "open";
  const leftEye = eye(79, 122, -1, spec, `${uid}el`, mood === 2 ? "happy" : (eyeMode as "open" | "sleepy"));
  const rightEye = eye(121, 122, 1, spec, `${uid}er`, eyeMode as "open" | "sleepy");

  const soft = "url(#" + uid + "soft)";
  const bangsSvg = bangs(spec, `url(#${uid}hair)`, shine, lineHair).replace(/url\(#SOFT\)/g, soft);
  const faceShape = girl
    ? "M100 50 C132 50 143 84 141 114 C139 140 122 162 100 168 C78 162 61 140 59 114 C57 84 68 50 100 50 Z"
    : "M100 52 C128 52 140 82 139 112 C138 138 122 164 100 171 C78 164 62 138 61 112 C60 82 72 52 100 52 Z";
  const brows = girl
    ? ""
    : `<path d="M65 107 Q79 98 94 104 M106 104 Q121 98 135 107" fill="none" stroke="${lineHair}" stroke-width="3.2" stroke-linecap="round"/>`;
  const nose = `<path d="M99 136 q1.6 3 3.4 1.6" fill="none" stroke="${sk.shade}" stroke-width="1.4" stroke-linecap="round"/>`;
  const blush = `<ellipse cx="68" cy="140" rx="10.5" ry="5.4" fill="#ff6f8b" opacity="${girl ? 0.34 : 0.1}"/><ellipse cx="132" cy="140" rx="10.5" ry="5.4" fill="#ff6f8b" opacity="${girl ? 0.34 : 0.1}"/>
${girl ? `<path d="M62 142 l3 -4 M67 143 l3 -4 M127 143 l3 -4 M132 142 l3 -4" stroke="#ff4f72" stroke-width=".9" stroke-linecap="round" opacity=".5"/>` : ""}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 244" preserveAspectRatio="xMidYMid slice" role="img">
<defs>
<radialGradient id="${uid}bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${mix(glow, "#0a0810", 0.55)}"/><stop offset="1" stop-color="${mix(glow, "#07050c", 0.9)}"/></radialGradient>
<linearGradient id="${uid}hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hairLight}"/><stop offset=".45" stop-color="${spec.hair}"/><stop offset="1" stop-color="${hairDark}"/></linearGradient>
<linearGradient id="${uid}skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk.top}"/><stop offset="1" stop-color="${sk.bottom}"/></linearGradient>
<linearGradient id="${uid}eli" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark(spec.eye, 0.5)}"/><stop offset=".55" stop-color="${spec.eye}"/><stop offset="1" stop-color="${light(spec.eye, 0.5)}"/></linearGradient>
<linearGradient id="${uid}eri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark(spec.eye, 0.5)}"/><stop offset=".55" stop-color="${spec.eye}"/><stop offset="1" stop-color="${light(spec.eye, 0.5)}"/></linearGradient>
<filter id="${uid}soft"><feGaussianBlur stdDeviation="1.3"/></filter>
</defs>
<rect width="200" height="244" fill="url(#${uid}bg)"/>
<circle cx="100" cy="112" r="86" fill="${glow}" opacity=".16"/>
<circle cx="100" cy="112" r="60" fill="${glow}" opacity=".12"/>
${doodle(spec.doodle, light(glow, 0.55))}
${backHair(spec, `url(#${uid}hair)`, spec.accessoryColor)}
${body(spec, uid)}
${sideLocks(spec, `url(#${uid}hair)`)}
<path d="${faceShape}" fill="url(#${uid}skin)"/>
<path d="M62 100 C70 112 130 112 138 100 C136 84 124 60 100 60 C76 60 64 84 62 100 Z" fill="${sk.shade}" opacity=".16"/>
${girl ? "" : `<path d="M62 126 C64 150 80 168 100 171 C120 168 136 150 138 126 C132 152 116 164 100 166 C84 164 68 152 62 126 Z" fill="${sk.shade}" opacity=".35"/>`}
${blush}${leftEye}${rightEye}${brows}${nose}${mouth(mood, girl)}
${bangsSvg}
${accessory(spec, hairDark)}
</svg>`.replace(/url\(#([a-z0-9]+)el\)/g, "url(#$1el)");
}
