/* ============================================================
   PREDICTION ENGINE
   The ONLY write path to Layer 3 in Phase 4.

   Algorithm:
     a. recall bias signals (Layer 2 — underdog/team preferences)
     b. recall past predictions for these specific teams (Layer 1+3)
     c. recall tournament pedigree / recent form opinions (Layer 2)
     d. build context string from (a)(b)(c)
     e. call Claude with ORACLE_PROMPT + memory context + match details
     f. parse [ORACLE_PREDICTION: ...] and [ORACLE_CONFIDENCE: 0.XX]
     g. save result to Layer 3 ledger (savePrediction)
     h. return { predictedOutcome, confidence, reasoning, relevantMemories }
   ============================================================ */

import type { OraclePrediction, MatchFixture } from '@/types/prediction.types'
import type { PredictionEntry } from '@/types/memory.types'
import { getRecentTurns, getTurnsForMatch } from '@/lib/memory/layer1-raw'
import { getTraitContextString } from '@/lib/memory/layer2-traits'
import { getAccuracyLine, getRecentVerbatimBlock, savePrediction, getOracleAccuracy } from '@/lib/memory/layer3-ledger'
import { buildOraclePrompt } from '@/lib/claude/prompts'
import { sendOnce } from '@/lib/claude/client'
import { calculateConfidence } from './confidence-calculator'
import { formatDate, confidenceLevel } from '@/utils/formatters'

/* ── Tag parsers (mirror useChat.ts — duplicated intentionally to keep
     this module self-contained and independently testable) ── */

function parseOraclePrediction(text: string): string | null {
  const m = text.match(/\[ORACLE_PREDICTION:\s*([^\]]+)\]/)
  return m?.[1]?.trim() ?? null
}

function parseOracleConfidence(text: string): number | null {
  const m = text.match(/\[ORACLE_CONFIDENCE:\s*([\d.]+)\]/)
  return m ? parseFloat(m[1] ?? '0') : null
}

/** Strip oracle tags to get clean reasoning prose for display */
function stripTags(text: string): string {
  return text
    .replace(/\[ORACLE_PREDICTION:[^\]]+\]/g, '')
    .replace(/\[ORACLE_CONFIDENCE:[^\]]+\]/g, '')
    .replace(/\[TRAIT:[^\]]+\]/g, '')
    .trim()
}

/* ── Context assembly (steps a–d) ── */

interface PredictionContext {
  biasSignals: string         // (a) Layer 2 — underdog/team preference traits
  pastPredictions: string[]   // (b) Layer 1+3 — verbatim memories for these teams
  pedigreeSignals: string     // (c) Layer 2 — tournament pedigree/form traits
  accuracyLine: string         // overall accuracy summary
  recentVerbatim: string       // recent statements block
  sessionCount: number
  firstSessionDate: string
  lastSessionDate: string
}

async function assemblePredictionContext(
  walletAddress: string,
  match: MatchFixture,
  sessionCount: number,
  firstSessionAt: number,
  lastSessionAt: number
): Promise<PredictionContext> {
  /* (a) Bias signals — underdog/team preferences from Layer 2 */
  const biasSignalsPromise = getTraitContextString(walletAddress)

  /* (b) Past predictions involving these specific teams — Layer 1+3 */
  const pastPredictionsPromise = getTurnsForMatch(
    walletAddress,
    match.homeTeam,
    match.awayTeam,
    8
  )

  /* (c) Tournament pedigree / recent form opinions — Layer 2 via recall */
  const pedigreePromise = getRecentTurns(
    walletAddress,
    'tournament pedigree preference recent form favourite consistent strong team',
    5
  )

  /* Accuracy + verbatim for full memory injection */
  const accuracyPromise = getAccuracyLine(walletAddress)
  const verbatimPromise = getRecentVerbatimBlock(walletAddress, 4)

  const [biasSignals, pastPredictionTurns, pedigreeTurns, accuracyLine, recentVerbatim] =
    await Promise.all([
      biasSignalsPromise,
      pastPredictionsPromise,
      pedigreePromise,
      accuracyPromise,
      verbatimPromise,
    ])

  return {
    biasSignals,
    pastPredictions: pastPredictionTurns,
    pedigreeSignals: pedigreeTurns.map((t) => t.text).join('\n'),
    accuracyLine,
    recentVerbatim,
    sessionCount,
    firstSessionDate: firstSessionAt ? formatDate(firstSessionAt) : 'today',
    lastSessionDate: lastSessionAt ? formatDate(lastSessionAt) : 'today',
  }
}

/* ── Main entry point ── */

/**
 * Generate the Oracle's pre-prediction for what the user will predict
 * about this match. Calls Claude, parses tags, saves to Layer 3.
 *
 * This is the ONLY function in Phase 4 that writes to Layer 3
 * (via savePrediction at step g).
 */
export async function predictUserPrediction(
  walletAddress: string,
  match: MatchFixture,
  sessionCount: number,
  firstSessionAt: number,
  lastSessionAt: number
): Promise<OraclePrediction> {
  const now = Date.now()

  /* Day 1–4: insufficient data — skip the Claude call entirely */
  if (sessionCount < 5) {
    return {
      matchId: match.id,
      matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
      predictedOutcome: 'INSUFFICIENT_DATA',
      confidence: 0,
      confidenceLevel: 'low',
      reasoning: `Only ${sessionCount} session${sessionCount !== 1 ? 's' : ''} so far. I need at least 5 to build a reliable model of how you think.`,
      relevantMemories: [],
      generatedAt: now,
      sessionCount,
      isFirstSession: sessionCount <= 1,
    }
  }

  /* (a)(b)(c)(d) — assemble context */
  const ctx = await assemblePredictionContext(
    walletAddress, match, sessionCount, firstSessionAt, lastSessionAt
  )

  /* Compute confidence independently (read-only, parallel) */
  const confidencePromise = calculateConfidence(walletAddress, match, sessionCount)

  /* (e) — build prompt + call Claude (non-streaming, single-shot) */
  const memCtx = {
    sessionCount: ctx.sessionCount,
    firstSessionDate: ctx.firstSessionDate,
    lastSessionDate: ctx.lastSessionDate,
    traitSignals: ctx.biasSignals,
    recentVerbatim: ctx.recentVerbatim,
    accuracyLine: ctx.accuracyLine,
    oracleAccuracyLine: `ORACLE ACCURACY ON THIS USER: ${Math.round((await getOracleAccuracy(walletAddress)) * 100)}%`,
  }

  const systemPrompt = buildOraclePrompt(memCtx, match)

  const userPrompt = `Predict what I will say about ${match.homeTeam} vs ${match.awayTeam} (${match.round ?? match.stage}). Additional pedigree/form signals from memory:\n${ctx.pedigreeSignals || 'none'}`

  const claudeResponse = await sendOnce(systemPrompt, userPrompt)

  /* Fallback if Claude unavailable */
  if (!claudeResponse) {
    await confidencePromise   // drain the promise; confidence is 0 regardless on connection error
    return {
      matchId: match.id,
      matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
      predictedOutcome: 'CONNECTION_ERROR',
      confidence: 0,
      confidenceLevel: 'low',
      reasoning: 'Could not reach the prediction engine. Try again shortly.',
      relevantMemories: ctx.pastPredictions.slice(0, 3),
      generatedAt: now,
      sessionCount,
      isFirstSession: false,
    }
  }

  /* (f) — parse tags */
  const predictedOutcome = parseOraclePrediction(claudeResponse) ?? 'UNKNOWN'
  const claudeConfidence = parseOracleConfidence(claudeResponse)
  const reasoning = stripTags(claudeResponse)

  /* Use our independently-calculated confidence as the source of truth,
     but if Claude returned a wildly different number, average them —
     this keeps the UI meter consistent with the documented algorithm
     while still letting the model express genuine uncertainty. */
  const calculatedConfidence = await confidencePromise
  const finalConfidence = claudeConfidence !== null
    ? Math.max(0, Math.min(1, (calculatedConfidence + claudeConfidence) / 2))
    : calculatedConfidence

  const result: OraclePrediction = {
    matchId: match.id,
    matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
    predictedOutcome,
    confidence: finalConfidence,
    confidenceLevel: confidenceLevel(finalConfidence),
    reasoning,
    relevantMemories: ctx.pastPredictions.slice(0, 3),
    generatedAt: now,
    sessionCount,
    isFirstSession: false,
  }

  /* (g) — save to Layer 3 (the only write in this module) */
  if (predictedOutcome !== 'UNKNOWN') {
    const entry: PredictionEntry = {
      id: crypto.randomUUID(),
      walletAddress,
      matchId: match.id,
      matchLabel: result.matchLabel,
      userPick: '',                       // filled in later by recordUserPrediction
      oraclePick: predictedOutcome,
      oracleConfidence: finalConfidence,
      outcome: 'pending',
      reasoning,
      createdAt: now,
    }
    void savePrediction(walletAddress, entry)
  }

  /* (h) — return */
  return result
}

/* ── User prediction comparison (used by useOracle) ── */

/**
 * Extract the likely predicted winner from the user's free-text message.
 * Fuzzy match: looks for team name mentions + draw language.
 */
export function extractUserPick(userText: string, homeTeam: string, awayTeam: string): string | null {
  const lower = userText.toLowerCase()
  const homeL = homeTeam.toLowerCase()
  const awayL = awayTeam.toLowerCase()

  const drawWords = ['draw', 'tie', 'level', 'split the points']
  if (drawWords.some((w) => lower.includes(w))) return 'draw'

  const hasHome = lower.includes(homeL)
  const hasAway = lower.includes(awayL)

  if (hasHome && !hasAway) return homeTeam
  if (hasAway && !hasHome) return awayTeam

  // Both mentioned — look for "win" near each
  const homeIdx = lower.indexOf(homeL)
  const awayIdx = lower.indexOf(awayL)
  const winIdx  = lower.indexOf('win')

  if (winIdx >= 0 && homeIdx >= 0 && awayIdx >= 0) {
    return Math.abs(winIdx - homeIdx) < Math.abs(winIdx - awayIdx) ? homeTeam : awayTeam
  }

  return null
}

/**
 * Compare the Oracle's predicted outcome string to the user's actual pick.
 * Fuzzy match: same winner mentioned = match.
 */
export function compareOracleToUser(
  oraclePredictedOutcome: string,
  userPick: string | null,
  homeTeam: string,
  awayTeam: string
): { matched: boolean; message: string } {
  if (!userPick) {
    return { matched: false, message: "Couldn't parse your pick — Oracle's call stands unconfirmed." }
  }

  if (oraclePredictedOutcome === 'INSUFFICIENT_DATA' || oraclePredictedOutcome === 'CONNECTION_ERROR') {
    return { matched: false, message: 'No prediction was made — not enough data yet.' }
  }

  const oracleLower = oraclePredictedOutcome.toLowerCase()
  const userLower   = userPick.toLowerCase()

  const oracleMentionsHome = oracleLower.includes(homeTeam.toLowerCase())
  const oracleMentionsAway = oracleLower.includes(awayTeam.toLowerCase())
  const oracleMentionsDraw = oracleLower.includes('draw')

  let oraclePick: string | null = null
  if (oracleMentionsDraw) oraclePick = 'draw'
  else if (oracleMentionsHome && !oracleMentionsAway) oraclePick = homeTeam
  else if (oracleMentionsAway && !oracleMentionsHome) oraclePick = awayTeam

  if (oraclePick === null) {
    return { matched: false, message: "Oracle's prediction was ambiguous." }
  }

  const matched = oraclePick.toLowerCase() === userLower

  return {
    matched,
    message: matched
      ? 'I called it.'
      : 'You surprised me.',
  }
}
