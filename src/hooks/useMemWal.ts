/* ============================================================
   useMemWal — Memory lifecycle hook
   Orchestrates: init → hydrate userStore → load personality →
                 load predictions → increment session → sync queue.

   Called once per wallet connection from the ChatPage or AppShell.
   ============================================================ */

import { useEffect, useCallback, useRef } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { useUserStore } from '@/stores/userStore'
import { useMemoryStore } from '@/stores/memoryStore'
import {
  initializeMemWal,
  isReady,
  healthCheck,
} from '@/lib/memory/memwal-client'
import { getTraits, buildEmptyPersonality } from '@/lib/memory/layer2-traits'
import { getUserAccuracy } from '@/lib/memory/layer3-ledger'
import type { UserSession } from '@/types/user.types'

const SESSION_KEY_PREFIX = 'wco:session:'

/* ── localStorage session persistence ── */

function loadLocalSession(walletAddress: string): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY_PREFIX + walletAddress)
    if (!raw) return null
    return JSON.parse(raw) as UserSession
  } catch {
    return null
  }
}

function saveLocalSession(session: UserSession): void {
  try {
    localStorage.setItem(
      SESSION_KEY_PREFIX + session.walletAddress,
      JSON.stringify(session)
    )
  } catch { /* ignore */ }
}

/* ── Hook ── */

export interface UseMemWalReturn {
  isMemWalReady: boolean
  isHydrating: boolean
  error: string | null
  retryInit: () => Promise<void>
}

export function useMemWal(): UseMemWalReturn {
  const account = useCurrentAccount()
  const walletAddress = account?.address ?? null

  /* Store selectors */
  const hydrateFromMemWal  = useUserStore((s) => s.hydrateFromMemWal)
  const incrementSession   = useUserStore((s) => s.incrementSession)
  const setTraitSignalCount = useUserStore((s) => s.setTraitSignalCount)

  const setPersonality        = useMemoryStore((s) => s.setPersonality)
  const setPersonalityLoading = useMemoryStore((s) => s.setPersonalityLoading)
  const setAccuracyStats      = useMemoryStore((s) => s.setAccuracyStats)
  const setMemWalHealth       = useMemoryStore((s) => s.setMemWalHealth)
  const memWalHealth          = useMemoryStore((s) => s.memWalHealth)

  /* Local state via refs (avoids re-render loops) */
  const hasHydrated  = useRef(false)
  const isHydrating  = useRef(false)
  const errorRef     = useRef<string | null>(null)

  /* ── Main hydration function ── */
  const hydrate = useCallback(async (address: string) => {
    if (isHydrating.current) return
    isHydrating.current = true
    errorRef.current = null

    try {
      /* 1. Ensure MemWal is initialized */
      const ready = await initializeMemWal()
      setMemWalHealth({
        isReady: ready,
        checkedAt: Date.now(),
        ...(ready ? {} : { error: 'MemWal unavailable — using local fallback' }),
      })

      /* 2. Load or build local session (localStorage) */
      let session = loadLocalSession(address)
      if (!session) {
        session = {
          walletAddress: address,
          sessionId: crypto.randomUUID(),
          sessionCount: 0,
          firstSessionAt: Date.now(),
          lastSessionAt: Date.now(),
          memoryDepth: 0,
          traitSignalCount: 0,
          publicTwinBlobId: null,
        }
      }

      /* 3. Increment session count */
      session = {
        ...session,
        sessionCount: session.sessionCount + 1,
        lastSessionAt: Date.now(),
        sessionId: crypto.randomUUID(),
      }
      saveLocalSession(session)

      /* 4. Hydrate userStore with session data */
      hydrateFromMemWal(session)
      incrementSession()

      /* 5. Load personality from MemWal (or fallback) */
      setPersonalityLoading(true)
      try {
        let personality = ready ? await getTraits(address) : null

        if (!personality) {
          /* Try to restore from localStorage fallback */
          personality = buildEmptyPersonality(address)
          personality.sessionCount = session.sessionCount
        }

        setPersonality(personality)
        setTraitSignalCount(personality.traits.length)

        /* Update session with latest trait count */
        const updatedSession = {
          ...session,
          traitSignalCount: personality.traits.length,
          memoryDepth: Math.min(Math.round((session.sessionCount / 20) * 100), 100),
        }
        saveLocalSession(updatedSession)
        hydrateFromMemWal(updatedSession)
      } finally {
        setPersonalityLoading(false)
      }

      /* 6. Load accuracy stats (non-blocking, best-effort) */
      if (ready) {
        getUserAccuracy(address)
          .then((stats) => setAccuracyStats(stats))
          .catch((err) => console.warn('[useMemWal] accuracy stats failed', err))
      }

      hasHydrated.current = true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      errorRef.current = msg
      console.error('[useMemWal] hydration error', err)

      /* Still run a health check to update UI */
      const health = await healthCheck()
      setMemWalHealth({
        isReady: health !== null,
        checkedAt: Date.now(),
        ...(health === null ? { error: msg } : {}),
      })
    } finally {
      isHydrating.current = false
    }
  }, [
    hydrateFromMemWal,
    incrementSession,
    setTraitSignalCount,
    setPersonality,
    setPersonalityLoading,
    setAccuracyStats,
    setMemWalHealth,
  ])

  /* ── Trigger hydration on wallet connect ── */
  useEffect(() => {
    if (!walletAddress) {
      hasHydrated.current = false
      return
    }
    if (hasHydrated.current) return

    void hydrate(walletAddress)
  }, [walletAddress, hydrate])

  /* ── Periodic health ping (every 5 minutes) ── */
  useEffect(() => {
    if (!walletAddress) return

    const interval = setInterval(async () => {
      if (!isReady()) return
      const health = await healthCheck()
      setMemWalHealth({
        isReady: health !== null,
        checkedAt: Date.now(),
        ...(health === null ? { error: 'Health check failed' } : {}),
      })
    }, 5 * 60 * 1000)

    return () => clearInterval(interval)
  }, [walletAddress, setMemWalHealth])

  /* ── Retry helper ── */
  const retryInit = useCallback(async () => {
    if (!walletAddress) return
    hasHydrated.current = false
    await hydrate(walletAddress)
  }, [walletAddress, hydrate])

  return {
    isMemWalReady: memWalHealth.isReady,
    isHydrating: isHydrating.current,
    error: errorRef.current,
    retryInit,
  }
}
