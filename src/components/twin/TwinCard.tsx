/* ============================================================
   TWIN CARD
   Pure presentational. Used in:
     - FanTwinPanel (sidebar, compact variant)
     - PublicTwinPage (isPublic=true, full size)
     - LandingPage (Phase 7, static demo data)

   Sections: header (avatar/name/session count) → stat row →
             trait pills → verdict quote.
   Stagger-reveal entrance animation via CSS @keyframes + nth-child delays.
   ============================================================ */

import type { FanPersonality, PredictionEntry, AccuracyStats } from '@/types/memory.types'
import { formatRelative } from '@/utils/formatters'
import { PredictionDNA } from './PredictionDNA'
import { BiasReport } from './BiasReport'

interface TwinCardProps {
  personality: FanPersonality
  predictions: PredictionEntry[]
  accuracyStats?: AccuracyStats | null
  isPublic?: boolean
  compact?: boolean
}

/* ── Derived data (pure functions) ── */

function getInitials(displayName: string): string {
  const words = displayName.replace(/^The\s+/i, '').split(/\s+/).filter(Boolean)
  if (words.length === 0) return '??'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return ((words[0]?.[0] ?? '') + (words[words.length - 1]?.[0] ?? '')).toUpperCase()
}

/**
 * "Most wrong about" — the team the user most often picked incorrectly.
 * Pure function over the predictions array.
 */
function deriveMostWrongTeam(predictions: PredictionEntry[]): string | null {
  const wrongCounts: Record<string, number> = {}

  for (const p of predictions) {
    if (p.outcome !== 'wrong') continue
    // userPick is often a team name or "Team to win..." — extract first capitalized word run
    const teamMatch = p.userPick.match(/^([A-Z][a-zA-Z\s]*?)(?:\s+(?:to|will|wins?|beat))/i)
    const team = teamMatch?.[1]?.trim() ?? p.userPick.split(/\s+/).slice(0, 2).join(' ')
    if (team) wrongCounts[team] = (wrongCounts[team] ?? 0) + 1
  }

  const entries = Object.entries(wrongCounts)
  if (entries.length === 0) return null

  entries.sort((a, b) => b[1] - a[1])
  return entries[0]?.[0] ?? null
}

/**
 * Deterministic one-line verdict — no Claude call needed.
 * Combines display name + top trait + accuracy into a punchy summary.
 * Keeps PublicTwinPage's first paint instant with zero API calls.
 */
function deriveVerdict(
  personality: FanPersonality,
  accuracyStats: AccuracyStats | null | undefined
): string {
  const topTrait = personality.traits[0]
  const acc = accuracyStats

  if (personality.sessionCount === 0 || personality.traits.length === 0) {
    return 'A blank slate. The Oracle has nothing on this one — yet.'
  }

  const accuracyPct = acc && acc.totalPredictions > 0
    ? Math.round((acc.correctPredictions / acc.totalPredictions) * 100)
    : null

  const traitPhrase = topTrait
    ? topTrait.trait.charAt(0).toLowerCase() + topTrait.trait.slice(1)
    : 'still finding their footing'

  if (accuracyPct !== null) {
    if (accuracyPct >= 70) {
      return `Sharp and consistent — ${traitPhrase}, and right more often than wrong (${accuracyPct}%).`
    }
    if (accuracyPct <= 35) {
      return `Confidently, repeatedly wrong — ${traitPhrase}. The Oracle respects the commitment.`
    }
    return `A mixed bag: ${traitPhrase}, hitting about ${accuracyPct}% — chaos with occasional brilliance.`
  }

  return `Defined by one thing above all: ${traitPhrase}.`
}

/* ── Sub-components ── */

function StatBlock({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="tc-stat">
      <span className="tc-stat__value" data-numeric data-accent={accent}>{value}</span>
      <span className="tc-stat__label">{label}</span>
    </div>
  )
}

function TraitPill({ trait, confidence }: { trait: string; confidence: number }) {
  // Confidence drives opacity: 0.4 floor so even low-confidence traits stay legible
  const opacity = 0.4 + confidence * 0.6
  return (
    <div className="tc-trait" style={{ opacity }}>
      <span className="tc-trait__label">{trait}</span>
      <span className="tc-trait__pct" data-numeric>{Math.round(confidence * 100)}%</span>
    </div>
  )
}

/* ── Main component ── */

export function TwinCard({
  personality,
  predictions,
  accuracyStats = null,
  isPublic = false,
  compact = false,
}: TwinCardProps) {
  const initials = getInitials(personality.displayName)
  const mostWrong = deriveMostWrongTeam(predictions)
  const verdict = deriveVerdict(personality, accuracyStats)

  const accuracyPct = accuracyStats && accuracyStats.totalPredictions > 0
    ? Math.round((accuracyStats.correctPredictions / accuracyStats.totalPredictions) * 100)
    : null

  const upsetsLabel = accuracyStats
    ? `${accuracyStats.upsetsCorrect}/${accuracyStats.upsetsCalled}`
    : '0/0'

  return (
    <div className={`tc ${compact ? 'tc--compact' : ''} ${isPublic ? 'tc--public' : ''}`}>
      {/* ── Header ── */}
      <div className="tc-header">
        <div className="tc-avatar" aria-hidden="true">{initials}</div>
        <div className="tc-header__text">
          <h2 className="tc-name">{personality.displayName || 'Unknown Fan'}</h2>
          <div className="tc-meta">
            <span data-numeric>{personality.sessionCount} session{personality.sessionCount !== 1 ? 's' : ''}</span>
            <span className="tc-meta__dot" aria-hidden="true">·</span>
            <span>Updated {formatRelative(personality.updatedAt)}</span>
          </div>
        </div>
      </div>

      {/* ── Stat row ── */}
      <div className="tc-stats">
        <StatBlock
          label="Accuracy"
          value={accuracyPct !== null ? `${accuracyPct}%` : '—'}
          accent={accuracyPct !== null && accuracyPct >= 60}
        />
        <StatBlock label="Upsets called" value={upsetsLabel} />
        <StatBlock label="Most wrong about" value={mostWrong ?? '—'} />
      </div>

      {/* ── Trait pills ── */}
      {personality.traits.length > 0 && (
        <div className="tc-traits">
          {personality.traits.slice(0, compact ? 3 : 6).map((t, i) => (
            <TraitPill key={i} trait={t.trait} confidence={t.confidence} />
          ))}
        </div>
      )}

      {/* ── Prediction DNA (collapsible, full view only) ── */}
      {!compact && (
        <PredictionDNA traits={personality.traits} />
      )}

      {/* ── Verdict ── */}
      <blockquote className="tc-verdict">
        <span className="tc-verdict__mark" aria-hidden="true">"</span>
        {verdict}
      </blockquote>

      {/* ── Bias report (collapsible, full view only) ── */}
      {!compact && accuracyStats !== null && (
        <BiasReport
          personality={personality}
          accuracyStats={accuracyStats}
          predictions={predictions}
        />
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .tc {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
  }

  .tc--compact {
    padding: var(--space-3);
    gap: var(--space-3);
    border-radius: var(--radius-md);
  }

  .tc--public {
    max-width: 480px;
    width: 100%;
    box-shadow: 0 12px 40px rgba(0,0,0,0.5);
  }

  /* ── Stagger-reveal entrance ── */
  @keyframes tc-reveal {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .tc > * {
    animation: tc-reveal 400ms ease both;
  }
  .tc > *:nth-child(1) { animation-delay: 0ms; }
  .tc > *:nth-child(2) { animation-delay: 80ms; }
  .tc > *:nth-child(3) { animation-delay: 160ms; }
  .tc > *:nth-child(4) { animation-delay: 240ms; }

  /* ── Header ── */
  .tc-header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .tc-avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-mono);
    font-size: 16px;
    font-weight: 700;
    flex-shrink: 0;
    letter-spacing: 0.02em;
  }

  .tc--compact .tc-avatar {
    width: 36px;
    height: 36px;
    font-size: 13px;
  }

  .tc-header__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .tc-name {
    font-size: 17px;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tc--compact .tc-name {
    font-size: 14px;
  }

  .tc-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
  }

  .tc-meta__dot { opacity: 0.5; }

  /* ── Stat row ── */
  .tc-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    padding: var(--space-3) 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }

  .tc--compact .tc-stats {
    padding: var(--space-2) 0;
  }

  .tc-stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: center;
  }

  .tc-stat__value {
    font-size: 18px;
    font-weight: 700;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tc--compact .tc-stat__value {
    font-size: 14px;
  }

  .tc-stat__value[data-accent="true"] {
    color: var(--accent-text);
  }

  .tc-stat__label {
    font-size: 9px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  /* ── Trait pills ── */
  .tc-traits {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .tc-trait {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-2);
    background: var(--bg-raised);
    border-radius: var(--radius-sm);
    transition: opacity var(--transition-base);
  }

  .tc-trait__label {
    font-size: 12px;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tc--compact .tc-trait__label {
    font-size: 11px;
  }

  .tc-trait__pct {
    font-size: 11px;
    color: var(--accent-text);
    flex-shrink: 0;
  }

  /* ── Verdict ── */
  .tc-verdict {
    margin: 0;
    padding: var(--space-3);
    background: rgba(46,125,50,0.06);
    border-left: 2px solid var(--accent);
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    font-size: 13px;
    font-style: italic;
    color: var(--text-primary);
    line-height: 1.6;
    position: relative;
  }

  .tc--compact .tc-verdict {
    font-size: 12px;
    padding: var(--space-2);
  }

  .tc-verdict__mark {
    color: var(--accent-text);
    font-weight: 700;
    margin-right: 2px;
  }

  /* ── Responsive ── */
  @media (max-width: 768px) {
    .tc-stats {
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-1);
    }
    .tc-stat__value { font-size: 15px; }
  }
`

export default TwinCard
