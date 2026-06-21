/* ============================================================
   MEMWAL CLIENT — SINGLETON
   Wraps MemWal.create() once per app lifetime.
   All four memory layers import from here.

   Initialization flow:
   1. App loads → client is null (not ready)
   2. User connects wallet → initializeMemWal() called
   3. Client created, health checked, availability flag set
   4. drainSyncQueue() runs if fallback had queued items
   5. All subsequent calls go through getClient() guard
   ============================================================ */

import { MemWal } from '@mysten-incubation/memwal'
import type { MemWalConfig } from '@mysten-incubation/memwal'
import {
  fallbackSetAvailable,
  fallbackIsAvailable,
  drainSyncQueue,
} from './fallback-storage'

const IS_DEV = import.meta.env.DEV

/* ── Module-level singleton ── */
let _client: MemWal | null = null
let _ready = false
let _initPromise: Promise<void> | null = null

/* ── Logging (dev only) ── */
function log(msg: string, data?: unknown): void {
  if (!IS_DEV) return
  if (data !== undefined) {
    console.log(`[MemWal] ${msg}`, data)
  } else {
    console.log(`[MemWal] ${msg}`)
  }
}

function logError(msg: string, err?: unknown): void {
  console.error(`[MemWal] ${msg}`, err ?? '')
}

/* ── Config from env ── */
function buildConfig(): MemWalConfig {
  const key       = import.meta.env.VITE_MEMWAL_DELEGATE_KEY as string | undefined
  const accountId = import.meta.env.VITE_MEMWAL_ACCOUNT_ID   as string | undefined
  const serverUrl = import.meta.env.VITE_MEMWAL_RELAYER_URL   as string | undefined
  const namespace = import.meta.env.VITE_MEMWAL_NAMESPACE     as string | undefined

  if (!key || key === 'your-ed25519-delegate-key-hex') {
    throw new Error('VITE_MEMWAL_DELEGATE_KEY is not set in .env')
  }
  if (!accountId || accountId === 'your-memwal-account-id') {
    throw new Error('VITE_MEMWAL_ACCOUNT_ID is not set in .env')
  }

  return {
    key,
    accountId,
    serverUrl: serverUrl ?? 'https://relayer.memwal.ai',
    namespace: namespace ?? 'world-cup-oracle',
  }
}

/**
 * Initialize the MemWal singleton.
 * Safe to call multiple times — idempotent after first success.
 * Returns true if initialization succeeded (or was already done).
 */
export async function initializeMemWal(): Promise<boolean> {
  // Already ready
  if (_ready && _client !== null) {
    log('already initialized')
    return true
  }

  // De-duplicate concurrent init calls
  if (_initPromise !== null) {
    await _initPromise
    return _ready
  }

  _initPromise = (async () => {
    try {
      const config = buildConfig()
      log('initializing with config', {
        serverUrl: config.serverUrl,
        namespace: config.namespace,
        accountId: config.accountId?.slice(0, 8) + '...',
      })

      _client = MemWal.create(config)

      // Health check to confirm connectivity
      const health = await _client.health()
      log('health OK', { status: health.status, version: health.version })

      _ready = true
      fallbackSetAvailable(true)

      // Drain any items queued in fallback storage while offline
      const drained = await drainSyncQueue((text, ns) =>
        _client!.remember(text, ns).then(() => undefined)
      )
      if (drained > 0) {
        log(`drained ${drained} items from fallback sync queue`)
      }
    } catch (err) {
      logError('initialization failed — falling back to localStorage', err)
      _ready = false
      _client = null
      fallbackSetAvailable(false)
    }
  })()

  await _initPromise
  _initPromise = null
  return _ready
}

/**
 * Get the initialized MemWal client.
 * Returns null if not initialized or unavailable — callers must handle this.
 */
export function getClient(): MemWal | null {
  return _ready ? _client : null
}

/**
 * Whether MemWal is initialized and healthy.
 */
export function isReady(): boolean {
  return _ready && _client !== null
}

/**
 * Whether MemWal was available at last check (from localStorage flag).
 * Useful for showing UI state before async init completes.
 */
export function wasAvailablePreviously(): boolean {
  return fallbackIsAvailable()
}

/**
 * Run a health check and update ready state.
 * Returns the health result or null on failure.
 */
export async function healthCheck(): Promise<{ status: string; version: string } | null> {
  if (!_client) return null
  try {
    const result = await _client.health()
    log('health check', result)
    return { status: result.status, version: result.version }
  } catch (err) {
    logError('health check failed', err)
    _ready = false
    fallbackSetAvailable(false)
    return null
  }
}

/**
 * Tear down the client (on wallet disconnect).
 * Does NOT wipe localStorage fallback — only clears the in-memory singleton.
 */
export function destroyClient(): void {
  if (_client) {
    try { _client.destroy() } catch { /* ignore */ }
    _client = null
  }
  _ready = false
  _initPromise = null
  log('client destroyed')
}

/**
 * App-level MemWal namespace.
 * Per-user isolation: callers suffix their wallet address.
 */
export function appNamespace(walletAddress?: string): string {
  const base = import.meta.env.VITE_MEMWAL_NAMESPACE as string ?? 'world-cup-oracle'
  if (!walletAddress) return base
  // Use first 8 chars of wallet address as per-user namespace suffix
  const suffix = walletAddress.replace('0x', '').slice(0, 8)
  return `${base}:${suffix}`
}
