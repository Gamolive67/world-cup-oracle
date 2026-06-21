/* ============================================================
   OUTCOME UPDATER
   Spec 7.2: called manually (admin mode) when a match result
   is known. Updates every prediction for this match in Layer 3,
   recalculates AccuracyStats, and triggers the Twin pipeline.
   ============================================================ */

import { getPredictionsForMatch, recordOutcome, getUserAccuracy } from './layer3-ledger'
import { useMemoryStore } from '@/stores/memoryStore'
import { getFixtureById } from '@/lib/fixtures/worldcup2026'

/** winner-to-team mapper from a MatchFixture result */
function winnerTeam(matchId: string, winner: 'home' | 'away' | 'draw'): string | null {
  const fixture = getFixtureById(matchId)
  if (!fixture) return null
  if (winner === 'draw') return 'draw'
  return winner === 'home' ? fixture.homeTeam : fixture.awayTeam
}

/**
 * Check whether the user's stated pick (from PredictionEntry.userPick)
 * matches the actual winner. Fuzzy substring match.
 */
function pickMatchesResult(userPick: string, winnerStr: string | null): boolean {
  if (!winnerStr) return false
  const pick = userPick.toLowerCase()
  const win  = winnerStr.toLowerCase()
  if (win === 'draw') return pick.includes('draw') || pick.includes('tie')
  return pick.includes(win)
}

/**
 * updateMatchOutcome(matchId, result, winner)
 * 1. Recalls all predictions for this match from Layer 3
 * 2. Determines correct/wrong for each user pick
 * 3. Calls recordOutcome() for each
 * 4. Recalculates AccuracyStats for the wallet
 * 5. Updates memoryStore
 * 6. Triggers Twin pipeline in background
 *
 * walletAddress is required so we can both query predictions and
 * trigger the Twin pipeline for the right user.
 */
export async function updateMatchOutcome(
  walletAddress: string,
  matchId: string,
  result: string,          // e.g. "2-1"
  winner: 'home' | 'away' | 'draw'
): Promise<{ updated: number; correct: number }> {
  /* 1. Get all predictions for this match */
  const predictions = await getPredictionsForMatch(walletAddress, matchId)
  if (predictions.length === 0) {
    console.log(`[OutcomeUpdater] no predictions found for match ${matchId}`)
    return { updated: 0, correct: 0 }
  }

  const actualWinner = winnerTeam(matchId, winner)
  const actualResult = actualWinner === 'draw'
    ? `Draw ${result}`
    : `${actualWinner} won ${result}`

  /* 2-3. Determine correctness and record for each */
  let correctCount = 0
  for (const pred of predictions) {
    const userWasCorrect = pickMatchesResult(pred.userPick, actualWinner)
    if (userWasCorrect) correctCount++

    await recordOutcome(
      walletAddress,
      matchId,
      actualResult,
      userWasCorrect,
      /* oracleWasRight already set during compareUserPick — preserve it */
      pred.oracleWasRight
    )

    /* Update memoryStore immediately for each resolved prediction */
    useMemoryStore.getState().updatePredictionOutcome(
      pred.id,
      userWasCorrect,
      actualResult
    )
  }

  /* 4-5. Recalculate full AccuracyStats and push to store */
  try {
    const stats = await getUserAccuracy(walletAddress)
    useMemoryStore.getState().setAccuracyStats(stats)
  } catch (err) {
    console.warn('[OutcomeUpdater] accuracy recalc failed', err)
  }

  /* 6. Trigger Twin pipeline in background (non-blocking) */
  void import('@/hooks/useTwinPipeline').then(({ refreshTwinNow }) => {
    void refreshTwinNow(walletAddress)
  })

  console.log(`[OutcomeUpdater] match ${matchId}: ${predictions.length} updated, ${correctCount} correct`)
  return { updated: predictions.length, correct: correctCount }
}

/**
 * Admin helper: bulk-update all played matches whose result is now known.
 * Used by a dev tool page (not exposed in the main UI — hackathon admin-only).
 * Iterates ALL_FIXTURES, processes any with a real result field.
 */
export async function syncAllKnownResults(walletAddress: string): Promise<void> {
  const { ALL_FIXTURES } = await import('@/lib/fixtures/worldcup2026')
  const played = ALL_FIXTURES.filter(
    (f) => f.result && f.winner && f.homeTeam !== 'TBD'
  )

  for (const fixture of played) {
    if (!fixture.winner) continue
    try {
      await updateMatchOutcome(walletAddress, fixture.id, fixture.result!, fixture.winner)
    } catch (err) {
      console.warn(`[OutcomeUpdater] failed for ${fixture.id}`, err)
    }
  }
}
