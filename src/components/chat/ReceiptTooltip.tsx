/* ============================================================
   RECEIPT TOOLTIP
   Underlined quote span. Hover (desktop) or tap (mobile) reveals
   a popover with the receipt's match/date/outcome context.
   kind drives the icon: ❌ wrong call · 🔄 contradiction · 😱 meltdown · ◈ unmatched
   ============================================================ */

import { useState, useRef, useEffect, type ReactNode, type KeyboardEvent } from 'react'
import { formatDate } from '@/utils/formatters'

export type ReceiptKind = 'wrong' | 'contradiction' | 'meltdown' | 'unknown'

interface ReceiptTooltipProps {
  children: ReactNode      // the quote text (rendered inside quote marks)
  kind?: ReceiptKind
  matchLabel?: string       // for 'wrong': fixture label · for 'contradiction': team name
  date?: number
  outcome?: string          // for 'wrong': result · for 'contradiction': the other statement
}

const ICONS: Record<ReceiptKind, string> = {
  wrong: '❌',
  contradiction: '🔄',
  meltdown: '😱',
  unknown: '◈',
}

const LABELS: Record<ReceiptKind, string> = {
  wrong: 'Wrong call',
  contradiction: 'Contradiction',
  meltdown: 'Emotional spike',
  unknown: 'From your history',
}

export function ReceiptTooltip({ children, kind = 'unknown', matchLabel, date, outcome }: ReceiptTooltipProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  /* Close on outside click (mobile tap-toggle) */
  useEffect(() => {
    if (!open) return
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [open])

  function handleKeyDown(e: KeyboardEvent<HTMLSpanElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpen((v) => !v)
    }
    if (e.key === 'Escape') setOpen(false)
  }

  return (
    <span
      ref={ref}
      className="receipt-tt"
      data-kind={kind}
      tabIndex={0}
      role="button"
      aria-expanded={open}
      aria-label={`${LABELS[kind]} — show details`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={() => setOpen((v) => !v)}
      onKeyDown={handleKeyDown}
    >
      "{children}"

      {open && (
        <span className="receipt-tt__popover" role="tooltip">
          <span className="receipt-tt__header">
            <span className="receipt-tt__icon" aria-hidden="true">{ICONS[kind]}</span>
            <span className="receipt-tt__label">{LABELS[kind]}</span>
          </span>

          {matchLabel && <span className="receipt-tt__match">{matchLabel}</span>}
          {date !== undefined && <span className="receipt-tt__date">{formatDate(date)}</span>}
          {outcome && <span className="receipt-tt__outcome">{outcome}</span>}

          {!matchLabel && !outcome && (
            <span className="receipt-tt__generic">From your prediction history</span>
          )}
        </span>
      )}

      <style>{styles}</style>
    </span>
  )
}

const styles = `
  .receipt-tt {
    position: relative;
    color: var(--mode-roast-text);
    text-decoration: underline;
    text-decoration-style: dotted;
    text-underline-offset: 2px;
    cursor: pointer;
    font-style: italic;
    outline: none;
    transition: color var(--transition-fast);
  }

  .receipt-tt:hover,
  .receipt-tt[aria-expanded="true"] {
    color: var(--text-primary);
  }

  .receipt-tt:focus-visible {
    box-shadow: var(--focus-ring);
    border-radius: 2px;
  }

  .receipt-tt[data-kind="meltdown"] { color: var(--status-amber); }
  .receipt-tt[data-kind="meltdown"]:hover,
  .receipt-tt[data-kind="meltdown"][aria-expanded="true"] { color: var(--text-primary); }

  .receipt-tt__popover {
    position: absolute;
    bottom: calc(100% + 6px);
    left: 0;
    z-index: var(--z-overlay);
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 180px;
    max-width: 260px;
    padding: var(--space-2) var(--space-3);
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.5);
    font-style: normal;
    font-size: 11px;
    line-height: 1.5;
    white-space: normal;
    animation: receipt-tt-in 120ms ease;
  }

  @keyframes receipt-tt-in {
    from { opacity: 0; transform: translateY(2px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .receipt-tt__header {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .receipt-tt__icon { font-size: 11px; }

  .receipt-tt__label {
    font-family: var(--font-mono);
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-tertiary);
  }

  .receipt-tt__match {
    color: var(--text-primary);
    font-weight: 500;
  }

  .receipt-tt__date {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
  }

  .receipt-tt__outcome {
    color: var(--accent-text);
  }

  .receipt-tt__generic {
    color: var(--text-tertiary);
    font-style: italic;
  }
`

export default ReceiptTooltip
