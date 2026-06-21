import { useEffect, useRef } from 'react'
import type { ChatMessage } from '@/types/chat.types'
import type { OracleMode, RoastBundle } from '@/types/memory.types'
import { formatDateTime, confidenceLevel } from '@/utils/formatters'
import { ReceiptTooltip, type ReceiptKind } from './ReceiptTooltip'
import { clsx } from 'clsx'

interface MessageListProps {
  messages: ChatMessage[]
  roastBundle?: RoastBundle | null
}

/* ── Oracle prediction card ── */
function OraclePredictionCard({ msg }: { msg: ChatMessage }) {
  const pred = msg.oraclePrediction
  if (!pred) return null

  const level   = confidenceLevel(pred.confidence)
  const pct     = Math.round(pred.confidence * 100)
  const isInsufficient = pred.predictedOutcome === 'INSUFFICIENT_DATA'

  return (
    <div className="oracle-card" data-level={level} aria-label="Oracle pre-prediction">
      <div className="oracle-card__header">
        <span className="oracle-card__eyebrow">ORACLE PREDICTION</span>
        {!isInsufficient && (
          <div
            className="confidence-meter"
            data-level={level}
            style={{ '--pct': pred.confidence } as React.CSSProperties}
          >
            <span className="confidence-meter__label">{pct}%</span>
          </div>
        )}
      </div>
      {isInsufficient ? (
        <p className="oracle-card__outcome oracle-card__outcome--empty">
          Insufficient data — keep talking
        </p>
      ) : (
        <p className="oracle-card__outcome">"{pred.predictedOutcome}"</p>
      )}
    </div>
  )
}

/* ── Receipt matching (roast mode only) ── */

interface ReceiptMatch {
  kind: ReceiptKind
  matchLabel?: string
  date?: number
  outcome?: string
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim()
}

/**
 * Find the RoastBundle entry a quoted span corresponds to.
 * Bidirectional substring match (agent may quote a fragment of the
 * stored statement, or vice versa). Returns kind='unknown' with no
 * metadata if nothing matches — the quote still gets wrapped per 6.4,
 * just with a generic "From your prediction history" tooltip.
 */
function findReceiptMatch(quote: string, bundle: RoastBundle | null | undefined): ReceiptMatch {
  const nq = normalize(quote)
  if (!bundle || nq.length === 0) return { kind: 'unknown' }

  for (const r of bundle.worst) {
    const nr = normalize(r.quote)
    if (nr.length > 0 && (nr.includes(nq) || nq.includes(nr))) {
      return { kind: 'wrong', matchLabel: r.matchLabel, date: r.matchDate, outcome: r.actualResult }
    }
  }

  for (const c of bundle.contradictions) {
    const nf = normalize(c.firstStatement)
    const nl = normalize(c.laterStatement)
    if (nf.length > 0 && (nf.includes(nq) || nq.includes(nf))) {
      return { kind: 'contradiction', matchLabel: c.team, date: c.firstDate, outcome: `Later: "${c.laterStatement}"` }
    }
    if (nl.length > 0 && (nl.includes(nq) || nq.includes(nl))) {
      return { kind: 'contradiction', matchLabel: c.team, date: c.laterDate, outcome: `Earlier: "${c.firstStatement}"` }
    }
  }

  for (const s of bundle.emotionalSpikes) {
    const ns = normalize(s)
    if (ns.length > 0 && (ns.includes(nq) || nq.includes(ns))) {
      return { kind: 'meltdown' }
    }
  }

  return { kind: 'unknown' }
}

/* ── Render agent text ── */
function AgentText({
  text,
  mode,
  roastBundle,
}: {
  text: string
  mode: OracleMode
  roastBundle?: RoastBundle | null
}) {
  /* Strip non-display tags */
  let processed = text
    .replace(/\[ORACLE_PREDICTION:[^\]]+\]/g, '')
    .replace(/\[ORACLE_CONFIDENCE:[^\]]+\]/g, '')
    .replace(/\[TRAIT:[^\]]+\]/g, '')

  /* Unwrap [RECEIPT: "quote"] → "quote" — preserve the quote content so it
     flows naturally into the sentence; the generic parser below (roast mode
     only) will then wrap it in <ReceiptTooltip>. */
  processed = processed.replace(/\[RECEIPT:\s*"([^"]+)"\]/g, '"$1"')
  processed = processed.trim()

  /* Roast mode: wrap EVERY quoted span in <ReceiptTooltip>, matched or not (6.4) */
  if (mode === 'roast') {
    const segments = processed.split(/("[^"]+")/g)
    return (
      <p className="msg-text">
        {segments.map((seg, i) => {
          if (i % 2 === 1) {
            const quote = seg.slice(1, -1)
            const match = findReceiptMatch(quote, roastBundle)
            return (
              <ReceiptTooltip
                key={i}
                kind={match.kind}
                {...(match.matchLabel !== undefined ? { matchLabel: match.matchLabel } : {})}
                {...(match.date !== undefined ? { date: match.date } : {})}
                {...(match.outcome !== undefined ? { outcome: match.outcome } : {})}
              >
                {quote}
              </ReceiptTooltip>
            )
          }
          return <span key={i}>{seg}</span>
        })}
      </p>
    )
  }

  return <p className="msg-text">{processed}</p>
}

/* ── Single message ── */
function Message({ msg, roastBundle }: { msg: ChatMessage; roastBundle?: RoastBundle | null }) {
  const isUser   = msg.role === 'user'
  const isAgent  = msg.role === 'agent'

  return (
    <div className={clsx('msg', isUser ? 'msg--user' : 'msg--agent')}>
      {isAgent && (
        <div className="msg__meta">
          <span className={`mode-badge mode-badge--${msg.mode}`}>{msg.mode}</span>
          <time className="msg__time">{formatDateTime(msg.timestamp)}</time>
        </div>
      )}

      {/* Oracle prediction card — above the text */}
      {isAgent && msg.oraclePrediction && (
        <OraclePredictionCard msg={msg} />
      )}

      <div className={clsx(
        'message-bubble',
        isUser ? 'message-bubble--user' : 'message-bubble--agent'
      )}
        data-mode={isAgent ? msg.mode : undefined}
      >
        {isAgent ? (
          <AgentText text={msg.text} mode={msg.mode} roastBundle={roastBundle ?? null} />
        ) : (
          <p className="msg-text">{msg.text}</p>
        )}
        {msg.isStreaming && (
          <span className="msg__cursor" aria-hidden="true" />
        )}
      </div>

      {isUser && (
        <div className="msg__meta msg__meta--user">
          <time className="msg__time">{formatDateTime(msg.timestamp)}</time>
        </div>
      )}

      {/* Trait badge — shown when extracted inline */}
      {isAgent && msg.traitExtracted && (
        <div className="msg__trait" title="Trait extracted from this exchange">
          <span className="msg__trait-icon" aria-hidden="true">◈</span>
          {msg.traitExtracted}
        </div>
      )}
    </div>
  )
}

/* ── Main component ── */
export function MessageList({ messages, roastBundle }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  /* Auto-scroll to bottom on new messages */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, messages[messages.length - 1]?.text?.length])

  if (messages.length === 0) return null

  return (
    <div className="msg-list" role="log" aria-live="polite" aria-label="Chat messages">
      {messages.map((msg) => (
        <Message key={msg.id} msg={msg} roastBundle={roastBundle ?? null} />
      ))}
      <div ref={bottomRef} aria-hidden="true" />
      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .msg-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-6);
    overflow-y: auto;
    flex: 1;
  }

  .msg { display: flex; flex-direction: column; gap: var(--space-1); }
  .msg--user { align-items: flex-end; }
  .msg--agent { align-items: flex-start; }

  .msg__meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0 var(--space-1);
  }
  .msg__meta--user { justify-content: flex-end; }

  .msg__time {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
  }

  .msg-text {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--text-primary);
    word-break: break-word;
    white-space: pre-wrap;
  }

  .msg__cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: var(--accent-text);
    margin-left: 2px;
    vertical-align: middle;
    animation: blink 1s step-end infinite;
  }

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }

  .msg__trait {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: var(--accent-text);
    font-family: var(--font-mono);
    padding: 2px var(--space-1);
    opacity: 0.8;
  }

  .msg__trait-icon { font-size: 10px; }

  /* Oracle prediction card */
  .oracle-card {
    background: var(--bg-surface);
    border: 1px solid var(--mode-oracle);
    border-radius: var(--radius-md);
    padding: var(--space-3) var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-width: 400px;
    margin-bottom: var(--space-1);
  }

  .oracle-card__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .oracle-card__eyebrow {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--mode-oracle-text);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .oracle-card__outcome {
    font-size: 14px;
    color: var(--text-primary);
    font-style: italic;
    margin: 0;
    line-height: 1.4;
  }

  .oracle-card__outcome--empty {
    color: var(--text-tertiary);
    font-style: normal;
  }
`

export default MessageList
