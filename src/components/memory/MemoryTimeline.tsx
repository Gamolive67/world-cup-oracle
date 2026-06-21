/* ============================================================
   MEMORY TIMELINE — DEMO REQUIREMENT
   Chronological list of trait extraction events.
   Shows the visual proof of memory evolution:
   Day 1: empty state
   Day 10: rich timeline of traits with triggering quotes

   Used in ChatPage sidebar and the dedicated Memory tab.
   ============================================================ */

import { useMemoryStore } from '@/stores/memoryStore'
import { useUserStore } from '@/stores/userStore'
import { formatRelative } from '@/utils/formatters'
import type { TraitEvent } from '@/types/memory.types'

/* ── Event icon mapping ── */
function eventIcon(type: TraitEvent['type']): string {
  const icons: Record<TraitEvent['type'], string> = {
    trait_extracted:     '◈',
    session_started:     '▶',
    prediction_recorded: '◎',
    oracle_correct:      '✓',
    oracle_wrong:        '✗',
    twin_generated:      '⬡',
  }
  return icons[type] ?? '·'
}

function eventColor(type: TraitEvent['type']): string {
  const colors: Record<TraitEvent['type'], string> = {
    trait_extracted:     'var(--accent-text)',
    session_started:     'var(--text-secondary)',
    prediction_recorded: 'var(--mode-oracle-text)',
    oracle_correct:      'var(--status-correct)',
    oracle_wrong:        'var(--status-wrong)',
    twin_generated:      'var(--mode-twin-text)',
  }
  return colors[type] ?? 'var(--text-tertiary)'
}

function eventLabel(event: TraitEvent): string {
  switch (event.type) {
    case 'trait_extracted':
      return event.traitExtracted
        ? `Trait extracted: "${event.traitExtracted}"`
        : 'Trait extracted'
    case 'session_started':
      return 'Session started'
    case 'prediction_recorded':
      return 'Prediction recorded'
    case 'oracle_correct':
      return 'Oracle was right'
    case 'oracle_wrong':
      return 'Oracle was wrong'
    case 'twin_generated':
      return 'Fan Twin card generated'
    default:
      return 'Memory event'
  }
}

/* ── Sub-components ── */

function TimelineEvent({ event }: { event: TraitEvent }) {
  const icon  = eventIcon(event.type)
  const color = eventColor(event.type)
  const label = eventLabel(event)

  return (
    <div className="mt-event" data-type={event.type}>
      <div className="mt-event__track">
        <span className="mt-event__icon" style={{ color }} aria-hidden="true">
          {icon}
        </span>
        <div className="mt-event__line" aria-hidden="true" />
      </div>

      <div className="mt-event__body">
        <div className="mt-event__header">
          <span className="mt-event__label" style={{ color }}>{label}</span>
          <time className="mt-event__time" dateTime={new Date(event.timestamp).toISOString()}>
            {formatRelative(event.timestamp)}
          </time>
        </div>

        {event.triggeringQuote && (
          <blockquote className="mt-event__quote">
            "{event.triggeringQuote}"
          </blockquote>
        )}

        {event.traitExtracted && event.confidenceDelta !== undefined && (
          <div className="mt-event__delta">
            confidence {event.confidenceDelta > 0 ? '+' : ''}
            {event.confidenceDelta.toFixed(2)}
          </div>
        )}

        {event.matchContext && (
          <div className="mt-event__match">
            {event.matchContext.homeTeam} vs {event.matchContext.awayTeam}
            {' '}· {event.matchContext.stage}
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Main component ── */

interface MemoryTimelineProps {
  compact?: boolean   // compact = sidebar mode, full = dedicated tab
  maxItems?: number
}

export function MemoryTimeline({ compact = false, maxItems = 50 }: MemoryTimelineProps) {
  const traitEvents  = useMemoryStore((s) => s.traitEvents)
  const { isConnected, sessionCount } = useUserStore()

  /* Sort newest first */
  const sorted = [...traitEvents]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, maxItems)

  /* Empty states */
  if (!isConnected) {
    return (
      <div className="mt-empty">
        <span className="mt-empty__icon" aria-hidden="true">◈</span>
        <p className="mt-empty__text">Connect wallet to start building memory</p>
        <style>{styles}</style>
      </div>
    )
  }

  if (sorted.length === 0) {
    return (
      <div className="mt-empty">
        <span className="mt-empty__icon" aria-hidden="true">◈</span>
        <p className="mt-empty__text">
          {sessionCount === 0
            ? 'Memory building starts when you chat'
            : 'Traits will appear here as you chat'}
        </p>
        {sessionCount === 0 && (
          <p className="mt-empty__hint">
            This is Day 1. No memory yet. Every message you send trains the Oracle.
          </p>
        )}
        <style>{styles}</style>
      </div>
    )
  }

  return (
    <div className={`memory-timeline ${compact ? 'memory-timeline--compact' : ''}`}>
      {!compact && (
        <div className="mt-header">
          <span className="mt-header__title">MEMORY TIMELINE</span>
          <span className="mt-header__count">{sorted.length} events</span>
        </div>
      )}

      <div className="mt-events" role="list" aria-label="Memory timeline events">
        {sorted.map((event) => (
          <div key={event.id} role="listitem">
            <TimelineEvent event={event} />
          </div>
        ))}
      </div>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  /* ── Empty states ── */
  .mt-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-6);
    text-align: center;
  }

  .mt-empty__icon {
    font-size: 24px;
    color: var(--text-tertiary);
  }

  .mt-empty__text {
    font-size: 12px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
  }

  .mt-empty__hint {
    font-size: 11px;
    color: var(--text-tertiary);
    max-width: 220px;
    line-height: 1.5;
    font-style: italic;
  }

  /* ── Timeline container ── */
  .memory-timeline {
    display: flex;
    flex-direction: column;
    gap: 0;
    overflow-y: auto;
  }

  .memory-timeline--compact .mt-event {
    padding: var(--space-2) var(--space-3);
  }

  .memory-timeline--compact .mt-event__quote {
    display: none;
  }

  /* ── Header ── */
  .mt-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .mt-header__title {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .mt-header__count {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
  }

  /* ── Individual event ── */
  .mt-event {
    display: flex;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    transition: background var(--transition-fast);
  }

  .mt-event:hover {
    background: var(--bg-raised);
  }

  /* ── Track (icon + vertical line) ── */
  .mt-event__track {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex-shrink: 0;
    width: 16px;
  }

  .mt-event__icon {
    font-size: 12px;
    line-height: 1.4;
    flex-shrink: 0;
  }

  .mt-event__line {
    flex: 1;
    width: 1px;
    background: var(--border);
    margin-top: 4px;
    min-height: 12px;
  }

  /* Hide line on last event */
  .mt-event:last-child .mt-event__line {
    display: none;
  }

  /* ── Event body ── */
  .mt-event__body {
    flex: 1;
    padding-bottom: var(--space-2);
    min-width: 0;
  }

  .mt-event__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-2);
  }

  .mt-event__label {
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
    word-break: break-word;
  }

  .mt-event__time {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    flex-shrink: 0;
    white-space: nowrap;
  }

  .mt-event__quote {
    margin-top: var(--space-1);
    font-size: 11px;
    color: var(--text-secondary);
    font-style: italic;
    line-height: 1.5;
    border-left: 2px solid var(--border-strong);
    padding-left: var(--space-2);
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .mt-event__delta {
    margin-top: 2px;
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--accent-text);
  }

  .mt-event__match {
    margin-top: 2px;
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
  }
`

export default MemoryTimeline
