/* ============================================================
   ORACLE PANEL — Phase 4 complete
   - Pre-fetch lifecycle owned by useOracle (called from useChat)
   - Confidence meter: conic-gradient arc via --pct CSS variable
     <40% = --text-tertiary, 40-70% = --accent-text, >70% = --accent
   - Expandable "Why?" section showing recalled memories
   - Comparison card: "I called it." / "You surprised me."
   ============================================================ */

import { useState } from 'react'
import type { OraclePrediction, OracleComparison } from '@/types/prediction.types'
import type { MatchFixture } from '@/types/prediction.types'
import { confidenceLabel, confidenceLevel } from '@/utils/formatters'

interface OraclePanelProps {
  prediction: OraclePrediction | null
  currentMatch: MatchFixture | null
  sessionCount: number
  isPredicting?: boolean
  predictionError?: string | null
  comparison?: OracleComparison | null
}

/* ── Confidence meter sub-component ── */
function ConfidenceMeter({ confidence, isInsufficient }: { confidence: number; isInsufficient: boolean }) {
  const level = isInsufficient ? 'low' : confidenceLevel(confidence)
  const pct   = isInsufficient ? 0 : Math.round(confidence * 100)

  return (
    <div
      className="confidence-meter"
      data-level={level}
      style={{ '--pct': isInsufficient ? 0 : confidence } as React.CSSProperties}
      aria-label={`Confidence: ${pct}%`}
      role="img"
    >
      <span className="confidence-meter__label">{pct}%</span>
    </div>
  )
}

/* ── Loading skeleton ── */
function PredictionSkeleton() {
  return (
    <div className="op">
      <div className="op__header">
        <span className="op__eyebrow">CONSULTING THE ORACLE...</span>
        <div className="op__skeleton-meter skeleton" aria-hidden="true" />
      </div>
      <div className="skeleton skeleton--text" />
      <div className="skeleton skeleton--text-short" />
      <style>{styles}</style>
    </div>
  )
}

/* ── Comparison card ── */
function ComparisonCard({ comparison }: { comparison: OracleComparison }) {
  return (
    <div className={`op-compare ${comparison.matched ? 'op-compare--hit' : 'op-compare--miss'}`}>
      <div className="op-compare__header">
        <span className="op-compare__icon" aria-hidden="true">
          {comparison.matched ? '✓' : '✗'}
        </span>
        <span className="op-compare__verdict">{comparison.message}</span>
      </div>
      <div className="op-compare__detail">
        <span className="op-compare__label">Oracle said</span>
        <span className="op-compare__value">"{comparison.oraclePrediction.predictedOutcome}"</span>
      </div>
      <div className="op-compare__detail">
        <span className="op-compare__label">You picked</span>
        <span className="op-compare__value">{comparison.userPrediction}</span>
      </div>
    </div>
  )
}

/* ── Main panel ── */
export function OraclePanel({
  prediction,
  currentMatch,
  sessionCount,
  isPredicting = false,
  predictionError = null,
  comparison = null,
}: OraclePanelProps) {
  const [showWhy, setShowWhy] = useState(false)

  /* ── No match selected ── */
  if (!currentMatch) {
    return (
      <div className="op op--empty">
        <span className="op__icon" aria-hidden="true">◎</span>
        <p className="op__hint">Select a fixture to activate Oracle mode</p>
        <style>{styles}</style>
      </div>
    )
  }

  /* ── Loading ── */
  if (isPredicting) {
    return <PredictionSkeleton />
  }

  /* ── Error ── */
  if (predictionError && !prediction) {
    return (
      <div className="op op--error">
        <span className="op__icon" aria-hidden="true">⚠</span>
        <p className="op__hint">{predictionError}</p>
        <style>{styles}</style>
      </div>
    )
  }

  /* ── No prediction yet (shouldn't normally happen once fetched) ── */
  if (!prediction) {
    return (
      <div className="op op--waiting">
        <div className="op__match">
          {currentMatch.homeFlag} {currentMatch.homeTeam} vs {currentMatch.awayTeam} {currentMatch.awayFlag}
        </div>
        <p className="op__hint">
          {sessionCount < 5
            ? `${5 - sessionCount} more session${5 - sessionCount !== 1 ? 's' : ''} before I can predict you`
            : 'Send a message — I\'ll predict your take'}
        </p>
        <style>{styles}</style>
      </div>
    )
  }

  const isInsufficient =
    prediction.predictedOutcome === 'INSUFFICIENT_DATA' ||
    prediction.predictedOutcome === 'CONNECTION_ERROR'

  const hasMemories = prediction.relevantMemories.length > 0

  return (
    <div className="op">
      <div className="op__header">
        <span className="op__eyebrow">MY PREDICTION FOR YOU</span>
        <ConfidenceMeter confidence={prediction.confidence} isInsufficient={isInsufficient} />
      </div>

      {isInsufficient ? (
        <p className="op__outcome op__outcome--empty">
          {prediction.predictedOutcome === 'CONNECTION_ERROR'
            ? 'Connection error — try again'
            : 'Insufficient data'}
        </p>
      ) : (
        <>
          <p className="op__outcome">"{prediction.predictedOutcome}"</p>
          <p className="op__confidence-label">{confidenceLabel(prediction.confidence)}</p>
        </>
      )}

      <div className="op__match">
        {currentMatch.homeFlag} {currentMatch.homeTeam} <span className="op__vs">vs</span> {currentMatch.awayTeam} {currentMatch.awayFlag}
      </div>

      {/* Expandable "Why?" section */}
      {!isInsufficient && hasMemories && (
        <div className="op__why">
          <button
            className="op__why-toggle"
            onClick={() => setShowWhy((v) => !v)}
            aria-expanded={showWhy}
          >
            <span className="op__why-chevron" aria-hidden="true">{showWhy ? '▾' : '▸'}</span>
            Why?
          </button>
          {showWhy && (
            <ul className="op__memories">
              {prediction.relevantMemories.slice(0, 3).map((mem, i) => (
                <li key={i} className="op__memory">
                  {mem.length > 120 ? mem.slice(0, 120) + '…' : mem}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Comparison card — appears after user submits their pick */}
      {comparison && <ComparisonCard comparison={comparison} />}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .op {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    background: rgba(46,125,50,0.06);
    border: 1px solid var(--mode-oracle);
    border-radius: var(--radius-md);
  }

  .op--empty, .op--waiting, .op--error {
    background: var(--bg-raised);
    border-color: var(--border);
    align-items: center;
    text-align: center;
    padding: var(--space-4);
  }

  .op--error { border-color: var(--status-amber); }

  .op__icon { font-size: 20px; color: var(--text-tertiary); }

  .op__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .op__eyebrow {
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--mode-oracle-text);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .op__skeleton-meter {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .op__outcome {
    font-size: 13px;
    color: var(--text-primary);
    font-style: italic;
    margin: 0;
    line-height: 1.4;
  }

  .op__outcome--empty {
    color: var(--text-tertiary);
    font-style: normal;
  }

  .op__confidence-label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--accent-text);
    margin: 0;
  }

  .op__hint {
    font-size: 11px;
    color: var(--text-tertiary);
    text-align: center;
    margin: 0;
    line-height: 1.5;
  }

  .op__match {
    font-size: 11px;
    color: var(--text-secondary);
    font-family: var(--font-mono);
    margin: 0;
  }

  .op__vs { color: var(--text-tertiary); }

  /* ── Why section ── */
  .op__why {
    border-top: 1px solid var(--border);
    padding-top: var(--space-2);
    margin-top: 2px;
  }

  .op__why-toggle {
    display: flex;
    align-items: center;
    gap: 4px;
    background: none;
    border: none;
    color: var(--text-tertiary);
    font-size: 11px;
    font-family: var(--font-mono);
    cursor: pointer;
    padding: 0;
    transition: color var(--transition-fast);
  }

  .op__why-toggle:hover { color: var(--accent-text); }

  .op__why-chevron {
    font-size: 9px;
    width: 10px;
    display: inline-block;
  }

  .op__memories {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .op__memory {
    font-size: 11px;
    color: var(--text-secondary);
    font-style: italic;
    line-height: 1.5;
    padding-left: var(--space-2);
    border-left: 2px solid var(--border-strong);
  }

  /* ── Comparison card ── */
  .op-compare {
    margin-top: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    border: 1px solid;
    animation: op-compare-in 300ms ease;
  }

  @keyframes op-compare-in {
    from { opacity: 0; transform: translateY(-4px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .op-compare--hit {
    background: rgba(46,125,50,0.1);
    border-color: var(--status-correct);
  }

  .op-compare--miss {
    background: rgba(198,40,40,0.08);
    border-color: var(--status-wrong);
  }

  .op-compare__header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .op-compare__icon {
    font-size: 14px;
    font-weight: 700;
  }

  .op-compare--hit .op-compare__icon { color: var(--status-correct); }
  .op-compare--miss .op-compare__icon { color: var(--status-wrong); }

  .op-compare__verdict {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .op-compare__detail {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .op-compare__label {
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .op-compare__value {
    font-size: 11px;
    color: var(--text-secondary);
    font-style: italic;
  }
`

export default OraclePanel
