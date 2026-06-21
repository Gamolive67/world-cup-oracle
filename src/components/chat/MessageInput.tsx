import { useState, useRef, useCallback } from 'react'
import type { OracleMode } from '@/types/memory.types'
import type { MatchFixture, OraclePrediction } from '@/types/prediction.types'

interface MessageInputProps {
  onSend: (text: string) => void
  isLoading: boolean
  mode: OracleMode
  currentMatch: MatchFixture | null
  oraclePrediction: OraclePrediction | null
  disabled?: boolean
}

export function MessageInput({
  onSend,
  isLoading,
  mode,
  currentMatch,
  oraclePrediction,
  disabled = false,
}: MessageInputProps) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || isLoading || disabled) return
    onSend(trimmed)
    setText('')
    textareaRef.current?.focus()
  }, [text, isLoading, disabled, onSend])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  /* Dynamic placeholder per mode */
  const placeholder =
    mode === 'oracle' && currentMatch
      ? `The Oracle has predicted your take. What's your actual call for ${currentMatch.homeTeam} vs ${currentMatch.awayTeam}?`
      : mode === 'oracle'
        ? 'Select a match first — then I\'ll predict what you\'ll say before you say it.'
        : mode === 'roast'
          ? 'Defend yourself. Or don\'t.'
          : 'Talk football. I\'m building your profile...'

  const canSend = text.trim().length > 0 && !isLoading && !disabled

  return (
    <div className="mi">
      {/* Oracle hint — shown when prediction is ready */}
      {mode === 'oracle' && oraclePrediction && !oraclePrediction.isFirstSession && (
        <div className="mi__oracle-hint" aria-live="polite">
          <span className="mi__oracle-icon" aria-hidden="true">▲</span>
          Oracle has predicted your take — see above
        </div>
      )}

      {/* No match selected in oracle mode */}
      {mode === 'oracle' && !currentMatch && (
        <div className="mi__no-match" aria-live="polite">
          Select a match from the sidebar to activate Oracle mode
        </div>
      )}

      <div className="mi__row">
        <textarea
          ref={textareaRef}
          className="mi__textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || isLoading}
          rows={1}
          aria-label="Chat message"
          aria-describedby={mode === 'oracle' && oraclePrediction ? 'oracle-hint' : undefined}
        />
        <button
          className={`mi__send ${canSend ? 'mi__send--active' : ''}`}
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
          title="Send (Enter)"
        >
          {isLoading ? (
            <span className="mi__spinner" aria-hidden="true" />
          ) : (
            <span aria-hidden="true">↑</span>
          )}
        </button>
      </div>

      <div className="mi__hint">
        <span>Enter to send · Shift+Enter for new line</span>
        {mode === 'oracle' && currentMatch && (
          <span className="mi__match-label">
            {currentMatch.homeFlag} {currentMatch.homeTeam} vs {currentMatch.awayTeam} {currentMatch.awayFlag}
          </span>
        )}
      </div>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .mi {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    background: var(--bg-surface);
    border-top: 1px solid var(--border);
    flex-shrink: 0;
  }

  .mi__oracle-hint {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    font-size: 11px;
    color: var(--mode-oracle-text);
    font-family: var(--font-mono);
    padding: var(--space-1) var(--space-2);
    background: rgba(46,125,50,0.08);
    border-radius: var(--radius-sm);
  }

  .mi__oracle-icon { font-size: 9px; }

  .mi__no-match {
    font-size: 11px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    padding: var(--space-1) 0;
  }

  .mi__row {
    display: flex;
    align-items: flex-end;
    gap: var(--space-2);
  }

  .mi__textarea {
    flex: 1;
    padding: var(--space-3) var(--space-3);
    font-size: 14px;
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    color: var(--text-primary);
    resize: none;
    line-height: 1.5;
    max-height: 120px;
    overflow-y: auto;
    outline: none;
    transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    field-sizing: content;
  }

  .mi__textarea:focus {
    border-color: var(--accent-dim);
    box-shadow: var(--focus-ring);
  }

  .mi__textarea:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .mi__send {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-strong);
    background: var(--bg-raised);
    color: var(--text-tertiary);
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    transition: background var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
  }

  .mi__send--active {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }

  .mi__send:disabled { opacity: 0.4; cursor: not-allowed; }
  .mi__send:focus-visible { box-shadow: var(--focus-ring); outline: none; }

  .mi__spinner {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: mi-spin 0.6s linear infinite;
  }

  @keyframes mi-spin { to { transform: rotate(360deg); } }

  .mi__hint {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    padding: 0 var(--space-1);
  }

  .mi__match-label {
    color: var(--mode-oracle-text);
    font-size: 10px;
  }
`

export default MessageInput
