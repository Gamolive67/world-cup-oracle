/* ============================================================
   LAYER 4 — PUBLIC FAN TWIN CARD
   Stores the PublicTwinCard as a raw Walrus blob (publicly readable,
   no auth required). The blobId is the shareable identifier for /twin/:blobId.

   Architecture (per spec rule 3):
   - Write: POST /v1/store to VITE_WALRUS_PUBLISHER_URL (raw blob upload)
   - Read:  GET  /v1/{blobId} from VITE_WALRUS_AGGREGATOR_URL (public, no auth)
   - blobId mapping: saved to MemWal so we can look up latest card by wallet
   ============================================================ */

import { getClient, appNamespace, isReady } from './memwal-client'
import type { PublicTwinCard, FanPersonality, PredictionEntry, AccuracyStats } from '@/types/memory.types'
import { fallbackRemember, fallbackRecall } from './fallback-storage'

/* ── Env ── */
const PUBLISHER_URL  = import.meta.env.VITE_WALRUS_PUBLISHER_URL  as string ?? 'https://publisher.walrus.xyz'
const AGGREGATOR_URL = import.meta.env.VITE_WALRUS_AGGREGATOR_URL as string ?? 'https://aggregator.walrus.xyz'

/* ── Walrus HTTP API ── */

/**
 * Upload a JSON blob to Walrus.
 * Returns the blobId on success — this IS the shareable identifier.
 * Walrus docs: POST /v1/store with raw body + Content-Type: application/json
 */
async function uploadToWalrus(json: string): Promise<string> {
  const res = await fetch(`${PUBLISHER_URL}/v1/store`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: json,
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(`Walrus upload failed (${res.status}): ${errText}`)
  }

  const data = await res.json() as unknown

  // Walrus response: { newlyCreated: { blobObject: { blobId: string } } }
  // or { alreadyCertified: { blobId: string } }
  if (
    data !== null &&
    typeof data === 'object' &&
    'newlyCreated' in data &&
    (data as Record<string, unknown>).newlyCreated !== null
  ) {
    const nc = (data as Record<string, { blobObject: { blobId: string } }>).newlyCreated
    if (!nc) throw new Error('Walrus upload: newlyCreated is null')
    return nc.blobObject.blobId
  }

  if (
    data !== null &&
    typeof data === 'object' &&
    'alreadyCertified' in data
  ) {
    const ac = (data as Record<string, { blobId: string }>).alreadyCertified
    if (!ac) throw new Error('Walrus upload: alreadyCertified is null')
    return ac.blobId
  }

  throw new Error(`Walrus upload: unexpected response shape: ${JSON.stringify(data)}`)
}

/**
 * Read a public blob from Walrus aggregator.
 * No auth required — blobId is sufficient.
 */
async function readFromWalrus(blobId: string): Promise<string> {
  const res = await fetch(`${AGGREGATOR_URL}/v1/${blobId}`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  })

  if (!res.ok) {
    throw new Error(`Walrus read failed (${res.status}) for blob ${blobId}`)
  }

  return res.text()
}

/* ── MemWal blobId mapping ── */

const BLOB_MAPPING_PREFIX = 'PUBLIC_TWIN_BLOB_ID:'

function blobMappingText(walletAddress: string, blobId: string): string {
  return `${BLOB_MAPPING_PREFIX}${walletAddress}:${blobId}`
}

async function saveBlobIdMapping(walletAddress: string, blobId: string): Promise<void> {
  const text = blobMappingText(walletAddress, blobId)
  const namespace = appNamespace(walletAddress)

  if (isReady()) {
    const client = getClient()!
    try {
      void client.remember(text, namespace)
      return
    } catch { /* fall through */ }
  }

  fallbackRemember(text, namespace)
}

/* ── Public API ── */

/**
 * Pure function — assembles a PublicTwinCard from Layer 2 + Layer 3 data.
 * No side effects, no network calls.
 */
export function generatePublicTwin(
  personality: FanPersonality,
  predictions: PredictionEntry[],
  accuracyStats: AccuracyStats,
  existingBlobId?: string
): PublicTwinCard {
  const recentPredictions = predictions
    .filter((p) => p.outcome !== 'pending')
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)

  return {
    blobId: existingBlobId ?? '',      // filled in after upload
    walletAddress: personality.walletAddress,
    personality,
    recentPredictions,
    accuracyStats,
    generatedAt: Date.now(),
    version: 1,
  }
}

/**
 * Save a PublicTwinCard to Walrus.
 * 1. Serialize to JSON
 * 2. Upload to Walrus → get blobId
 * 3. Save blobId→wallet mapping to MemWal
 * 4. Return blobId (the shareable link suffix: /twin/{blobId})
 */
export async function savePublicTwin(card: PublicTwinCard): Promise<string> {
  const json = JSON.stringify({ ...card, blobId: '' })   // blobId filled after upload

  let blobId: string
  try {
    blobId = await uploadToWalrus(json)
  } catch (err) {
    throw new Error(
      `[Layer4] Failed to upload Fan Twin card to Walrus: ${err instanceof Error ? err.message : String(err)}`
    )
  }

  // Save the blobId→wallet mapping so we can look it up later
  await saveBlobIdMapping(card.walletAddress, blobId)

  return blobId
}

/**
 * Read a PublicTwinCard from Walrus by blobId.
 * No auth required — safe to call from PublicTwinPage without a wallet.
 */
export async function getPublicTwin(blobId: string): Promise<PublicTwinCard | null> {
  try {
    const raw = await readFromWalrus(blobId)
    const parsed = JSON.parse(raw) as unknown

    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'walletAddress' in parsed &&
      'personality' in parsed
    ) {
      return { ...(parsed as PublicTwinCard), blobId }
    }
    return null
  } catch (err) {
    console.warn('[Layer4] getPublicTwin failed', blobId, err)
    return null
  }
}

/**
 * Look up the latest blobId for a wallet address via MemWal recall.
 * Returns null if not found.
 */
export async function getLatestBlobId(walletAddress: string): Promise<string | null> {
  const namespace = appNamespace(walletAddress)
  const query = `public twin blob id for wallet ${walletAddress}`

  let results: Array<{ text: string }>

  if (isReady()) {
    const client = getClient()!
    try {
      const recalled = await client.recall({ query, limit: 5, namespace })
      results = recalled.results
    } catch {
      results = fallbackRecall(query, namespace, 5)
    }
  } else {
    results = fallbackRecall(query, namespace, 5)
  }

  // Scan results for the blob mapping pattern
  for (const r of results) {
    if (r.text.startsWith(BLOB_MAPPING_PREFIX)) {
      // Format: PUBLIC_TWIN_BLOB_ID:{walletAddress}:{blobId}
      const parts = r.text.slice(BLOB_MAPPING_PREFIX.length).split(':')
      // blobId is everything after the wallet address
      if (parts.length >= 2) {
        const walletPart = parts[0] ?? ''
        const blobPart   = parts.slice(1).join(':')
        if (
          walletPart === walletAddress ||
          walletAddress.endsWith(walletPart)
        ) {
          return blobPart
        }
        // If wallet didn't match exactly, return the last segment as blobId
        if (blobPart) return blobPart
      }
    }
  }

  return null
}

/**
 * Get the shareable public URL for a wallet's Fan Twin card.
 */
export function getTwinShareUrl(blobId: string): string {
  const appUrl = import.meta.env.VITE_APP_URL as string ?? ''
  return `${appUrl}/twin/${blobId}`
}
