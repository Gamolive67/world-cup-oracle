/* ============================================================
   LAYER 1 — RAW SESSION ARCHIVE
   Stores every conversation turn verbatim.
   Recall queries are natural language — MemWal does vector search.
   ============================================================ */

import { getClient, appNamespace, isReady } from './memwal-client'
import { fallbackRemember, fallbackRecall } from './fallback-storage'
import type { SessionTurn } from '@/types/memory.types'

/* ── Namespace helper ── */
function ns(walletAddress: string): string {
  return appNamespace(walletAddress)
}

/* ── Serialization ── */

/**
 * Format a SessionTurn as a structured string for MemWal storage.
 * The format is designed to be semantically queryable.
 * Example:
 *   "[oracle | Group A · Argentina vs France · 2026-06-15]
 *    USER: I think Argentina will win on penalties here.
 *    MATCH: Argentina vs France (Group A)"
 */
function formatTurnForStorage(turn: SessionTurn): string {
  const match = turn.matchContext
    ? ` · ${turn.matchContext.homeTeam} vs ${turn.matchContext.awayTeam} · ${turn.matchContext.kickoffUTC.slice(0, 10)}`
    : ''
  const roleLabel = turn.role === 'user' ? 'USER' : 'AGENT'
  const lines = [
    `[${turn.mode}${match}]`,
    `${roleLabel}: ${turn.text}`,
  ]
  if (turn.matchContext) {
    lines.push(`MATCH: ${turn.matchContext.homeTeam} vs ${turn.matchContext.awayTeam} (${turn.matchContext.stage})`)
  }
  return lines.join('\n')
}

/**
 * Best-effort parse of a recalled memory string back to a partial SessionTurn.
 * Real SessionTurn IDs and timestamps can't be recovered from vector search —
 * we synthesize them from the recall result.
 */
function parseRecalledTurn(text: string, distance: number): Partial<SessionTurn> & { text: string } {
  const roleMatch = text.match(/^USER: (.+)$/m)
  const agentMatch = text.match(/^AGENT: (.+)$/m)
  const modeMatch = text.match(/^\[(\w+)/)
  const matchMatch = text.match(/MATCH: (.+?) vs (.+?) \((.+?)\)/)

  return {
    id: `recalled-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: (roleMatch?.[1] ?? agentMatch?.[1] ?? text).trim(),
    role: roleMatch ? 'user' : 'agent',
    mode: (modeMatch?.[1] as SessionTurn['mode']) ?? 'twin',
    timestamp: Date.now(),
    matchContext: matchMatch
      ? {
          matchId: `recalled`,
          homeTeam: matchMatch[1] ?? '',
          awayTeam: matchMatch[2] ?? '',
          stage: matchMatch[3] ?? '',
          kickoffUTC: new Date().toISOString(),
        }
      : undefined,
    _distance: distance,
  } as Partial<SessionTurn> & { text: string; _distance: number }
}

/* ── Public API ── */

/**
 * Save a single conversation turn.
 * Fire-and-forget — uses remember() (non-blocking).
 * Falls back to localStorage if MemWal unavailable.
 */
export async function saveTurn(walletAddress: string, turn: SessionTurn): Promise<void> {
  const text = formatTurnForStorage(turn)
  const namespace = ns(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      // Non-blocking — we don't need to wait for Walrus upload
      void client.remember(text, namespace)
    } catch (err) {
      console.warn('[Layer1] remember failed, falling back', err)
      fallbackRemember(text, namespace)
    }
  } else {
    fallbackRemember(text, namespace)
  }
}

/**
 * Save a full conversation turn and wait for Walrus confirmation.
 * Use this when you need the blob_id (e.g. for oracle receipts).
 */
export async function saveTurnAndWait(walletAddress: string, turn: SessionTurn): Promise<string | null> {
  const text = formatTurnForStorage(turn)
  const namespace = ns(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.rememberAndWait(text, namespace)
      return result.blob_id
    } catch (err) {
      console.warn('[Layer1] rememberAndWait failed, falling back', err)
      fallbackRemember(text, namespace)
      return null
    }
  } else {
    fallbackRemember(text, namespace)
    return null
  }
}

/**
 * Recall recent turns matching a natural language query.
 * Returns up to `limit` results sorted by relevance.
 */
export async function getRecentTurns(
  walletAddress: string,
  query: string,
  limit = 10
): Promise<ReturnType<typeof parseRecalledTurn>[]> {
  const namespace = ns(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit, namespace })
      return result.results.map((r) => parseRecalledTurn(r.text, r.distance))
    } catch (err) {
      console.warn('[Layer1] recall failed, using fallback', err)
    }
  }

  // Fallback: keyword-match from localStorage
  return fallbackRecall(query, namespace, limit).map((r) =>
    parseRecalledTurn(r.text, r.distance)
  )
}

/**
 * Recall the user's worst/most overconfident predictions.
 * Used by Roast mode to find receipts.
 */
export async function getWorstPredictions(walletAddress: string, limit = 5): Promise<string[]> {
  const namespace = ns(walletAddress)
  const query = "wrong prediction overconfident mistake lost incorrect disappointing"

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit, namespace })
      return result.results.map((r) => r.text)
    } catch (err) {
      console.warn('[Layer1] getWorstPredictions recall failed', err)
    }
  }

  return fallbackRecall(query, namespace, limit).map((r) => r.text)
}

/**
 * Recall contradictory statements about a team.
 * Returns raw text strings — the Roast agent formats them.
 */
export async function getContradictions(
  walletAddress: string,
  team: string,
  limit = 5
): Promise<string[]> {
  const namespace = ns(walletAddress)
  const query = `${team} contradictory opinion changed mind flip-flop inconsistent`

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit, namespace })
      return result.results.map((r) => r.text)
    } catch (err) {
      console.warn('[Layer1] getContradictions recall failed', err)
    }
  }

  return fallbackRecall(query, namespace, limit).map((r) => r.text)
}

/**
 * Recall statements about a specific match context.
 * Used by Oracle mode to find relevant past predictions.
 */
export async function getTurnsForMatch(
  walletAddress: string,
  homeTeam: string,
  awayTeam: string,
  limit = 8
): Promise<string[]> {
  const namespace = ns(walletAddress)
  const query = `${homeTeam} ${awayTeam} prediction match opinion`

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit, namespace })
      return result.results.map((r) => r.text)
    } catch (err) {
      console.warn('[Layer1] getTurnsForMatch recall failed', err)
    }
  }

  return fallbackRecall(query, namespace, limit).map((r) => r.text)
}

/**
 * Use MemWal's analyze() to extract facts from a user message and store them.
 * Fire-and-forget — runs in background.
 * This is the primary mechanism for implicit trait extraction from conversation.
 */
export function analyzeTurnAsync(walletAddress: string, userMessage: string): void {
  if (!isReady()) return
  const client = getClient()!
  const namespace = ns(walletAddress)

  void client
    .analyze(userMessage, { namespace, occurredAt: new Date() })
    .catch((err) => console.warn('[Layer1] analyze failed silently', err))
}
