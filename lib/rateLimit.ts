interface RateEntry {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const store = new Map<string, RateEntry>();

/**
 * Lightweight in-memory sliding-window rate limiter to protect server AI endpoints.
 * Keeps map bounded by pruning expired keys when store grows.
 */
export function checkRateLimit(key: string, now = Date.now()): boolean {
  if (store.size > 500) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.length === 0 || now - v.timestamps[v.timestamps.length - 1] > WINDOW_MS) {
        store.delete(k);
      }
    }
  }

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);

  if (entry.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    store.set(key, entry);
    return false;
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return true;
}
