/* ============================================================
   FALLBACK STORAGE
   localStorage mirror used when MemWal is unavailable.
   - TTL: 7 days per entry
   - Sync queue: items written here are re-submitted to MemWal
     when it becomes available (call drainSyncQueue())
   - Flag: MEMWAL_AVAILABLE_KEY persisted in localStorage
   - Callers never see a different API surface.
   ============================================================ */

const MEMWAL_AVAILABLE_KEY = 'wco:memwal_available'
const QUEUE_KEY            = 'wco:sync_queue'
const ENTRIES_PREFIX       = 'wco:entry:'
const TTL_MS               = 7 * 24 * 60 * 60 * 1000  // 7 days

/* ── Internal entry shape ── */
interface StorageEntry {
  text: string
  namespace: string
  storedAt: number   // Unix ms
}

interface SyncQueueItem {
  text: string
  namespace: string
  queuedAt: number
}

/* ── TTL helpers ── */

function storeEntry(key: string, entry: StorageEntry): void {
  try {
    localStorage.setItem(ENTRIES_PREFIX + key, JSON.stringify(entry))
  } catch {
    // localStorage full — evict oldest entries
    evictOldest(5)
    try { localStorage.setItem(ENTRIES_PREFIX + key, JSON.stringify(entry)) } catch { /* ignore */ }
  }
}

function evictOldest(count: number): void {
  const keys: Array<{ key: string; storedAt: number }> = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k?.startsWith(ENTRIES_PREFIX)) {
      try {
        const raw = localStorage.getItem(k)
        if (raw) {
          const e = JSON.parse(raw) as StorageEntry
          keys.push({ key: k, storedAt: e.storedAt })
        }
      } catch { /* skip */ }
    }
  }
  keys.sort((a, b) => a.storedAt - b.storedAt)
  keys.slice(0, count).forEach(({ key }) => localStorage.removeItem(key))
}

function getAllByNamespace(namespace: string): StorageEntry[] {
  const results: StorageEntry[] = []
  const now = Date.now()
  const toRemove: string[] = []

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (!k?.startsWith(ENTRIES_PREFIX)) continue
    try {
      const raw = localStorage.getItem(k)
      if (!raw) continue
      const entry = JSON.parse(raw) as StorageEntry
      if (now - entry.storedAt > TTL_MS) {
        toRemove.push(k)
        continue
      }
      if (entry.namespace === namespace) {
        results.push(entry)
      }
    } catch { /* skip */ }
  }
  toRemove.forEach((k) => localStorage.removeItem(k))
  return results
}

/* ── Sync queue ── */

function readQueue(): SyncQueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? (JSON.parse(raw) as SyncQueueItem[]) : []
  } catch {
    return []
  }
}

function writeQueue(items: SyncQueueItem[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items))
  } catch { /* ignore */ }
}

function enqueue(text: string, namespace: string): void {
  const queue = readQueue()
  queue.push({ text, namespace, queuedAt: Date.now() })
  // Cap queue at 200 items
  writeQueue(queue.slice(-200))
}

/* ── Public API ── */

export function fallbackSetAvailable(available: boolean): void {
  try {
    localStorage.setItem(MEMWAL_AVAILABLE_KEY, available ? '1' : '0')
  } catch { /* ignore */ }
}

export function fallbackIsAvailable(): boolean {
  try {
    return localStorage.getItem(MEMWAL_AVAILABLE_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Store a text memory in localStorage.
 * Also enqueues for MemWal sync when connectivity is restored.
 */
export function fallbackRemember(text: string, namespace: string): void {
  const key = `${namespace}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`
  storeEntry(key, { text, namespace, storedAt: Date.now() })
  enqueue(text, namespace)
}

/**
 * Semantic recall from localStorage.
 * Since we have no vector search, we do keyword matching as a best-effort substitute.
 * Returns entries whose text contains any word from the query (case-insensitive).
 */
export function fallbackRecall(
  query: string,
  namespace: string,
  limit = 10
): Array<{ text: string; distance: number }> {
  const entries = getAllByNamespace(namespace)
  const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3)

  const scored = entries.map((entry) => {
    const lower = entry.text.toLowerCase()
    const matchCount = queryWords.filter((w) => lower.includes(w)).length
    const score = matchCount / Math.max(queryWords.length, 1)
    return { text: entry.text, distance: 1 - score }
  })

  return scored
    .filter((e) => e.distance < 1)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
}

/**
 * Returns all queued items that need to be synced to MemWal.
 * Caller is responsible for calling clearSyncQueue() after successful drain.
 */
export function getSyncQueue(): SyncQueueItem[] {
  return readQueue()
}

/**
 * Remove successfully synced items from the queue.
 * Pass the items that were successfully uploaded.
 */
export function clearSyncQueue(syncedItems: SyncQueueItem[]): void {
  const remaining = readQueue().filter(
    (q) => !syncedItems.some((s) => s.text === q.text && s.queuedAt === q.queuedAt)
  )
  writeQueue(remaining)
}

/**
 * Drain the sync queue into MemWal.
 * Call this after MemWal becomes available.
 * Returns count of successfully synced items.
 */
export async function drainSyncQueue(
  memWalRemember: (text: string, namespace: string) => Promise<unknown>
): Promise<number> {
  const queue = getSyncQueue()
  if (queue.length === 0) return 0

  const synced: SyncQueueItem[] = []
  for (const item of queue) {
    try {
      await memWalRemember(item.text, item.namespace)
      synced.push(item)
    } catch {
      // Stop on first failure — will retry next time
      break
    }
  }

  if (synced.length > 0) {
    clearSyncQueue(synced)
  }

  return synced.length
}

/**
 * Clear all fallback storage for a wallet (on disconnect or explicit reset).
 */
export function clearFallbackForNamespace(namespace: string): void {
  const toRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k?.startsWith(ENTRIES_PREFIX)) {
      try {
        const raw = localStorage.getItem(k)
        if (raw) {
          const e = JSON.parse(raw) as StorageEntry
          if (e.namespace === namespace) toRemove.push(k)
        }
      } catch { /* skip */ }
    }
  }
  toRemove.forEach((k) => localStorage.removeItem(k))
}
