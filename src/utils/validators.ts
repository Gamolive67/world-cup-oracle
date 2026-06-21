/* ============================================================
   VALIDATORS — type guards and input validation
   ============================================================ */

import type { FanPersonality, PredictionEntry, PublicTwinCard, SessionTurn } from '@/types/memory.types'

/* ── Type guards ── */

export function isFanPersonality(value: unknown): value is FanPersonality {
  return (
    value !== null &&
    typeof value === 'object' &&
    'walletAddress' in value &&
    'traits' in value &&
    Array.isArray((value as FanPersonality).traits)
  )
}

export function isPredictionEntry(value: unknown): value is PredictionEntry {
  return (
    value !== null &&
    typeof value === 'object' &&
    'id' in value &&
    'matchLabel' in value &&
    'userPick' in value &&
    'outcome' in value
  )
}

export function isPublicTwinCard(value: unknown): value is PublicTwinCard {
  return (
    value !== null &&
    typeof value === 'object' &&
    'walletAddress' in value &&
    'personality' in value &&
    isFanPersonality((value as PublicTwinCard).personality)
  )
}

export function isSessionTurn(value: unknown): value is SessionTurn {
  return (
    value !== null &&
    typeof value === 'object' &&
    'id' in value &&
    'text' in value &&
    'role' in value &&
    'mode' in value &&
    'timestamp' in value
  )
}

/* ── Input validation ── */

export function isValidSuiAddress(address: string): boolean {
  return /^0x[0-9a-fA-F]{63,64}$/.test(address)
}

export function isValidBlobId(blobId: string): boolean {
  // Walrus blob IDs are base58-like alphanumeric strings, typically 44+ chars
  return typeof blobId === 'string' && blobId.length >= 30 && /^[A-Za-z0-9_-]+$/.test(blobId)
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function clampConfidence(value: number): number {
  return Math.min(1.0, Math.max(0.0, value))
}

/* ── Safe JSON parse ── */

export function safeJsonParse<T>(text: string, guard: (v: unknown) => v is T): T | null {
  try {
    const parsed = JSON.parse(text) as unknown
    return guard(parsed) ? parsed : null
  } catch {
    return null
  }
}
