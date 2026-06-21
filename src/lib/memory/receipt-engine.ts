/* ============================================================
   RECEIPT ENGINE
   Builds structured RoastBundle data for Roast mode.

   ⚠️  EVERY Receipt.quote / Contradiction.*Statement / emotionalSpike
       string in this file comes from getRecentTurns() filtered to
       role === 'user' — i.e. real, recalled, verbatim Layer 1 text.
       Layer 3 (getWrongPredictions) is used ONLY as a prioritization
       signal and for matchLabel cross-referencing — its `reasoning`
       field (which is the ORACLE's text, not the user's) is NEVER
       used as a quote.
   ============================================================ */

import { getRecentTurns } from './layer1-raw'
import { getWrongPredictions } from './layer3-ledger'
import { getFixtureByTeams, KNOWN_TEAMS } from '@/lib/fixtures/worldcup2026'
import { sessionCountToRoastIntensity } from '@/utils/formatters'
import type { Receipt, Contradiction, RoastBundle } from '@/types/memory.types'
import type { MatchFixture } from '@/types/prediction.types'

/* ── Helpers ── */

/**
 * Layer 3's recordOutcome() (Phase 4) stores "User picked: X" in
 * actualResult — that's a record of the COMPARISON, not what actually
 * happened in the match. Guard against surfacing that string as if it
 * were a match result.
 */
function isGenuineResultString(s: string | undefined): s is string {
  return !!s && !s.toLowerCase().startsWith('user picked:')
}

/**
 * Render a fixture's result as a human sentence.
 * "Argentina won 3-0" / "Mexico 1-1 New Zealand — draw"
 */
function formatFixtureResult(fixture: MatchFixture): string {
  if (!fixture.result) return 'Result pending'
  if (fixture.winner === 'draw') {
    return `${fixture.homeTeam} ${fixture.result} ${fixture.awayTeam} — draw`
  }
  const winnerTeam = fixture.winner === 'home' ? fixture.homeTeam : fixture.awayTeam
  return `${winnerTeam} won ${fixture.result}`
}

/**
 * Best-effort timestamp for ordering. Uses the recalled turn's embedded
 * matchContext.kickoffUTC (real data from the storage format) when present,
 * else falls back to the provided fallback (or now). This is an ORDERING
 * heuristic only — the quote content itself is always verbatim/real.
 */
function deriveDate(turn: { matchContext?: { kickoffUTC: string } | undefined }, fallback = Date.now()): number {
  if (turn.matchContext?.kickoffUTC) {
    const ts = Date.parse(turn.matchContext.kickoffUTC)
    if (!isNaN(ts)) return ts
  }
  return fallback
}

/* ============================================================
   6.1a — Worst predictions
   ============================================================ */

export async function getWorstPredictions(walletAddress: string, limit = 5): Promise<Receipt[]> {
  const receipts: Receipt[] = []
  const seenMatches = new Set<string>()

  /* Layer 3 first: matches explicitly confirmed wrong (outcome === 'wrong').
     For each, pull the user's verbatim Layer 1 statement about that match. */
  const wrongEntries = await getWrongPredictions(walletAddress, limit)

  for (const entry of wrongEntries) {
    if (seenMatches.has(entry.matchLabel)) continue
    const parts = entry.matchLabel.split(' vs ').map((s) => s.trim())
    if (parts.length !== 2 || !parts[0] || !parts[1]) continue
    const [home, away] = parts

    const turns = await getRecentTurns(walletAddress, `${home} ${away} prediction opinion`, 3)
    const userTurn = turns.find((t) => t.role === 'user')
    if (!userTurn) continue   // no verbatim quote available — skip rather than fabricate

    const fixture = getFixtureByTeams(home, away)
    receipts.push({
      quote: userTurn.text,
      matchLabel: entry.matchLabel,
      matchDate: deriveDate(userTurn, entry.createdAt),
      actualResult: fixture
        ? formatFixtureResult(fixture)
        : isGenuineResultString(entry.actualResult)
          ? entry.actualResult
          : 'Result pending',
      wasWrong: true,
    })
    seenMatches.add(entry.matchLabel)
    if (receipts.length >= limit) return receipts
  }

  if (receipts.length >= limit) return receipts.slice(0, limit)

  /* Fill remaining slots via Layer 1 semantic recall — surfaces confident/
     overconfident prediction language even without a Layer 3 resolution yet. */
  const turns = await getRecentTurns(
    walletAddress,
    "user's incorrect predictions overconfident wrong calls confident prediction",
    limit * 2
  )

  for (const turn of turns) {
    if (turn.role !== 'user') continue

    const matchLabel = turn.matchContext
      ? `${turn.matchContext.homeTeam} vs ${turn.matchContext.awayTeam}`
      : 'General prediction'
    if (seenMatches.has(matchLabel)) continue

    const fixture = turn.matchContext
      ? getFixtureByTeams(turn.matchContext.homeTeam, turn.matchContext.awayTeam)
      : undefined

    receipts.push({
      quote: turn.text,
      matchLabel,
      matchDate: deriveDate(turn),
      actualResult: fixture ? formatFixtureResult(fixture) : 'Result pending',
      wasWrong: true,
    })
    seenMatches.add(matchLabel)
    if (receipts.length >= limit) break
  }

  return receipts.slice(0, limit)
}

/* ============================================================
   6.1b — Contradictions
   ============================================================ */

export async function getContradictions(walletAddress: string, limit = 3): Promise<Contradiction[]> {
  const turns = await getRecentTurns(
    walletAddress,
    'user changed opinion reversed position contradicted different team now',
    15
  )

  const userTurns = turns.filter((t) => t.role === 'user')

  /* Group recalled statements by mentioned team (first KNOWN_TEAMS match) */
  const byTeam = new Map<string, typeof userTurns>()
  for (const turn of userTurns) {
    const lower = turn.text.toLowerCase()
    const team = KNOWN_TEAMS.find((t) => lower.includes(t.toLowerCase()))
    if (!team) continue
    const list = byTeam.get(team) ?? []
    list.push(turn)
    byTeam.set(team, list)
  }

  const contradictions: Contradiction[] = []

  for (const [team, group] of byTeam.entries()) {
    if (group.length < 2) continue

    /* Order by best-effort date (see deriveDate) — first vs latest */
    const sorted = [...group].sort((a, b) => deriveDate(a, 0) - deriveDate(b, 0))
    const first = sorted[0]
    const later = sorted[sorted.length - 1]
    if (!first || !later || first.text === later.text) continue

    contradictions.push({
      firstStatement: first.text,
      laterStatement: later.text,
      team,
      firstDate: deriveDate(first),
      laterDate: deriveDate(later),
    })

    if (contradictions.length >= limit) break
  }

  return contradictions
}

/* ============================================================
   6.1c — Emotional spikes
   ============================================================ */

export async function getEmotionalSpikes(walletAddress: string, limit = 5): Promise<string[]> {
  const turns = await getRecentTurns(
    walletAddress,
    'user emotional reaction overreaction panic catastrophe meltdown excited devastated',
    limit * 2
  )

  return turns
    .filter((t) => t.role === 'user')
    .map((t) => t.text)
    .slice(0, limit)
}

/* ============================================================
   6.1d — Bundle
   ============================================================ */

/**
 * Assemble the full RoastBundle. Runs (a)(b)(c) in parallel.
 * roastIntensity is derived from sessionCount (passed by the caller —
 * lib files don't have access to React stores/hooks directly).
 */
export async function getRoastBundle(walletAddress: string, sessionCount: number): Promise<RoastBundle> {
  const [worst, contradictions, emotionalSpikes] = await Promise.all([
    getWorstPredictions(walletAddress, 5),
    getContradictions(walletAddress, 3),
    getEmotionalSpikes(walletAddress, 5),
  ])

  return {
    worst,
    contradictions,
    emotionalSpikes,
    roastIntensity: sessionCountToRoastIntensity(sessionCount),
  }
}
