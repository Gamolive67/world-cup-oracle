/* ============================================================
   useOracle — Oracle prediction lifecycle hook
   - Pre-fetches a prediction whenever currentMatch changes (oracle mode)
   - Tracks loading/error state for OraclePanel
   - Exposes compareUserPick() for the comparison flow:
       called from useChat after the user sends their actual pick
       in oracle mode → records outcome to Layer 3
   ============================================================ */

import { useEffect, useRef, useState, useCallback } from 'react'
import { useChatStore } from '@/stores/chatStore'
import { useUserStore } from '@/stores/userStore'
import { useMemoryStore } from '@/stores/memoryStore'
import { predictUserPrediction, extractUserPick, compareOracleToUser } from '@/lib/oracle/prediction-engine'
import { recordOutcome } from '@/lib/memory/layer3-ledger'
import type { OracleComparison } from '@/types/prediction.types'

export interface UseOracleReturn {
  isPredicting: boolean
  predictionError: string | null
  comparison: OracleComparison | null
  compareUserPick: (userText: string, walletAddress: string) => Promise<void>
  clearComparison: () => void
}

export function useOracle(walletAddress: string): UseOracleReturn {
  const currentMatch = useChatStore((s) => s.currentMatch)
  const currentMode  = useChatStore((s) => s.currentMode)
  const setOraclePrediction = useChatStore((s) => s.setOraclePrediction)
  const oraclePrediction    = useChatStore((s) => s.oraclePrediction)

  const sessionCount   = useUserStore((s) => s.sessionCount)
  const firstSessionAt = useUserStore((s) => s.firstSessionAt)
  const lastSessionAt  = useUserStore((s) => s.lastSessionAt)

  const appendTraitEvent = useMemoryStore((s) => s.appendTraitEvent)

  const [isPredicting, setIsPredicting] = useState(false)
  const [predictionError, setPredictionError] = useState<string | null>(null)
  const [comparison, setComparison] = useState<OracleComparison | null>(null)

  /* Track the match id + sessionCount we last fetched for, to avoid
     duplicate fetches while still allowing ONE retry if the prior
     attempt returned INSUFFICIENT_DATA/CONNECTION_ERROR and sessionCount
     has since changed (e.g. useMemWal hydration completed after the
     initial fetch fired with a stale sessionCount of 0). */
  const lastFetchedMatchId = useRef<string | null>(null)
  const lastFetchedSessionCount = useRef<number>(-1)

  /* ── Pre-fetch on match change (only in oracle mode) ── */
  useEffect(() => {
    if (currentMode !== 'oracle' || !currentMatch) {
      lastFetchedMatchId.current = null
      lastFetchedSessionCount.current = -1
      return
    }

    if (!walletAddress) return

    const sameMatch = lastFetchedMatchId.current === currentMatch.id
    const wasStale =
      oraclePrediction?.predictedOutcome === 'INSUFFICIENT_DATA' ||
      oraclePrediction?.predictedOutcome === 'CONNECTION_ERROR'
    const sessionCountChanged = lastFetchedSessionCount.current !== sessionCount

    /* Skip if same match AND (not stale OR sessionCount hasn't changed since
       the stale result was cached) — bounds retries to one per session-count
       change, preventing infinite loops if Claude keeps returning the same tag. */
    if (sameMatch && !(wasStale && sessionCountChanged)) return

    lastFetchedMatchId.current = currentMatch.id
    lastFetchedSessionCount.current = sessionCount
    setComparison(null)
    setPredictionError(null)
    setIsPredicting(true)

    void predictUserPrediction(
      walletAddress,
      currentMatch,
      sessionCount,
      firstSessionAt,
      lastSessionAt
    )
      .then((prediction) => {
        setOraclePrediction(prediction)
      })
      .catch((err) => {
        console.error('[useOracle] prediction failed', err)
        setPredictionError(err instanceof Error ? err.message : 'Prediction failed')
      })
      .finally(() => {
        setIsPredicting(false)
      })
  }, [currentMode, currentMatch, walletAddress, sessionCount, firstSessionAt, lastSessionAt, oraclePrediction, setOraclePrediction])

  /* ── Comparison flow (spec §4.4, steps 5-9) ── */
  const compareUserPick = useCallback(async (userText: string, wallet: string) => {
    if (!currentMatch || !oraclePrediction) return

    /* 5. Extract user's actual prediction from message */
    const userPick = extractUserPick(userText, currentMatch.homeTeam, currentMatch.awayTeam)

    /* 6. Compare with oracle prediction (fuzzy winner match) */
    const { matched, message } = compareOracleToUser(
      oraclePrediction.predictedOutcome,
      userPick,
      currentMatch.homeTeam,
      currentMatch.awayTeam
    )

    const similarityScore = matched ? 1.0 : userPick ? 0.0 : 0.5

    const result: OracleComparison = {
      oraclePrediction,
      userPrediction: userPick ?? userText.slice(0, 80),
      matched,
      similarityScore,
      message,
    }

    /* 7. Save comparison result to Layer 3 — only if Oracle made a real call */
    const oracleHadData =
      oraclePrediction.predictedOutcome !== 'INSUFFICIENT_DATA' &&
      oraclePrediction.predictedOutcome !== 'CONNECTION_ERROR'

    if (oracleHadData && userPick !== null) {
      // Actual match result is unknown until the fixture is played — the
      // ledger entry for THIS comparison records whether the ORACLE correctly
      // predicted the USER's pick. The user's pick-vs-result outcome stays
      // 'pending' and is resolved later in Phase 7's accuracy sweep.
      void recordOutcome(
        wallet,
        currentMatch.id,
        `User picked: ${userPick}`,
        false,      // userWasCorrect — resolved later when match is played
        matched     // oracleWasRight — did Oracle correctly predict the USER?
      )
    }

    /* 8. Show comparison card */
    setComparison(result)

    /* 9. Update oracle accuracy stat in memoryStore (optimistic) */
    if (oracleHadData && userPick !== null) {
      useMemoryStore.setState((state) => {
        const stats = state.accuracyStats
        const prevTotal   = stats?.oracleTotalPredictions ?? 0
        const prevCorrect = stats?.oracleCorrect ?? 0
        const newTotal   = prevTotal + 1
        const newCorrect = prevCorrect + (matched ? 1 : 0)

        if (!stats) {
          return {
            accuracyStats: {
              walletAddress: wallet,
              totalPredictions: 0,
              correctPredictions: 0,
              upsetsCalled: 0,
              upsetsCorrect: 0,
              favouritePredictions: 0,
              favouritesCorrect: 0,
              oracleTotalPredictions: newTotal,
              oracleCorrect: newCorrect,
              oracleHitRate: newCorrect / newTotal,
              byStage: {
                group:    { total: 0, correct: 0 },
                knockout: { total: 0, correct: 0 },
              },
            },
          }
        }

        return {
          accuracyStats: {
            ...stats,
            oracleTotalPredictions: newTotal,
            oracleCorrect: newCorrect,
            oracleHitRate: newTotal > 0 ? newCorrect / newTotal : 0,
          },
        }
      })
    }

    /* Timeline event */
    appendTraitEvent({
      id: crypto.randomUUID(),
      type: matched ? 'oracle_correct' : 'oracle_wrong',
      timestamp: Date.now(),
      mode: 'oracle',
      matchContext: {
        matchId: currentMatch.id,
        homeTeam: currentMatch.homeTeam,
        awayTeam: currentMatch.awayTeam,
        stage: currentMatch.stage,
        kickoffUTC: currentMatch.kickoffUTC,
      },
    })
  }, [currentMatch, oraclePrediction, appendTraitEvent])

  const clearComparison = useCallback(() => setComparison(null), [])

  return {
    isPredicting,
    predictionError,
    comparison,
    compareUserPick,
    clearComparison,
  }
}
