/* ============================================================
   LAYER 3 — PREDICTION LEDGER
   Stores structured prediction entries and outcome resolution.
   Also aggregates accuracy stats for the memory injection format.
   ============================================================ */

import { getClient, appNamespace, isReady } from './memwal-client'
import { fallbackRemember, fallbackRecall } from './fallback-storage'
import type { PredictionEntry } from '@/types/memory.types'
import type { AccuracyStats } from '@/types/memory.types'

/* ── Namespace ── */
function ns(walletAddress: string): string {
  return appNamespace(walletAddress)
}

/* ── Serialization ── */

const PREDICTION_PREFIX = 'PREDICTION_ENTRY:'

function serializePrediction(entry: PredictionEntry): string {
  // Human-readable format so recall() queries work naturally
  const lines = [
    `${PREDICTION_PREFIX}${JSON.stringify(entry)}`,
    `--- SEARCHABLE ---`,
    `Match: ${entry.matchLabel}`,
    `User predicted: ${entry.userPick}`,
    entry.oraclePick ? `Oracle predicted: ${entry.oraclePick}` : '',
    entry.actualResult ? `Actual result: ${entry.actualResult}` : '',
    entry.outcome !== 'pending' ? `Outcome: ${entry.outcome}` : 'Outcome: pending',
    entry.reasoning ? `Reasoning: ${entry.reasoning}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  return lines
}

function deserializePrediction(text: string): PredictionEntry | null {
  try {
    // Find the JSON blob after the prefix
    const jsonStart = text.indexOf(PREDICTION_PREFIX)
    if (jsonStart === -1) return null
    const jsonLine = text
      .slice(jsonStart + PREDICTION_PREFIX.length)
      .split('\n')[0]
      ?.trim()
    if (!jsonLine) return null
    const parsed = JSON.parse(jsonLine) as unknown
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'id' in parsed &&
      'matchLabel' in parsed &&
      'userPick' in parsed
    ) {
      return parsed as PredictionEntry
    }
    return null
  } catch {
    return null
  }
}

/* ── Public API ── */

/**
 * Save a new prediction entry.
 * Fire-and-forget — outcome will be updated later via recordOutcome().
 */
export async function savePrediction(
  walletAddress: string,
  entry: PredictionEntry
): Promise<void> {
  const text = serializePrediction(entry)
  const namespace = ns(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      void client.remember(text, namespace)
      return
    } catch (err) {
      console.warn('[Layer3] savePrediction failed, falling back', err)
    }
  }

  fallbackRemember(text, namespace)
}

/**
 * Record the actual result of a match and update the prediction entry.
 * Saves the updated entry as a NEW memory (old one stays for history).
 */
export async function recordOutcome(
  walletAddress: string,
  matchId: string,
  actualResult: string,
  userWasCorrect: boolean,
  oracleWasRight?: boolean
): Promise<void> {
  const namespace = ns(walletAddress)

  // First recall the original prediction
  const existing = await getPredictionsForMatch(walletAddress, matchId)
  if (existing.length === 0) {
    console.warn('[Layer3] recordOutcome — no prediction found for match', matchId)
    return
  }

  const original = existing[0]!
  const updated: PredictionEntry = {
    ...original,
    actualResult,
    correct: userWasCorrect,
    outcome: userWasCorrect ? 'correct' : 'wrong',
    resolvedAt: Date.now(),
    ...(oracleWasRight !== undefined ? { oracleWasRight } : {}),
  }

  const text = serializePrediction(updated)

  if (isReady()) {
    const client = getClient()!
    try {
      await client.rememberAndWait(text, namespace)
      return
    } catch (err) {
      console.warn('[Layer3] recordOutcome rememberAndWait failed', err)
    }
  }

  fallbackRemember(text, namespace)
}

/**
 * Recall predictions for a specific match.
 */
export async function getPredictionsForMatch(
  walletAddress: string,
  matchId: string,
  limit = 5
): Promise<PredictionEntry[]> {
  const namespace = ns(walletAddress)
  const query = `prediction matchId ${matchId}`

  return recallPredictions(walletAddress, query, namespace, limit)
}

/**
 * Recall predictions involving a specific team.
 */
export async function getPredictionsForTeam(
  walletAddress: string,
  team: string,
  limit = 10
): Promise<PredictionEntry[]> {
  const namespace = ns(walletAddress)
  const query = `predictions involving ${team} match result`

  return recallPredictions(walletAddress, query, namespace, limit)
}

/**
 * Recall predictions where outcome === 'wrong'.
 * Used by receipt-engine.ts (Phase 6) to identify which matches have a
 * Layer-3-confirmed wrong outcome — the verbatim QUOTE for the receipt
 * still comes from Layer 1 (this only supplies the "confirmed wrong"
 * signal + matchLabel for cross-referencing real fixture results).
 */
export async function getWrongPredictions(walletAddress: string, limit = 10): Promise<PredictionEntry[]> {
  const namespace = ns(walletAddress)
  const query = 'wrong incorrect prediction outcome result mistake'
  const predictions = await recallPredictions(walletAddress, query, namespace, limit * 2)
  return predictions.filter((p) => p.outcome === 'wrong').slice(0, limit)
}

/**
 * Recall all resolved predictions to compute accuracy stats.
 */
export async function getUserAccuracy(walletAddress: string): Promise<AccuracyStats> {
  const namespace = ns(walletAddress)
  const query = 'prediction outcomes correct wrong accuracy result'

  const predictions = await recallPredictions(walletAddress, query, namespace, 50)

  const resolved = predictions.filter((p) => p.outcome !== 'pending')
  const correct = resolved.filter((p) => p.outcome === 'correct')
  const upsets = resolved.filter((p) => p.matchLabel?.toLowerCase().includes('upset') || false)
  const upsetsCorrect = upsets.filter((p) => p.outcome === 'correct')

  const oraclePredictions = resolved.filter((p) => p.oraclePick !== undefined)
  const oracleCorrect = oraclePredictions.filter((p) => p.oracleWasRight === true)

  const groupPredictions = resolved.filter((p) =>
    p.matchLabel?.toLowerCase().includes('group')
  )
  const knockoutPredictions = resolved.filter(
    (p) => !p.matchLabel?.toLowerCase().includes('group')
  )

  return {
    walletAddress,
    totalPredictions: resolved.length,
    correctPredictions: correct.length,
    upsetsCalled: upsets.length,
    upsetsCorrect: upsetsCorrect.length,
    favouritePredictions: 0,   // Phase 7 — derived from personality biases
    favouritesCorrect: 0,
    oracleTotalPredictions: oraclePredictions.length,
    oracleCorrect: oracleCorrect.length,
    oracleHitRate:
      oraclePredictions.length > 0
        ? oracleCorrect.length / oraclePredictions.length
        : 0,
    byStage: {
      group: {
        total: groupPredictions.length,
        correct: groupPredictions.filter((p) => p.outcome === 'correct').length,
      },
      knockout: {
        total: knockoutPredictions.length,
        correct: knockoutPredictions.filter((p) => p.outcome === 'correct').length,
      },
    },
  }
}

/**
 * Get oracle accuracy on this user specifically.
 * Returns a 0.0–1.0 hit rate.
 */
export async function getOracleAccuracy(walletAddress: string): Promise<number> {
  const stats = await getUserAccuracy(walletAddress)
  return stats.oracleHitRate
}

/**
 * Build the accuracy line for the memory injection format.
 * Returns e.g. "6/9 overall · 4/4 upsets called · 2/5 favourites correct"
 */
export async function getAccuracyLine(walletAddress: string): Promise<string> {
  const stats = await getUserAccuracy(walletAddress)
  if (stats.totalPredictions === 0) return 'No predictions recorded yet'

  const overall = `${stats.correctPredictions}/${stats.totalPredictions} overall`
  const upsets =
    stats.upsetsCalled > 0
      ? ` · ${stats.upsetsCorrect}/${stats.upsetsCalled} upsets called`
      : ''
  const oracle =
    stats.oracleTotalPredictions > 0
      ? ` · Oracle: ${Math.round(stats.oracleHitRate * 100)}% hit rate`
      : ''

  return `${overall}${upsets}${oracle}`
}

/**
 * Build recent verbatim statements block for memory injection.
 * Returns formatted lines matching the spec's injection format.
 */
export async function getRecentVerbatimBlock(
  walletAddress: string,
  limit = 4
): Promise<string> {
  const namespace = ns(walletAddress)
  const query = 'recent user prediction statement match result'
  const predictions = await recallPredictions(walletAddress, query, namespace, limit)

  if (predictions.length === 0) return 'No recorded predictions yet.'

  return predictions
    .slice(0, limit)
    .map((p) => {
      const date = p.createdAt
        ? new Date(p.createdAt).toISOString().slice(0, 10)
        : '????-??-??'
      const stage = p.matchLabel ?? 'Unknown match'
      const outcome =
        p.outcome === 'correct' ? '✓' : p.outcome === 'wrong' ? '✗' : '?'
      return `[${date} · ${stage}] "${p.userPick}" → ${p.actualResult ?? 'pending'} ${outcome}`
    })
    .join('\n')
}

/* ── Internal helpers ── */

async function recallPredictions(
  _walletAddress: string,
  query: string,
  namespace: string,
  limit: number
): Promise<PredictionEntry[]> {
  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit, namespace })
      const entries = result.results
        .map((r) => deserializePrediction(r.text))
        .filter((p): p is PredictionEntry => p !== null)
      return entries
    } catch (err) {
      console.warn('[Layer3] recall failed, using fallback', err)
    }
  }

  const fallbackResults = fallbackRecall(query, namespace, limit)
  return fallbackResults
    .map((r) => deserializePrediction(r.text))
    .filter((p): p is PredictionEntry => p !== null)
}
