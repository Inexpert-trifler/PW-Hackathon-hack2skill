interface RateEntry {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
export const MAX_REQUESTS_PER_WINDOW = 200;
const MAX_TRACKED_KEYS = 500;
const store = new Map<string, RateEntry>();

/**
 * Lightweight in-memory sliding-window rate limiter to protect server AI endpoints.
 * Prunes expired timestamps from the front in monotonic order and bounds map size.
 */
export function checkRateLimit(key: string, now = Date.now()): boolean {
  if (store.size >= MAX_TRACKED_KEYS) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.length === 0 || now - v.timestamps[v.timestamps.length - 1] >= WINDOW_MS) {
        store.delete(k);
      }
    }
  }

  let entry = store.get(key);
  if (!entry) {
    entry = { timestamps: [now] };
    store.set(key, entry);
    return true;
  }

  // Timestamps are appended in non-decreasing order; shift expired entries from the head.
  let validStart = 0;
  while (validStart < entry.timestamps.length && now - entry.timestamps[validStart] >= WINDOW_MS) {
    validStart++;
  }
  if (validStart > 0) {
    entry.timestamps.splice(0, validStart);
  }

  if (entry.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  entry.timestamps.push(now);
  return true;
}
