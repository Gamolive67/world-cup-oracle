/* ============================================================
   CONFIDENCE CALCULATOR — READ-ONLY
   ⚠️  This file MUST NEVER call remember() or rememberAndWait().
       If you find yourself doing so, you have introduced a bug.
       This is a pure read + compute function.

   Algorithm:
     sessionWeight    = min(sessionCount / 20, 1.0)
     consistencyScore = low variance in past picks → higher score
     recencyDecay     = exp(-ageDays / 7) weighting on memories
     teamOverlap      = 0.5 bonus if these teams seen in memory
     oracleHitRate    = past oracle accuracy on this user (Layer 3)
     final            = weighted composite, clamped 0.0–1.0

   At 0 sessions: always returns 0.0
   At 20+ sessions with consistent history: approaches 0.95
   ============================================================ */

import type { MatchFixture, ConfidenceFactors } from '@/types/prediction.types'
import { getRecentTurns, getTurnsForMatch } from '@/lib/memory/layer1-raw'
import { getOracleAccuracy } from '@/lib/memory/layer3-ledger'

/* ── Weights ── */
const W_SESSION     = 0.30
const W_CONSISTENCY = 0.25
const W_RECENCY     = 0.20
const W_TEAM_OVERLAP= 0.10
const W_ORACLE_HIST = 0.15

/* ── Helpers ── */

/** Days elapsed since a Unix ms timestamp */
function daysSince(tsMs: number): number {
  return Math.max(0, (Date.now() - tsMs) / (1000 * 60 * 60 * 24))
}

/** Recency weight: exp(-days/7). Today = 1.0, 7 days ago ≈ 0.37, 14 days ≈ 0.14 */
function recencyWeight(tsMs: number): number {
  return Math.exp(-daysSince(tsMs) / 7)
}

/**
 * Extract the likely predicted winner from a raw memory text string.
 * Looks for team names mentioned in the context of prediction language.
 * Returns null if ambiguous.
 */
function extractWinnerHint(text: string, homeTeam: string, awayTeam: string): string | null {
  const lower = text.toLowerCase()
  const homeL = homeTeam.toLowerCase()
  const awayL = awayTeam.toLowerCase()

  // Prediction signal words
  const signals = ['win', 'beat', 'ahead', 'favourite', 'stronger', 'dominant']
  const drawSignals = ['draw', 'tie', 'equal', 'level']

  const hasHome = lower.includes(homeL)
  const hasAway = lower.includes(awayL)
  const hasDraw = drawSignals.some((s) => lower.includes(s))

  if (hasDraw) return 'draw'
  if (hasHome && signals.some((s) => lower.includes(s))) return homeTeam
  if (hasAway && signals.some((s) => lower.includes(s))) return awayTeam
  if (hasHome && !hasAway) return homeTeam
  if (hasAway && !hasHome) return awayTeam

  return null
}

/**
 * Compute consistency score from a list of recalled memory texts.
 * High consistency = user repeatedly picks the same team type.
 * Range: 0.0 (random) → 1.0 (perfectly consistent).
 */
function computeConsistencyScore(
  memories: Array<{ text: string; _distance?: number }>,
  homeTeam: string,
  awayTeam: string
): number {
  if (memories.length < 2) return 0.3  // neutral when too little data

  const picks = memories
    .map((m) => extractWinnerHint(m.text, homeTeam, awayTeam))
    .filter((p): p is string => p !== null)

  if (picks.length < 2) return 0.3

  // Count how often the same outcome is picked
  const counts: Record<string, number> = {}
  for (const pick of picks) {
    counts[pick] = (counts[pick] ?? 0) + 1
  }

  const maxCount = Math.max(...Object.values(counts))
  const dominance = maxCount / picks.length  // 1.0 = always same pick

  // Map dominance (0.5–1.0) to consistency score (0.3–1.0)
  return Math.min(1.0, 0.3 + dominance * 0.7)
}

/**
 * Compute recency-weighted score from memory timestamps.
 * Returns 0.0 if no timestamps can be parsed.
 */
function computeRecencyScore(memories: Array<{ text: string }>): number {
  if (memories.length === 0) return 0.0

  // Extract timestamps from memory text format: [mode · date]
  const weights: number[] = []
  for (const m of memories) {
    const dateMatch = m.text.match(/(\d{4}-\d{2}-\d{2})/)
    if (dateMatch?.[1]) {
      try {
        const ts = new Date(dateMatch[1]).getTime()
        if (!isNaN(ts)) {
          weights.push(recencyWeight(ts))
        }
      } catch { /* skip */ }
    }
  }

  if (weights.length === 0) {
    // No parseable dates — assume recent (weight 0.7)
    return 0.7
  }

  const avg = weights.reduce((a, b) => a + b, 0) / weights.length
  return Math.min(1.0, avg)
}

/* ── Main function ── */

/**
 * Calculate confidence that the Oracle's prediction will be accurate.
 * READ-ONLY: no memory writes under any circumstances.
 *
 * @param walletAddress - user's Sui wallet address
 * @param match         - the fixture being predicted
 * @param sessionCount  - current session count from userStore
 * @returns confidence score 0.0–1.0
 */
export async function calculateConfidence(
  walletAddress: string,
  match: MatchFixture,
  sessionCount: number
): Promise<number> {
  // Hard floor: no data = no confidence
  if (sessionCount === 0) return 0.0
  if (!walletAddress) return 0.0

  /* ── Factor 1: Session weight (READ-ONLY) ── */
  const sessionWeight = Math.min(sessionCount / 20, 1.0)

  /* ── Factor 2: Consistency score (READ-ONLY — recall only) ── */
  let consistencyScore = 0.3  // default neutral
  try {
    const teamMemories = await getTurnsForMatch(
      walletAddress,
      match.homeTeam,
      match.awayTeam,
      8
    )
    const memObjects = teamMemories.map((text) => ({ text }))
    consistencyScore = computeConsistencyScore(memObjects, match.homeTeam, match.awayTeam)
  } catch { /* fallback to default */ }

  /* ── Factor 3: Recency decay (READ-ONLY — recall only) ── */
  let recencyScore = 0.5  // default
  try {
    const recentMemories = await getRecentTurns(
      walletAddress,
      'recent World Cup prediction match opinion',
      10
    )
    recencyScore = computeRecencyScore(recentMemories.map((t) => ({ text: t.text })))
  } catch { /* fallback */ }

  /* ── Factor 4: Team overlap (READ-ONLY — recall only) ── */
  let teamOverlapBonus = 0.0
  try {
    const homeMemories = await getTurnsForMatch(walletAddress, match.homeTeam, '', 3)
    const awayMemories = await getTurnsForMatch(walletAddress, match.awayTeam, '', 3)
    const hasSeenHome = homeMemories.length > 0
    const hasSeenAway = awayMemories.length > 0
    if (hasSeenHome && hasSeenAway) teamOverlapBonus = 0.5
    else if (hasSeenHome || hasSeenAway) teamOverlapBonus = 0.25
  } catch { /* fallback */ }

  /* ── Factor 5: Oracle historical hit rate (READ-ONLY — Layer 3 query) ── */
  let oracleHitRate = 0.5  // prior: assume 50%
  try {
    oracleHitRate = await getOracleAccuracy(walletAddress)
    // If no history yet, stay at neutral 0.5
    if (oracleHitRate === 0 && sessionCount < 5) oracleHitRate = 0.5
  } catch { /* fallback */ }

  /* ── Weighted composite ── */
  const rawScore =
    sessionWeight     * W_SESSION +
    consistencyScore  * W_CONSISTENCY +
    recencyScore      * W_RECENCY +
    teamOverlapBonus  * W_TEAM_OVERLAP +
    oracleHitRate     * W_ORACLE_HIST

  /* Apply a soft cap: never exceed 0.95 (always some uncertainty) */
  const capped = Math.min(0.95, rawScore)

  /* Clamp to [0.0, 1.0] */
  const final = Math.max(0.0, Math.min(1.0, capped))

  if (import.meta.env.DEV) {
    const factors: ConfidenceFactors = {
      sessionWeight,
      consistencyScore,
      recencyDecay: recencyScore,
      teamOverlap: teamOverlapBonus,
      oracleHitRate,
      finalScore: final,
    }
    console.log('[ConfidenceCalc] factors:', factors)
  }

  return final
}

/**
 * Derive a human-readable confidence breakdown string for the Oracle panel.
 * READ-ONLY — no side effects.
 */
export function formatConfidenceBreakdown(
  sessionCount: number,
  hasTeamMemory: boolean,
  oracleHitRate: number
): string {
  const parts: string[] = []

  parts.push(`${sessionCount} session${sessionCount !== 1 ? 's' : ''} of data`)

  if (hasTeamMemory) {
    parts.push('have seen these teams before')
  } else {
    parts.push('first prediction for this fixture')
  }

  if (oracleHitRate > 0.6) {
    parts.push(`historically right ${Math.round(oracleHitRate * 100)}% of the time`)
  } else if (oracleHitRate > 0) {
    parts.push(`building track record`)
  }

  return parts.join(' · ')
}
