/* ============================================================
   LAYER 2 — TRAIT INDEX (Fan Personality)
   Stores and retrieves the accumulated FanPersonality snapshot.
   Uses rememberAndWait() so we know the snapshot is durable.
   ============================================================ */

import { getClient, appNamespace, isReady } from './memwal-client'
import { fallbackRemember, fallbackRecall } from './fallback-storage'
import type { FanPersonality, TraitSignal } from '@/types/memory.types'

/* ── Namespace ── */
function ns(walletAddress: string): string {
  return appNamespace(walletAddress)
}

/* ── Serialization ── */

const PERSONALITY_PREFIX = 'FAN_PERSONALITY_SNAPSHOT:'

/**
 * Wrap the personality in a recognizable prefix so recall()
 * queries for "fan personality traits" actually surface it.
 */
function serializePersonality(personality: FanPersonality): string {
  return `${PERSONALITY_PREFIX}${JSON.stringify(personality)}`
}

function deserializePersonality(text: string): FanPersonality | null {
  try {
    const json = text.startsWith(PERSONALITY_PREFIX)
      ? text.slice(PERSONALITY_PREFIX.length)
      : text
    const parsed = JSON.parse(json) as unknown
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'walletAddress' in parsed &&
      'traits' in parsed
    ) {
      return parsed as FanPersonality
    }
    return null
  } catch {
    return null
  }
}

/* ── Public API ── */

/**
 * Save the full FanPersonality snapshot.
 * Uses rememberAndWait() — we want confirmation before updating UI.
 * This overwrites the previous snapshot (the old one stays in vector index
 * but the latest one wins on recall since it's most semantically relevant).
 */
export async function saveTraitSnapshot(
  walletAddress: string,
  personality: FanPersonality
): Promise<void> {
  const text = serializePersonality(personality)
  const namespace = ns(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      await client.rememberAndWait(text, namespace)
      return
    } catch (err) {
      console.warn('[Layer2] rememberAndWait failed, falling back', err)
    }
  }

  fallbackRemember(text, namespace)
}

/**
 * Retrieve the most recent FanPersonality for a wallet.
 * Recall query is tuned to surface the personality snapshot specifically.
 */
export async function getTraits(walletAddress: string): Promise<FanPersonality | null> {
  const namespace = ns(walletAddress)
  const query = 'fan personality traits biases prediction patterns emotional profile'

  if (isReady()) {
    const client = getClient()!
    try {
      const result = await client.recall({ query, limit: 5, namespace })
      // Find the first result that deserializes as a FanPersonality
      for (const memory of result.results) {
        const personality = deserializePersonality(memory.text)
        if (personality !== null) return personality
      }
    } catch (err) {
      console.warn('[Layer2] getTraits recall failed', err)
    }
  }

  // Fallback
  const fallbackResults = fallbackRecall(query, namespace, 5)
  for (const r of fallbackResults) {
    const personality = deserializePersonality(r.text)
    if (personality !== null) return personality
  }

  return null
}

/* ── Pure merge function ── */

/**
 * Merge a new trait signal into the existing FanPersonality.
 * Pure function — no side effects.
 *
 * Merging rules:
 * - If trait already exists: average confidence, increment evidenceCount
 * - If trait is new: append to traits array
 * - Clamp confidence to [0.0, 1.0]
 * - Update sessionCount, lastSessionAt
 */
export function mergeTraitSignal(
  existing: FanPersonality,
  newSignal: TraitSignal,
  sessionCount?: number
): FanPersonality {
  const existingIndex = existing.traits.findIndex(
    (t) => t.trait.toLowerCase() === newSignal.trait.toLowerCase()
  )

  let updatedTraits: TraitSignal[]

  if (existingIndex >= 0) {
    const old = existing.traits[existingIndex]!
    const merged: TraitSignal = {
      trait: old.trait,
      confidence: Math.min(
        1.0,
        (old.confidence * old.evidenceCount + newSignal.confidence) /
          (old.evidenceCount + 1)
      ),
      evidenceCount: old.evidenceCount + 1,
      lastSeenAt: Date.now(),
      exampleQuote: newSignal.exampleQuote || old.exampleQuote,
    }
    updatedTraits = existing.traits.map((t, i) => (i === existingIndex ? merged : t))
  } else {
    updatedTraits = [
      ...existing.traits,
      {
        ...newSignal,
        confidence: Math.min(1.0, Math.max(0.0, newSignal.confidence)),
        evidenceCount: 1,
        lastSeenAt: Date.now(),
      },
    ]
  }

  // Sort by confidence descending so strongest traits surface first
  updatedTraits.sort((a, b) => b.confidence - a.confidence)

  return {
    ...existing,
    traits: updatedTraits,
    sessionCount: sessionCount ?? existing.sessionCount,
    lastSessionAt: Date.now(),
  }
}

/**
 * Build a fresh FanPersonality for a first-time user.
 */
export function buildEmptyPersonality(walletAddress: string): FanPersonality {
  const now = Date.now()
  return {
    walletAddress,
    displayName: 'Unknown Fan',
    traits: [],
    biases: {
      mostOverrated: null,
      mostUnderrated: null,
      favouriteTeam: null,
    },
    predictionAccuracy: 0,
    totalPredictions: 0,
    upsetsCalledCorrectly: 0,
    emotionalProfile: null,
    sessionCount: 0,
    firstSessionAt: now,
    lastSessionAt: now,
    updatedAt: now,
  }
}

/**
 * Derive a display name from the strongest traits.
 * Called after merging new signals to update personality.displayName.
 */
export function deriveDisplayName(personality: FanPersonality): string {
  const topTraits = personality.traits.slice(0, 2)
  if (topTraits.length === 0) return 'Unknown Fan'

  // Map trait labels to flavour text
  const nameMap: Record<string, string> = {
    'backs underdogs emotionally': 'The Underdog Merchant',
    'catastrophises at halftime': 'The Halftime Doomsayer',
    'trusts tournament pedigree': 'The Pedigree Purist',
    'glass-Spain believer': 'The Spain Sceptic',
    'recency bias': 'The Recency Reactor',
    'favourite team blindspot': 'The Loyalist',
    'upset caller': 'The Chaos Agent',
    'pragmatist': 'The Ice-Cold Analyst',
  }

  const firstTrait = topTraits[0]?.trait.toLowerCase() ?? ''
  for (const [key, name] of Object.entries(nameMap)) {
    if (firstTrait.includes(key)) return `The ${name.replace('The ', '')}`
  }

  // Generic fallback using first trait words
  const words = firstTrait.split(' ').slice(0, 2)
  return `The ${words.map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ')} Fan`
}

/**
 * Recall emotional profile context for Oracle/Roast prompts.
 * Returns a formatted string for injection into system prompts.
 */
export async function getTraitContextString(walletAddress: string): Promise<string> {
  const personality = await getTraits(walletAddress)
  if (!personality || personality.traits.length === 0) {
    return 'No trait data yet — first session.'
  }

  const traitLines = personality.traits
    .slice(0, 6)
    .map(
      (t) =>
        `- ${t.trait} (${t.confidence.toFixed(2)}) — seen in ${t.evidenceCount} session${t.evidenceCount !== 1 ? 's' : ''}` +
        (t.exampleQuote ? ` — "${t.exampleQuote}"` : '')
    )
    .join('\n')

  return `TRAIT SIGNALS (confidence 0–1):\n${traitLines}`
}
