/* ============================================================
   FAN TWIN PANEL — sidebar
   Spec 5.5:
   - Live TwinCard preview (compact variant)
   - "Refresh Twin" button → refreshTwinNow() (Phase 5 pipeline)
   - Share button shortcut (ShareButton)
   - Locked state when < TWIN_MIN_SESSIONS
   ============================================================ */

import { useState, useCallback } from 'react'
import { useMemoryStore } from '@/stores/memoryStore'
import { useUserStore } from '@/stores/userStore'
import { refreshTwinNow } from '@/hooks/useTwinPipeline'
import { TWIN_MIN_SESSIONS } from '@/utils/constants'
import { Button } from '@/components/common/Button'
import { ShareButton } from '@/components/common/ShareButton'
import { TwinCard } from '@/components/twin/TwinCard'
import { getTwinShareUrl } from '@/lib/memory/layer4-public'

interface FanTwinPanelProps {
  walletAddress: string
  sessionCount: number
}

/**
 * Resolve a shareable absolute URL for a Fan Twin blob.
 * getTwinShareUrl() returns `${VITE_APP_URL}/twin/{blobId}` — if VITE_APP_URL
 * is unset (common in dev, before Walrus Sites deploy), this is just
 * `/twin/{blobId}`, a relative path that's truthy but useless for clipboard
 * copy or X share intents. Detect that case and build from the current origin.
 */
function resolveShareUrl(blobId: string): string {
  const configured = getTwinShareUrl(blobId)
  if (configured.startsWith('http://') || configured.startsWith('https://')) {
    return configured
  }
  if (typeof window === 'undefined') return configured
  return `${window.location.origin}/twin/${blobId}`
}

export function FanTwinPanel({ walletAddress, sessionCount }: FanTwinPanelProps) {
  const personality    = useMemoryStore((s) => s.personality)
  const predictions    = useMemoryStore((s) => s.predictions)
  const accuracyStats  = useMemoryStore((s) => s.accuracyStats)
  const publicTwinBlobId = useUserStore((s) => s.publicTwinBlobId)

  const [refreshing, setRefreshing] = useState(false)
  const [error, setError]           = useState<string | null>(null)

  const canGenerate = sessionCount >= TWIN_MIN_SESSIONS && personality !== null

  /* "Refresh Twin" — runs the full Phase 5 pipeline on demand */
  const handleRefresh = useCallback(async () => {
    if (!canGenerate || refreshing || !walletAddress) return
    setRefreshing(true)
    setError(null)

    try {
      const blobId = await refreshTwinNow(walletAddress)
      if (!blobId) {
        setError('Refresh already in progress')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refresh failed')
    } finally {
      setRefreshing(false)
    }
  }, [canGenerate, refreshing, walletAddress])

  /* ── Locked state — not enough sessions yet ── */
  if (!canGenerate) {
    return (
      <div className="ftp ftp--locked">
        <span className="ftp__lock-icon" aria-hidden="true">⬡</span>
        <p className="ftp__lock-text">
          {TWIN_MIN_SESSIONS - sessionCount} more session{TWIN_MIN_SESSIONS - sessionCount !== 1 ? 's' : ''} to unlock Fan Twin card
        </p>
        <style>{styles}</style>
      </div>
    )
  }

  const shareUrl = publicTwinBlobId
    ? resolveShareUrl(publicTwinBlobId)
    : null

  return (
    <div className="ftp">
      {/* Live compact preview */}
      {personality && (
        <TwinCard
          personality={personality}
          predictions={predictions}
          accuracyStats={accuracyStats}
          compact
        />
      )}

      {/* Refresh */}
      <Button
        variant="secondary"
        size="sm"
        onClick={handleRefresh}
        loading={refreshing}
        fullWidth
      >
        {refreshing ? 'Publishing to Walrus...' : publicTwinBlobId ? 'Refresh Twin' : 'Generate Twin Card'}
      </Button>

      {/* Share — only once a blobId exists */}
      {shareUrl && personality && (
        <ShareButton url={shareUrl} personalityName={personality.displayName} compact />
      )}

      {error && <p className="ftp__error">{error}</p>}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .ftp { display: flex; flex-direction: column; gap: var(--space-3); }

  .ftp--locked {
    align-items: center;
    text-align: center;
    padding: var(--space-3) 0;
  }

  .ftp__lock-icon { font-size: 20px; color: var(--text-tertiary); }
  .ftp__lock-text { font-size: 11px; color: var(--text-tertiary); margin: 0; line-height: 1.5; }

  .ftp__error { font-size: 11px; color: var(--status-wrong); margin: 0; }
`

export default FanTwinPanel
