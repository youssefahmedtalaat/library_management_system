/**
 * Short-TTL in-memory cache for public storefront payloads (keyed by language).
 * Invalidated immediately on every admin/catalog/review write operation.
 */

const CACHE_TTL_MS = 30 * 1000; // 30 seconds
const store = new Map();

export function getCachedStorefront(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedStorefront(key, data, ttlMs = CACHE_TTL_MS) {
  store.set(key, {
    data,
    expiresAt: Date.now() + ttlMs
  });
}

export function invalidateStorefrontCache() {
  store.clear();
}
