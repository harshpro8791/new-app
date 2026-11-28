// Synthesized ambient sounds for the Focus tab — pure Web Audio,
// no audio files needed. Multiple sounds can be mixed together.

export type SoundId = "white" | "brown" | "rain" | "cafe" | "gamma";

export const SOUND_LIST: Array<{
  id: SoundId;
  name: string;
  emoji: string;
  hint: string;
}> = [
  { id: "white", name: "White noise", emoji: "📻", hint: "Masks distractions" },
  { id: "brown", name: "Brown noise", emoji: "🌊", hint: "Deep & calming" },
  { id: "rain", name: "Rainy day", emoji: "🌧️", hint: "Soft rainfall" },
  { id: "cafe", name: "Study café", emoji: "☕", hint: "Cozy murmur" },
  { id: "gamma", name: "40Hz focus", emoji: "🧠", hint: "Study wave · 🎧 best" },
];

type StopFn = () => void;
type Listener = (playing: SoundId[]) => void;

const VOLUME_KEY = "habit-focus-volume";

function makeNoiseBuffer(ctx: AudioContext, kind: "white" | "brown"): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  if (kind === "white") {
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  } else {
    // Brown noise = integrated white noise with a leak, normalized up.
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return buffer;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers: Partial<Record<"white" | "brown", AudioBuffer>> = {};
  private active = new Map<SoundId, StopFn>();
  private listeners = new Set<Listener>();
  private volume = 0.7;

  constructor() {
    if (typeof window !== "undefined") {
      const saved = Number(window.localStorage.getItem(VOLUME_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) {
        this.volume = saved;
      }
    }
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  getPlaying(): SoundId[] {
    return [...this.active.keys()];
  }

  isPlaying(id: SoundId): boolean {
    return this.active.has(id);
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(value: number) {
    this.volume = Math.min(1, Math.max(0, value));
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VOLUME_KEY, String(this.volume));
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume ** 1.4, this.ctx.currentTime, 0.05);
    }
  }

  private ensureCtx(): AudioContext {
    if (!this.ctx || !this.master) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume ** 1.4;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private noiseSource(kind: "white" | "brown"): AudioBufferSourceNode {
    const ctx = this.ensureCtx();
    this.buffers[kind] ??= makeNoiseBuffer(ctx, kind);
    const src = ctx.createBufferSource();
    src.buffer = this.buffers[kind] ?? null;
    src.loop = true;
    return src;
  }

  private emit() {
    const playing = this.getPlaying();
    this.listeners.forEach((fn) => fn(playing));
  }

  async toggle(id: SoundId): Promise<boolean> {
    if (this.active.has(id)) {
      this.stop(id);
      return false;
    }
    const builders: Record<SoundId, () => StopFn> = {
      white: () => this.buildWhite(),
      brown: () => this.buildBrown(),
      rain: () => this.buildRain(),
      cafe: () => this.buildCafe(),
      gamma: () => this.buildGamma(),
    };
    try {
      this.ensureCtx();
      const stop = builders[id]();
      this.active.set(id, stop);
    } catch {
      return false;
    }
    this.emit();
    return true;
  }

  stop(id: SoundId) {
    const fn = this.active.get(id);
    if (!fn) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
    this.active.delete(id);
    this.emit();
  }

  stopAll() {
    [...this.active.keys()].forEach((id) => this.stop(id));
  }

  /** Gentle two-note bell when a phase finishes. */
  chime(kind: "focus" | "break") {
    try {
      const ctx = this.ensureCtx();
      const out = this.master;
      if (!out) return;
      const notes = kind === "focus" ? [880, 1174.66] : [659.25, 880];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + index * 0.3;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.45, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.65);
      });
    } catch {
      /* audio unavailable — vibration + toast still fire */
    }
  }

  private buildWhite(): StopFn {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) throw new Error("no audio");
    const src = this.noiseSource("white");
    const gain = ctx.createGain();
    gain.gain.value = 0.32;
    src.connect(gain);
    gain.connect(out);
    src.start();
    return () => {
      try {
        src.stop();
      } catch {
        /* ignore */
      }
      src.disconnect();
      gain.disconnect();
    };
  }

  private buildBrown(): StopFn {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) throw new Error("no audio");
    const src = this.noiseSource("brown");
    const gain = ctx.createGain();
    gain.gain.value = 0.7;
    src.connect(gain);
    gain.connect(out);
    src.start();
    return () => {
      try {
        src.stop();
      } catch {
        /* ignore */
      }
      src.disconnect();
      gain.disconnect();
    };
  }

  private buildRain(): StopFn {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) throw new Error("no audio");
    const nodes: AudioNode[] = [];
    const sources: AudioBufferSourceNode[] = [];

    // Main patter: band-passed white noise with a slow swell.
    const src = this.noiseSource("white");
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1700;
    band.Q.value = 0.45;
    const gain = ctx.createGain();
    gain.gain.value = 0.34;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.1;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(band);
    band.connect(gain);
    gain.connect(out);

    // Airy top hiss.
    const srcTop = this.noiseSource("white");
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 6000;
    const gainTop = ctx.createGain();
    gainTop.gain.value = 0.045;
    srcTop.connect(high);
    high.connect(gainTop);
    gainTop.connect(out);

    // Low rumble underneath.
    const srcLow = this.noiseSource("brown");
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 320;
    const gainLow = ctx.createGain();
    gainLow.gain.value = 0.3;
    srcLow.connect(low);
    low.connect(gainLow);
    gainLow.connect(out);

    sources.push(src, srcTop, srcLow);
    nodes.push(band, gain, lfo, lfoGain, high, gainTop, low, gainLow);
    sources.forEach((s) => s.start());
    lfo.start();

    return () => {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* ignore */
        }
        s.disconnect();
      });
      try {
        lfo.stop();
      } catch {
        /* ignore */
      }
      nodes.forEach((n) => n.disconnect());
    };
  }

  private buildCafe(): StopFn {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) throw new Error("no audio");
    const nodes: AudioNode[] = [];
    const sources: AudioBufferSourceNode[] = [];

    // Warm crowd murmur: band-passed brown noise with slow swells.
    const src = this.noiseSource("brown");
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 480;
    band.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(band);
    band.connect(gain);
    gain.connect(out);

    // Distant clinks / chatter shimmer.
    const srcTop = this.noiseSource("white");
    const bandTop = ctx.createBiquadFilter();
    bandTop.type = "bandpass";
    bandTop.frequency.value = 2800;
    bandTop.Q.value = 3;
    const gainTop = ctx.createGain();
    gainTop.gain.value = 0.035;
    const lfoTop = ctx.createOscillator();
    lfoTop.type = "sine";
    lfoTop.frequency.value = 0.17;
    const lfoTopGain = ctx.createGain();
    lfoTopGain.gain.value = 0.02;
    lfoTop.connect(lfoTopGain);
    lfoTopGain.connect(gainTop.gain);
    srcTop.connect(bandTop);
    bandTop.connect(gainTop);
    gainTop.connect(out);

    sources.push(src, srcTop);
    nodes.push(band, gain, lfo, lfoGain, bandTop, gainTop, lfoTop, lfoTopGain);
    sources.forEach((s) => s.start());
    lfo.start();
    lfoTop.start();

    return () => {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* ignore */
        }
        s.disconnect();
      });
      [lfo, lfoTop].forEach((o) => {
        try {
          o.stop();
        } catch {
          /* ignore */
        }
      });
      nodes.forEach((n) => n.disconnect());
    };
  }

  private buildGamma(): StopFn {
    // 40Hz "study wave": a soft 196Hz tone pulsing 40x per second
    // (isochronic-style, audible on phone speakers) + a quiet 40Hz
    // sub you can feel on earphones.
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) throw new Error("no audio");
    const carrier = ctx.createOscillator();
    carrier.type = "sine";
    carrier.frequency.value = 196;
    const mod = ctx.createGain();
    mod.gain.value = 0.5;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 40;
    const level = ctx.createGain();
    level.gain.value = 0.34;
    lfo.connect(depth);
    depth.connect(mod.gain);
    carrier.connect(mod);
    mod.connect(level);
    level.connect(out);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = 40;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.05;
    sub.connect(subGain);
    subGain.connect(out);

    carrier.start();
    lfo.start();
    sub.start();

    return () => {
      [carrier, lfo, sub].forEach((o) => {
        try {
          o.stop();
        } catch {
          /* ignore */
        }
        o.disconnect();
      });
      [mod, depth, level, subGain].forEach((g) => g.disconnect());
    };
  }
}

export const soundEngine = new SoundEngine();
