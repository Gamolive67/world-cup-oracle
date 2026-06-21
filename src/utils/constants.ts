/* ============================================================
   CONSTANTS — app-wide, never hardcoded elsewhere
   ============================================================ */

/* ── Session/memory ── */
export const MAX_SESSIONS_FOR_FULL_DEPTH = 20
export const MIN_SESSIONS_FOR_ROAST      = 2
export const MIN_SESSIONS_FOR_ORACLE     = 5
export const TRAIT_CONFIDENCE_THRESHOLD  = 0.4   // below this we don't display traits

/* ── MemWal ── */
export const MEMWAL_NAMESPACE     = 'world-cup-oracle'
export const MEMWAL_RECALL_LIMIT  = 10
export const MEMWAL_BULK_MAX      = 20

/* ── Claude API ── */
export const CLAUDE_MODEL              = 'claude-sonnet-4-6'
export const CLAUDE_MAX_TOKENS         = 1000
export const CLAUDE_RATE_LIMIT_HOURLY  = 20       // requests per session per hour
export const CLAUDE_RETRY_ATTEMPTS     = 3
export const CLAUDE_RETRY_DELAYS_MS    = [1000, 2000, 4000]

/* ── Walrus ── */
export const WALRUS_EPOCHS = 50    // storage duration for Fan Twin blobs

/* ── Fan Twin ── */
export const TWIN_MIN_SESSIONS          = 3     // sessions before Twin card unlocks
export const TWIN_MAX_RECENT_PREDICTIONS = 5

/* ── Rate limiter storage key ── */
export const RATE_LIMIT_KEY = 'wco:rate_limit'

/* ── LocalStorage keys ── */
export const LS_SESSION_PREFIX    = 'wco:session:'
export const LS_MEMWAL_AVAILABLE  = 'wco:memwal_available'
export const LS_SYNC_QUEUE        = 'wco:sync_queue'

/* ── Oracle confidence thresholds ── */
export const CONFIDENCE_LOW  = 0.4
export const CONFIDENCE_HIGH = 0.7

/* ── Demo flags ── */
export const IS_DEV = import.meta.env.DEV
