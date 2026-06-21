import { useUserStore } from '@/stores/userStore'

/* ============================================================
   MEMORY STATS BAR
   The demo-critical component. Shows live memory depth,
   session count, and trait signal count.
   Wired to userStore — shows 0s until Phase 2 populates.
   Position: top of AppShell, below header.
   ============================================================ */

export function MemoryStatsBar() {
  const {
    isConnected,
    sessionCount,
    traitSignalCount,
    memoryDepthPct,
    daysSinceFirst,
    walletAddress,
  } = useUserStore()

  // Not connected — show ghost bar
  if (!isConnected) {
    return (
      <div className="msb msb--disconnected" role="status" aria-label="Memory stats">
        <span className="msb__item msb__item--ghost">
          CONNECT WALLET TO BUILD MEMORY
        </span>
        <style>{styles}</style>
      </div>
    )
  }

  return (
    <div className="msb" role="status" aria-label="Memory stats">
      {/* Memory depth */}
      <div className="msb__item">
        <span className="msb__label">MEMORY DEPTH</span>
        <div className="memory-bar">
          <div
            className="memory-bar__fill"
            style={{ width: `${memoryDepthPct}%` }}
            role="progressbar"
            aria-valuenow={memoryDepthPct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <span className="msb__value" data-numeric>
          {memoryDepthPct}%
        </span>
      </div>

      <span className="msb__divider" aria-hidden="true" />

      {/* Sessions */}
      <div className="msb__item">
        <span className="msb__label">SESSIONS</span>
        <span className="msb__value" data-numeric>{sessionCount}</span>
      </div>

      <span className="msb__divider" aria-hidden="true" />

      {/* Traits */}
      <div className="msb__item">
        <span className="msb__label">TRAITS FOUND</span>
        <span className="msb__value msb__value--accent" data-numeric>
          {traitSignalCount}
        </span>
      </div>

      {/* Days since first session — only show if has history */}
      {daysSinceFirst !== null && daysSinceFirst > 0 && (
        <>
          <span className="msb__divider" aria-hidden="true" />
          <div className="msb__item">
            <span className="msb__label">DAYS TRACKED</span>
            <span className="msb__value" data-numeric>{daysSinceFirst}</span>
          </div>
        </>
      )}

      {/* Wallet address — trailing, tertiary */}
      <div className="msb__address" title={walletAddress}>
        {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
      </div>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .msb {
    width: 100%;
    height: 32px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: 0 var(--space-4);
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    flex-shrink: 0;
  }

  .msb::-webkit-scrollbar { display: none; }

  .msb--disconnected {
    justify-content: center;
  }

  .msb__item {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .msb__label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .msb__value {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }

  .msb__value--accent {
    color: var(--accent-text);
  }

  .msb__item--ghost {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .msb__divider {
    width: 1px;
    height: 16px;
    background: var(--border);
    flex-shrink: 0;
  }

  .msb__address {
    margin-left: auto;
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    flex-shrink: 0;
  }
`

export default MemoryStatsBar
