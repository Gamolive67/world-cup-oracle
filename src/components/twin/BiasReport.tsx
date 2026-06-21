/* ============================================================
   BIAS REPORT — Spec 7.3
   CSS-only bars, no library. Accessible from TwinCard.
   ============================================================ */

import { useState } from 'react'
import type { FanPersonality, AccuracyStats, PredictionEntry } from '@/types/memory.types'

interface BiasReportProps {
  personality: FanPersonality
  accuracyStats: AccuracyStats | null
  predictions: PredictionEntry[]
}

/* ── Pure derivation functions ── */

function deriveMostOverrated(predictions: PredictionEntry[]): string | null {
  const counts: Record<string, number> = {}
  for (const p of predictions) {
    if (p.outcome !== 'wrong') continue
    const m = p.userPick.match(/([A-Z][a-zA-Z\s]+?)(?:\s+(?:to win|will|beat))/i)
    const t = m?.[1]?.trim()
    if (t) counts[t] = (counts[t] ?? 0) + 1
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  return sorted[0]?.[0] ?? null
}

function deriveMostUnderrated(predictions: PredictionEntry[], biases: FanPersonality['biases']): string | null {
  const counts: Record<string, number> = {}
  for (const p of predictions) {
    if (p.outcome !== 'correct') continue
    const lower = p.userPick.toLowerCase()
    if (lower.includes('upset') || lower.includes('surprise') || lower.includes('underdog')) {
      const m = p.userPick.match(/([A-Z][a-zA-Z]+)/)
      const t = m?.[1]
      if (t) counts[t] = (counts[t] ?? 0) + 1
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  return sorted[0]?.[0] ?? biases.mostUnderrated ?? null
}

function deriveVolatility(predictions: PredictionEntry[]): number {
  if (predictions.length < 4) return 0
  const correct = new Set<string>()
  const wrong   = new Set<string>()
  for (const p of predictions) {
    const m = p.userPick.match(/([A-Z][a-zA-Z]+)/)
    const t = m?.[1]
    if (!t) continue
    if (p.outcome === 'correct') correct.add(t)
    if (p.outcome === 'wrong')   wrong.add(t)
  }
  const overlap = [...correct].filter((t) => wrong.has(t)).length
  return Math.min(1.0, overlap / Math.max(correct.size, wrong.size, 1))
}

/* ── CSS bar ── */
function Bar({ pct, color = 'var(--accent-text)' }: { pct: number; color?: string }) {
  return (
    <div className="br-bar">
      <div className="br-bar__fill" style={{ width: `${Math.round(pct)}%`, background: color }} />
    </div>
  )
}

/* ── Main ── */
export function BiasReport({ personality, accuracyStats, predictions }: BiasReportProps) {
  const [open, setOpen] = useState(false)

  const mostOverrated  = deriveMostOverrated(predictions) ?? personality.biases.mostOverrated ?? '—'
  const mostUnderrated = deriveMostUnderrated(predictions, personality.biases) ?? '—'
  const volatility     = deriveVolatility(predictions)

  const gTotal = accuracyStats?.byStage.group.total ?? 0
  const gCorr  = accuracyStats?.byStage.group.correct ?? 0
  const kTotal = accuracyStats?.byStage.knockout.total ?? 0
  const kCorr  = accuracyStats?.byStage.knockout.correct ?? 0
  const gPct   = gTotal > 0 ? (gCorr / gTotal) * 100 : 0
  const kPct   = kTotal > 0 ? (kCorr / kTotal) * 100 : 0

  return (
    <div className="br">
      <button className="br__toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="br__toggle-label">View Bias Report</span>
        <span className="br__toggle-chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>

      {open && (
        <div className="br__body" role="region" aria-label="Bias report">
          {/* Team biases */}
          <div className="br__section">
            <span className="br__section-label">TEAM BIASES</span>
            <div className="br__row"><span className="br__key">Most overrated by you</span><span className="br__val">{mostOverrated}</span></div>
            <div className="br__row"><span className="br__key">Most underrated by you</span><span className="br__val">{mostUnderrated}</span></div>
            {personality.biases.favouriteTeam && (
              <div className="br__row"><span className="br__key">Favourite team</span><span className="br__val">{personality.biases.favouriteTeam}</span></div>
            )}
          </div>

          {/* Accuracy by stage */}
          <div className="br__section">
            <span className="br__section-label">ACCURACY BY STAGE</span>
            <div className="br__stage-row">
              <span className="br__stage-name">Group stage</span>
              <Bar pct={gPct} />
              <span className="br__stage-count" data-numeric>{gCorr}/{gTotal}</span>
            </div>
            <div className="br__stage-row">
              <span className="br__stage-name">Knockout</span>
              <Bar pct={kPct} color="var(--mode-oracle-text)" />
              <span className="br__stage-count" data-numeric>{kCorr}/{kTotal}</span>
            </div>
          </div>

          {/* Volatility */}
          <div className="br__section">
            <span className="br__section-label">VOLATILITY</span>
            <div className="br__stage-row">
              <span className="br__stage-name">Stability</span>
              <Bar pct={(1 - volatility) * 100} color={volatility > 0.5 ? 'var(--status-wrong)' : 'var(--accent-text)'} />
            </div>
            <p className="br__hint">
              {volatility < 0.2 && 'Rock solid — your opinions barely budge.'}
              {volatility >= 0.2 && volatility < 0.5 && "Moderately consistent — you've changed your mind a few times."}
              {volatility >= 0.5 && 'Highly volatile — frequent opinion flips mid-tournament.'}
            </p>
          </div>
        </div>
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .br { border-top: 1px solid var(--border); padding-top: var(--space-2); margin-top: var(--space-1); }
  .br__toggle {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; background: none; border: none; cursor: pointer; padding: 0;
  }
  .br__toggle:focus-visible { box-shadow: var(--focus-ring); border-radius: 2px; outline: none; }
  .br__toggle-label { font-size: 12px; color: var(--accent-text); font-weight: 500; }
  .br__toggle-chevron { font-size: 9px; color: var(--text-tertiary); }
  .br__body { margin-top: var(--space-3); display: flex; flex-direction: column; gap: var(--space-4); animation: dna-reveal 200ms ease; }
  .br__section { display: flex; flex-direction: column; gap: var(--space-2); }
  .br__section-label { font-family: var(--font-mono); font-size: 9px; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.1em; }
  .br__row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); font-size: 12px; }
  .br__key { color: var(--text-secondary); }
  .br__val { color: var(--text-primary); font-weight: 500; }
  .br__stage-row { display: grid; grid-template-columns: 90px 1fr 40px; align-items: center; gap: var(--space-2); }
  .br__stage-name { font-size: 11px; color: var(--text-secondary); }
  .br__stage-count { font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); text-align: right; }
  .br-bar { height: 8px; background: var(--bg-raised); border-radius: 3px; overflow: hidden; }
  .br-bar__fill { height: 100%; border-radius: 3px; transition: width 600ms ease; }
  .br__hint { font-size: 11px; color: var(--text-tertiary); font-style: italic; margin: 0; line-height: 1.5; }
`

export default BiasReport
