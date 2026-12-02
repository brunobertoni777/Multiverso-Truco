const listeners = new Map();

export function on(evento, fn) {
  if (!listeners.has(evento)) listeners.set(evento, new Set());
  listeners.get(evento).add(fn);
  return () => off(evento, fn);
}

export function off(evento, fn) {
  const set = listeners.get(evento);
  if (set) set.delete(fn);
}

export function emit(evento, payload) {
  const set = listeners.get(evento);
  if (!set) return;
  for (const fn of set) {
    fn(payload);
  }
}
