/* ============================================================
   PREDICTION DNA
   Spec 7.4: five-axis personality grid derived from Layer 2 trait signals.
   CSS-only bars, no SVG library. Embedded in TwinCard as collapsible section.

   Axes:
   - Aggressive   — overconfident language
   - Cautious     — hedging / non-commitment
   - Romantic     — underdog / emotional bias
   - Pragmatic    — pedigree / stats bias
   - Chaotic      — opinion flip-flopping
   ============================================================ */

import { useState } from 'react'
import type { TraitSignal } from '@/types/memory.types'

interface DNAAxis {
  key: string
  label: string
  description: string
  keywords: string[]
  color: string
}

const DNA_AXES: DNAAxis[] = [
  {
    key: 'aggressive',
    label: 'Aggressive',
    description: 'Overconfident calls with strong conviction',
    keywords: ['definitely', 'no chance', 'will win', 'certain', 'obviously', 'easily', 'guaranteed'],
    color: 'var(--status-wrong)',
  },
  {
    key: 'cautious',
    label: 'Cautious',
    description: 'Hedges predictions, avoids commitment',
    keywords: ['might', 'could', 'maybe', 'uncertain', 'possibly', 'not sure', 'hard to say'],
    color: 'var(--mode-twin-text)',
  },
  {
    key: 'romantic',
    label: 'Romantic',
    description: 'Leads with heart and underdog bias',
    keywords: ['underdog', 'heart', 'feeling', 'believe', 'love', 'want', 'hope', 'deserve'],
    color: 'var(--mode-roast-text)',
  },
  {
    key: 'pragmatic',
    label: 'Pragmatic',
    description: 'Trusts data, pedigree, and recent form',
    keywords: ['historically', 'statistics', 'record', 'form', 'ranking', 'pedigree', 'experience'],
    color: 'var(--accent-text)',
  },
  {
    key: 'chaotic',
    label: 'Chaotic',
    description: 'Volatile — changes opinions mid-tournament',
    keywords: ['changed', 'now think', 'actually', 'reconsidering', 'flip', 'different', 'wait'],
    color: 'var(--status-amber)',
  },
]

/** Derive a 0.0-1.0 score for each axis from trait signals. Pure function. */
export function scoreDNA(traits: TraitSignal[]): Record<string, number> {
  const scores: Record<string, number> = {}

  for (const axis of DNA_AXES) {
    let total = 0
    let weight = 0

    for (const signal of traits) {
      const text = (signal.trait + ' ' + signal.exampleQuote).toLowerCase()
      const matchCount = axis.keywords.filter((kw) => text.includes(kw)).length
      if (matchCount > 0) {
        total  += signal.confidence * Math.min(matchCount, 3) / 3
        weight += signal.confidence
      }
    }

    scores[axis.key] = weight > 0
      ? Math.min(1.0, total / Math.max(weight, 0.1))
      : 0.1
  }

  return scores
}

interface PredictionDNAProps {
  traits: TraitSignal[]
}

export function PredictionDNA({ traits }: PredictionDNAProps) {
  const [expanded, setExpanded] = useState(false)
  const scores = scoreDNA(traits)

  if (traits.length === 0) {
    return (
      <div className="dna dna--empty">
        <span className="dna__empty-text">Prediction DNA builds up over sessions</span>
        <style>{styles}</style>
      </div>
    )
  }

  return (
    <div className="dna">
      <button
        className="dna__toggle"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls="dna-grid"
      >
        <span className="dna__toggle-label">PREDICTION DNA</span>
        <span className="dna__toggle-chevron" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded && (
        <div id="dna-grid" className="dna__grid">
          {DNA_AXES.map((axis) => {
            const score = scores[axis.key] ?? 0
            const pct   = Math.round(score * 100)
            return (
              <div key={axis.key} className="dna__row" title={axis.description}>
                <span className="dna__axis-label">{axis.label}</span>
                <div
                  className="dna__bar-track"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${axis.label}: ${pct}%`}
                >
                  <div
                    className="dna__bar-fill"
                    style={{ width: `${pct}%`, background: axis.color }}
                  />
                </div>
                <span className="dna__axis-pct" data-numeric style={{ color: axis.color }}>
                  {pct}%
                </span>
              </div>
            )
          })}
        </div>
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .dna {
    border-top: 1px solid var(--border);
    padding-top: var(--space-2);
    margin-top: var(--space-1);
  }
  .dna--empty { text-align: center; padding: var(--space-2) 0; border-top: none; }
  .dna__empty-text { font-size: 11px; color: var(--text-tertiary); font-style: italic; }

  .dna__toggle {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; background: none; border: none; cursor: pointer; padding: 0;
    transition: color var(--transition-fast);
  }
  .dna__toggle:focus-visible { box-shadow: var(--focus-ring); border-radius: 2px; outline: none; }
  .dna__toggle-label {
    font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary);
    letter-spacing: 0.12em; text-transform: uppercase;
  }
  .dna__toggle:hover .dna__toggle-label { color: var(--accent-text); }
  .dna__toggle-chevron { font-size: 9px; color: var(--text-tertiary); }

  .dna__grid {
    display: flex; flex-direction: column; gap: var(--space-2); margin-top: var(--space-3);
    animation: dna-reveal 200ms ease;
  }
  @keyframes dna-reveal {
    from { opacity: 0; transform: translateY(-4px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .dna__row { display: grid; grid-template-columns: 80px 1fr 36px; align-items: center; gap: var(--space-2); }
  .dna__axis-label { font-size: 11px; color: var(--text-secondary); text-align: right; }
  .dna__bar-track { height: 6px; background: var(--bg-raised); border-radius: 3px; overflow: hidden; }
  .dna__bar-fill { height: 100%; border-radius: 3px; transition: width 600ms ease; }
  .dna__axis-pct { font-family: var(--font-mono); font-size: 10px; text-align: right; }
`

export default PredictionDNA
