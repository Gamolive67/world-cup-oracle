/* ============================================================
   ROAST PANEL — Phase 6 complete
   6.3:
   - "Hall of Shame": top 3 receipts with match + date + outcome
   - Intensity badge: green Gentle / amber Pointed / red Brutal
   - Pull quote: single most embarrassing memory, displayed large
   - "Build more history to unlock full Roast Mode" when < 3 sessions
   6.5:
   - Session count always visible, explains why roast is gentle/brutal
   ============================================================ */

import type { RoastBundle } from '@/types/memory.types'
import { formatDate, sessionCountToRoastIntensity } from '@/utils/formatters'
import { MIN_SESSIONS_FOR_ROAST } from '@/utils/constants'

interface RoastPanelProps {
  sessionCount: number
  roastBundle: RoastBundle | null
  isLoading?: boolean
}

/* ── Intensity badge ── */
function IntensityBadge({ intensity, sessionCount }: { intensity: 'gentle' | 'pointed' | 'brutal'; sessionCount: number }) {
  const LABELS: Record<typeof intensity, string> = {
    gentle: 'Gentle',
    pointed: 'Pointed',
    brutal: 'Brutal',
  }
  return (
    <div className="rp-intensity" data-level={intensity}>
      <span className="rp-intensity__dot" aria-hidden="true" />
      <span className="rp-intensity__label">{LABELS[intensity]}</span>
      <span className="rp-intensity__sessions" data-numeric>session {sessionCount}</span>
    </div>
  )
}

/* ── Loading skeleton ── */
function RoastSkeleton({ sessionCount, intensity }: { sessionCount: number; intensity: 'gentle' | 'pointed' | 'brutal' }) {
  return (
    <div className="rp">
      <IntensityBadge intensity={intensity} sessionCount={sessionCount} />
      <div className="skeleton skeleton--heading" style={{ marginTop: 8 }} />
      <div className="skeleton skeleton--text" />
      <div className="skeleton skeleton--text-short" />
    </div>
  )
}

/* ── Main panel ── */
export function RoastPanel({ sessionCount, roastBundle, isLoading = false }: RoastPanelProps) {
  const intensity = roastBundle?.roastIntensity ?? sessionCountToRoastIntensity(sessionCount)

  if (isLoading) {
    return (
      <>
        <RoastSkeleton sessionCount={sessionCount} intensity={intensity} />
        <style>{styles}</style>
      </>
    )
  }

  const hasReceipts = !!roastBundle && roastBundle.worst.length > 0
  const topThree = roastBundle?.worst.slice(0, 3) ?? []
  const pullQuote = topThree[0]

  return (
    <div className="rp">
      {/* Intensity badge — always visible (6.5: explains why early roasts are gentle) */}
      <IntensityBadge intensity={intensity} sessionCount={sessionCount} />

      {/* Not enough material yet (6.5: sessions 1-3) */}
      {!hasReceipts && sessionCount < MIN_SESSIONS_FOR_ROAST && (
        <div className="rp__locked">
          <span className="rp__locked-icon" aria-hidden="true">◈</span>
          <p className="rp__locked-text">Not enough material yet. Keep chatting.</p>
          <p className="rp__locked-hint">
            Build more history to unlock full Roast Mode — receipts, contradictions,
            and the occasional meltdown all get logged as you go.
          </p>
        </div>
      )}

      {/* Sessions >= 3 but genuinely no receipts yet */}
      {!hasReceipts && sessionCount >= MIN_SESSIONS_FOR_ROAST && (
        <div className="rp__locked">
          <span className="rp__locked-icon" aria-hidden="true">◈</span>
          <p className="rp__locked-text">No wrong calls on record. Yet.</p>
          <p className="rp__locked-hint">
            Make some predictions in Oracle mode — the Hall of Shame fills in
            as soon as one of them ages badly.
          </p>
        </div>
      )}

      {/* Pull quote — single most embarrassing memory, displayed large */}
      {pullQuote && (
        <div className="rp__pull">
          <span className="rp__pull-label">MOST EMBARRASSING</span>
          <blockquote className="rp__pull-quote">"{pullQuote.quote}"</blockquote>
          <div className="rp__pull-meta">
            <span>{pullQuote.matchLabel}</span>
            <span className="rp__pull-dot" aria-hidden="true">·</span>
            <span>{formatDate(pullQuote.matchDate)}</span>
          </div>
          <div className="rp__pull-outcome">{pullQuote.actualResult}</div>
        </div>
      )}

      {/* Hall of Shame — top 3 with match + date + outcome */}
      {topThree.length > 0 && (
        <div className="rp__shame">
          <span className="rp__shame-label">HALL OF SHAME</span>
          {topThree.map((r, i) => (
            <div key={i} className="rp__receipt">
              <div className="rp__receipt-header">
                <span className="rp__receipt-match">{r.matchLabel}</span>
                <span className="rp__receipt-date">{formatDate(r.matchDate)}</span>
              </div>
              <blockquote className="rp__receipt-quote">"{r.quote}"</blockquote>
              <span className="rp__receipt-result">{r.actualResult}</span>
            </div>
          ))}
        </div>
      )}

      {/* Contradictions + meltdowns — only at pointed/brutal */}
      {roastBundle && roastBundle.contradictions.length > 0 && (
        <div className="rp__extra">
          <span className="rp__extra-label">🔄 CONTRADICTIONS</span>
          {roastBundle.contradictions.map((c, i) => (
            <div key={i} className="rp__extra-item">
              <span className="rp__extra-team">{c.team}</span>
              <span className="rp__extra-text">"{c.firstStatement}" → "{c.laterStatement}"</span>
            </div>
          ))}
        </div>
      )}

      {roastBundle && roastBundle.emotionalSpikes.length > 0 && (
        <div className="rp__extra">
          <span className="rp__extra-label">😱 MELTDOWNS</span>
          {roastBundle.emotionalSpikes.slice(0, 2).map((s, i) => (
            <div key={i} className="rp__extra-item">
              <span className="rp__extra-text">"{s}"</span>
            </div>
          ))}
        </div>
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .rp {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  /* ── Intensity badge ── */
  .rp-intensity {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    width: fit-content;
  }

  .rp-intensity__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .rp-intensity__label {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .rp-intensity__sessions {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    padding-left: var(--space-2);
    border-left: 1px solid var(--border);
  }

  .rp-intensity[data-level="gentle"]  .rp-intensity__dot   { background: var(--status-correct); }
  .rp-intensity[data-level="gentle"]  .rp-intensity__label { color: var(--status-correct); }
  .rp-intensity[data-level="pointed"] .rp-intensity__dot   { background: var(--status-amber); }
  .rp-intensity[data-level="pointed"] .rp-intensity__label { color: var(--status-amber); }
  .rp-intensity[data-level="brutal"]  .rp-intensity__dot   { background: var(--status-wrong); }
  .rp-intensity[data-level="brutal"]  .rp-intensity__label { color: var(--status-wrong); }

  /* ── Locked / empty states ── */
  .rp__locked {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    text-align: center;
    padding: var(--space-3) var(--space-2);
  }

  .rp__locked-icon { font-size: 18px; color: var(--text-tertiary); }
  .rp__locked-text { font-size: 12px; color: var(--text-primary); font-weight: 500; margin: 0; }
  .rp__locked-hint { font-size: 11px; color: var(--text-tertiary); line-height: 1.5; margin: 0; }

  /* ── Pull quote ── */
  .rp__pull {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3);
    background: rgba(216,90,48,0.08);
    border: 1px solid var(--mode-roast);
    border-radius: var(--radius-md);
  }

  .rp__pull-label {
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--mode-roast-text);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .rp__pull-quote {
    font-size: 15px;
    font-weight: 600;
    font-style: italic;
    color: var(--text-primary);
    line-height: 1.4;
    margin: 0;
  }

  .rp__pull-meta {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    font-size: 11px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
  }

  .rp__pull-dot { opacity: 0.5; }

  .rp__pull-outcome {
    font-size: 12px;
    color: var(--accent-text);
    font-weight: 500;
  }

  /* ── Hall of Shame ── */
  .rp__shame { display: flex; flex-direction: column; gap: var(--space-2); }
  .rp__shame-label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--mode-roast-text);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .rp__receipt {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: var(--space-2);
    background: rgba(216,90,48,0.06);
    border-left: 2px solid var(--mode-roast);
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }

  .rp__receipt-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .rp__receipt-match {
    font-size: 10px;
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .rp__receipt-date {
    font-size: 10px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    flex-shrink: 0;
  }

  .rp__receipt-quote {
    font-size: 11px;
    color: var(--mode-roast-text);
    font-style: italic;
    margin: 0;
    line-height: 1.4;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .rp__receipt-result {
    font-size: 10px;
    color: var(--text-secondary);
    font-family: var(--font-mono);
  }

  /* ── Contradictions / meltdowns ── */
  .rp__extra {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding-top: var(--space-2);
    border-top: 1px solid var(--border);
  }

  .rp__extra-label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .rp__extra-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .rp__extra-team {
    font-size: 10px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
  }

  .rp__extra-text {
    font-size: 11px;
    color: var(--text-secondary);
    font-style: italic;
    line-height: 1.4;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
`

export default RoastPanel
