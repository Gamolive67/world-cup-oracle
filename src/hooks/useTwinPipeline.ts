/* ============================================================
   useTwinPipeline — Twin generation background pipeline
   Spec 5.4 steps 1-8, fired on:
     (1) visibilitychange → 'hidden' (tab switch/close/minimize)
     (2) route change away from /chat (React Router location change)

   Promise.allSettled — never blocks UI, never throws to caller.
   Mount this hook once, inside ChatContainer (only active when
   a wallet is connected and the user has enough sessions).
   ============================================================ */

import { useEffect, useRef, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { useMemoryStore } from '@/stores/memoryStore'
import { useUserStore } from '@/stores/userStore'
import { getTraits } from '@/lib/memory/layer2-traits'
import { getUserAccuracy } from '@/lib/memory/layer3-ledger'
import { generatePublicTwin, savePublicTwin } from '@/lib/memory/layer4-public'
import { TWIN_MIN_SESSIONS } from '@/utils/constants'
import type { AccuracyStats } from '@/types/memory.types'

const IS_DEV = import.meta.env.DEV

function log(msg: string, data?: unknown): void {
  if (!IS_DEV) return
  data !== undefined ? console.log(`[TwinPipeline] ${msg}`, data) : console.log(`[TwinPipeline] ${msg}`)
}

const EMPTY_ACCURACY = (walletAddress: string): AccuracyStats => ({
  walletAddress,
  totalPredictions: 0,
  correctPredictions: 0,
  upsetsCalled: 0,
  upsetsCorrect: 0,
  favouritePredictions: 0,
  favouritesCorrect: 0,
  oracleTotalPredictions: 0,
  oracleCorrect: 0,
  oracleHitRate: 0,
  byStage: { group: { total: 0, correct: 0 }, knockout: { total: 0, correct: 0 } },
})

/**
 * Run the full Twin generation pipeline (spec 5.4, steps 1-8).
 * Safe to call multiple times — internally guards against overlap via caller's ref.
 */
async function runTwinPipeline(walletAddress: string): Promise<void> {
  log('pipeline started', { walletAddress })

  const results = await Promise.allSettled([
    /* 1. Load current personality from Layer 2 */
    getTraits(walletAddress),
    /* 2. Load recent predictions/accuracy from Layer 3 */
    getUserAccuracy(walletAddress),
  ])

  const personalityResult = results[0]
  const accuracyResult    = results[1]

  if (personalityResult.status !== 'fulfilled' || !personalityResult.value) {
    log('no personality yet — skipping (nothing to publish)')
    return
  }

  const personality = personalityResult.value
  const accuracyStats = accuracyResult.status === 'fulfilled'
    ? accuracyResult.value
    : EMPTY_ACCURACY(walletAddress)

  /* Recent predictions for the card — pull from memoryStore (already hydrated) */
  const predictions = useMemoryStore.getState().predictions

  /* 3. Build the card (pure function) */
  const existingBlobId = useUserStore.getState().publicTwinBlobId
  const card = generatePublicTwin(
    personality,
    predictions,
    accuracyStats,
    existingBlobId ?? undefined
  )

  try {
    /* 4. Upload to Walrus → 5. blobId mapping saved internally via remember() */
    const blobId = await savePublicTwin({ ...card, blobId: '' })

    /* 6. Update userStore with new blobId */
    useUserStore.getState().setPublicTwinBlobId(blobId)

    /* 7. "Last updated" — personality.updatedAt already reflects the latest trait
          merge timestamp; TwinCard reads updatedAt directly, no extra write needed. */

    log('pipeline complete', { blobId })
  } catch (err) {
    /* 8. Not blocking — log and move on */
    log('pipeline upload failed (non-fatal)', err)
  }
}

/* ── Hook ── */

export function useTwinPipeline(walletAddress: string): void {
  const location = useLocation()
  const sessionCount = useUserStore((s) => s.sessionCount)

  /* Guard against overlapping runs */
  const runningRef = useRef(false)
  const prevPathRef = useRef(location.pathname)

  const maybeRun = useCallback(() => {
    if (runningRef.current) return
    if (!walletAddress) return
    if (sessionCount < TWIN_MIN_SESSIONS) return

    runningRef.current = true
    void runTwinPipeline(walletAddress).finally(() => {
      runningRef.current = false
    })
  }, [walletAddress, sessionCount])

  /* (1) Tab hidden / closed */
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        maybeRun()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [maybeRun])

  /* (2) Route change away from /chat */
  useEffect(() => {
    const wasOnChat = prevPathRef.current === '/chat'
    const leavingChat = wasOnChat && location.pathname !== '/chat'

    if (leavingChat) {
      maybeRun()
    }

    prevPathRef.current = location.pathname
  }, [location.pathname, maybeRun])
}

/**
 * Manual trigger — used by "Refresh Twin" button in FanTwinPanel.
 * Bypasses the session-count gate (user explicitly requested it) but
 * still respects the overlap guard via a module-level flag.
 */
let manualRunInProgress = false

export async function refreshTwinNow(walletAddress: string): Promise<string | null> {
  if (manualRunInProgress) return null
  manualRunInProgress = true
  try {
    await runTwinPipeline(walletAddress)
    return useUserStore.getState().publicTwinBlobId
  } finally {
    manualRunInProgress = false
  }
}
