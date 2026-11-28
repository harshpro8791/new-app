// Tiny shared flag so the bottom nav can show a "live" dot on the
// Focus tab while a timer is running (even on another tab).

type Listener = (running: boolean) => void;

let running = false;
const listeners = new Set<Listener>();

export function setFocusRunning(value: boolean) {
  if (running === value) return;
  running = value;
  listeners.forEach((fn) => fn(value));
}

export function isFocusRunning(): boolean {
  return running;
}

export function subscribeFocusRunning(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
