import { useChatStore } from '@/stores/chatStore'
import { MODE_OPTIONS } from '@/types/chat.types'
import type { OracleMode } from '@/types/memory.types'

interface ModeSwitcherProps {
  onChange?: (mode: OracleMode) => void
  compact?: boolean
}

export function ModeSwitcher({ onChange, compact = false }: ModeSwitcherProps) {
  const currentMode = useChatStore((s) => s.currentMode)
  const setMode     = useChatStore((s) => s.setMode)

  function handleSelect(mode: OracleMode) {
    setMode(mode)
    onChange?.(mode)
  }

  return (
    <div
      className={`mode-switcher ${compact ? 'mode-switcher--compact' : ''}`}
      role="tablist"
      aria-label="Oracle mode"
    >
      {MODE_OPTIONS.map((opt) => {
        const active = currentMode === opt.id
        return (
          <button
            key={opt.id}
            role="tab"
            aria-selected={active}
            data-mode={opt.id}
            data-active={active}
            onClick={() => handleSelect(opt.id)}
            className={`mode-tab ${active ? 'mode-tab--active' : ''}`}
            title={opt.description}
          >
            <span className="mode-tab__label">{opt.label}</span>
            {!compact && (
              <span className="mode-tab__desc">{opt.description}</span>
            )}
          </button>
        )
      })}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .mode-switcher {
    display: flex;
    gap: 2px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 3px;
    width: fit-content;
  }

  .mode-tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 18px;
    border-radius: var(--radius-md);
    border: none;
    background: transparent;
    cursor: pointer;
    transition:
      background var(--transition-fast),
      color var(--transition-fast);
    min-width: 90px;
  }

  .mode-tab__label {
    font-size: 12px;
    font-weight: 600;
    font-family: var(--font-sans);
    color: var(--text-secondary);
    letter-spacing: 0.02em;
    transition: color var(--transition-fast);
  }

  .mode-tab__desc {
    font-size: 10px;
    color: var(--text-tertiary);
    font-family: var(--font-sans);
    white-space: nowrap;
  }

  /* Active states per mode */
  .mode-tab--active[data-mode="twin"] {
    background: rgba(83, 74, 183, 0.15);
  }
  .mode-tab--active[data-mode="twin"] .mode-tab__label {
    color: var(--mode-twin-text);
  }

  .mode-tab--active[data-mode="roast"] {
    background: rgba(216, 90, 48, 0.15);
  }
  .mode-tab--active[data-mode="roast"] .mode-tab__label {
    color: var(--mode-roast-text);
  }

  .mode-tab--active[data-mode="oracle"] {
    background: rgba(46, 125, 50, 0.15);
  }
  .mode-tab--active[data-mode="oracle"] .mode-tab__label {
    color: var(--mode-oracle-text);
  }

  .mode-tab:not(.mode-tab--active):hover {
    background: var(--bg-raised);
  }

  .mode-tab:not(.mode-tab--active):hover .mode-tab__label {
    color: var(--text-primary);
  }

  /* Compact variant — no descriptions, smaller padding */
  .mode-switcher--compact .mode-tab {
    padding: 5px 12px;
    min-width: unset;
  }

  .mode-switcher--compact .mode-tab__desc {
    display: none;
  }

  @media (max-width: 768px) {
    .mode-tab {
      padding: 6px 12px;
      min-width: 72px;
    }
    .mode-tab__desc {
      display: none;
    }
  }
`

export default ModeSwitcher
