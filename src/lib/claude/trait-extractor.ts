/* ============================================================
   TRAIT EXTRACTOR
   Runs after every user message (fire-and-forget).
   Sends a lightweight JSON-only extraction prompt to Claude.
   Returns Partial<FanPersonality> with new/updated trait signals.
   ============================================================ */

import { sendOnce } from './client'
import { mergeTraitSignal, saveTraitSnapshot } from '@/lib/memory/layer2-traits'
import { useMemoryStore } from '@/stores/memoryStore'
import { useUserStore } from '@/stores/userStore'
import type { FanPersonality, TraitSignal } from '@/types/memory.types'

const EXTRACTION_SYSTEM_PROMPT = `You are a football fan psychology analyser. Given a user's message and the assistant's response, extract any new trait signals about this person's football fandom and prediction behaviour.

Output ONLY valid JSON. No prose, no markdown. Schema:
{
  "traits": [
    {
      "trait": "string (3-8 words describing the behaviour pattern)",
      "confidence": 0.0-1.0,
      "triggeringQuote": "exact verbatim quote from user message that revealed this trait"
    }
  ],
  "biasUpdate": {
    "favouriteTeam": "string or null",
    "mostOverrated": "string or null",
    "mostUnderrated": "string or null"
  } | null
}

Rules:
- Only extract traits that are clearly evidenced in THIS specific message
- confidence 0.3-0.5 for hints, 0.6-0.8 for clear statements, 0.9+ for explicit declarations
- triggeringQuote must be exact text from the user message, max 80 chars
- Return empty traits array if no new trait is evidenced
- Never invent traits. No trait = {"traits": [], "biasUpdate": null}`

interface ExtractionResult {
  traits: Array<{
    trait: string
    confidence: number
    triggeringQuote: string
  }>
  biasUpdate: {
    favouriteTeam: string | null
    mostOverrated: string | null
    mostUnderrated: string | null
  } | null
}

function parseExtractionResult(raw: string): ExtractionResult | null {
  try {
    // Strip any accidental markdown fences
    const cleaned = raw.replace(/```json|```/g, '').trim()
    const parsed  = JSON.parse(cleaned) as unknown
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'traits' in parsed &&
      Array.isArray((parsed as ExtractionResult).traits)
    ) {
      return parsed as ExtractionResult
    }
    return null
  } catch {
    return null
  }
}

/**
 * Extract traits from a conversation turn.
 * Fire-and-forget — call without awaiting.
 * Mutates memoryStore + saves to MemWal in background.
 */
export function extractTraitsAsync(
  userMessage: string,
  agentResponse: string,
  walletAddress: string
): void {
  const prompt = `USER MESSAGE:\n${userMessage}\n\nASSISTANT RESPONSE:\n${agentResponse}`

  void (async () => {
    try {
      const raw = await sendOnce(EXTRACTION_SYSTEM_PROMPT, prompt)
      if (!raw) return

      const result = parseExtractionResult(raw)
      if (!result || result.traits.length === 0) return

      /* Get current personality from store */
      const currentPersonality = useMemoryStore.getState().personality
      if (!currentPersonality) return

      /* Merge each new trait signal */
      let updated: FanPersonality = currentPersonality
      const sessionCount = useUserStore.getState().sessionCount

      for (const t of result.traits) {
        const signal: TraitSignal = {
          trait: t.trait,
          confidence: Math.min(1.0, Math.max(0.0, t.confidence)),
          evidenceCount: 1,
          lastSeenAt: Date.now(),
          exampleQuote: t.triggeringQuote,
        }
        updated = mergeTraitSignal(updated, signal, sessionCount)
      }

      /* Apply bias updates if present */
      if (result.biasUpdate) {
        updated = {
          ...updated,
          biases: {
            favouriteTeam:
              result.biasUpdate.favouriteTeam ?? updated.biases.favouriteTeam,
            mostOverrated:
              result.biasUpdate.mostOverrated ?? updated.biases.mostOverrated,
            mostUnderrated:
              result.biasUpdate.mostUnderrated ?? updated.biases.mostUnderrated,
          },
          updatedAt: Date.now(),
        }
      }

      /* Update store */
      const store = useMemoryStore.getState()
      store.setPersonality(updated)
      useUserStore.getState().setTraitSignalCount(updated.traits.length)

      /* Append timeline events */
      for (const t of result.traits) {
        store.appendTraitEvent({
          id: crypto.randomUUID(),
          type: 'trait_extracted',
          timestamp: Date.now(),
          triggeringQuote: t.triggeringQuote,
          traitExtracted: t.trait,
          confidenceDelta: t.confidence,
          mode: 'twin',
        })
      }

      /* Persist to MemWal (non-blocking) */
      void saveTraitSnapshot(walletAddress, updated)
    } catch (err) {
      console.warn('[TraitExtractor] failed silently:', err)
    }
  })()
}
