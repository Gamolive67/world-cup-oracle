import { useEffect } from 'react'
import { useChat } from '@/hooks/useChat'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'
import { MatchSelector } from './MatchSelector'
import { ModeSwitcher } from '@/components/common/ModeSwitcher'
import { MemoryTimeline } from '@/components/memory/MemoryTimeline'
import { OraclePanel } from '@/components/modes/OraclePanel'
import { RoastPanel } from '@/components/modes/RoastPanel'
import { FanTwinPanel } from '@/components/modes/FanTwinPanel'
import { useTwinPipeline } from '@/hooks/useTwinPipeline'
import { useUserStore } from '@/stores/userStore'
import { useMemoryStore } from '@/stores/memoryStore'
import type { MatchFixture } from '@/types/prediction.types'

export function ChatContainer() {
  const {
    messages,
    currentMode,
    currentMatch,
    isLoading,
    oraclePrediction,
    send,
    switchMode,
    setMatch,
    walletAddress,
    isPredicting,
    predictionError,
    comparison,
    roastBundle,
    isLoadingRoast,
  } = useChat()

  const { sessionCount, traitSignalCount } = useUserStore()
  const memWalHealth = useMemoryStore((s) => s.memWalHealth)

  /* Background Twin generation pipeline — fires on tab-hide / route-away */
  useTwinPipeline(walletAddress)

  /* Announce mode on first render */
  useEffect(() => {
    if (messages.length === 0) {
      switchMode(currentMode)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="chat-container">

      {/* ── Sidebar ── */}
      <aside className="chat-sidebar" aria-label="Oracle sidebar">

        {/* Mode switcher */}
        <div className="sidebar-section sidebar-section--mode">
          <span className="sidebar-label">MODE</span>
          <ModeSwitcher compact onChange={switchMode} />
        </div>

        {/* Match selector */}
        <div className="sidebar-section">
          <span className="sidebar-label">FIXTURE</span>
          <MatchSelector
            value={currentMatch}
            onChange={(m: MatchFixture | null) => setMatch(m)}
            compact
          />
        </div>

        {/* Mode-specific panel */}
        <div className="sidebar-section sidebar-section--panel">
          {currentMode === 'oracle' && (
            <OraclePanel
              prediction={oraclePrediction}
              currentMatch={currentMatch}
              sessionCount={sessionCount}
              isPredicting={isPredicting}
              predictionError={predictionError}
              comparison={comparison}
            />
          )}
          {currentMode === 'roast' && (
            <RoastPanel
              sessionCount={sessionCount}
              roastBundle={roastBundle ?? null}
              isLoading={isLoadingRoast}
            />
          )}
          {currentMode === 'twin' && (
            <FanTwinPanel walletAddress={walletAddress} sessionCount={sessionCount} />
          )}
        </div>

        {/* Memory timeline */}
        <div className="sidebar-section sidebar-section--timeline">
          <span className="sidebar-label">MEMORY TIMELINE</span>
          <MemoryTimeline compact maxItems={15} />
        </div>

        {/* MemWal status footer */}
        <div className="sidebar-footer">
          <span
            className="sidebar-memwal-dot"
            data-ready={memWalHealth.isReady}
            title={memWalHealth.isReady ? 'Walrus Memory connected' : (memWalHealth.error ?? 'Offline — using local fallback')}
            aria-hidden="true"
          />
          <span className="sidebar-memwal-label">
            {memWalHealth.isReady ? 'Walrus Memory' : 'Local fallback'}
          </span>
          <span className="sidebar-session-count">
            {sessionCount} session{sessionCount !== 1 ? 's' : ''} · {traitSignalCount} traits
          </span>
        </div>
      </aside>

      {/* ── Main chat area ── */}
      <section className="chat-main" aria-label="Oracle chat">

        {/* Empty state */}
        {messages.length === 0 && (
          <div className="chat-empty">
            <div className={`mode-badge mode-badge--${currentMode}`}>{currentMode}</div>
            <h2 className="chat-empty__title">
              {currentMode === 'oracle'
                ? currentMatch
                  ? `I'm ready. I already know what you'll say about ${currentMatch.homeTeam} vs ${currentMatch.awayTeam}.`
                  : 'Select a fixture — I\'ll predict your prediction before you make it.'
                : currentMode === 'twin'
                  ? sessionCount === 0
                    ? 'First session. Building your profile from scratch.'
                    : `Session ${sessionCount}. ${traitSignalCount} trait${traitSignalCount !== 1 ? 's' : ''} in memory.`
                  : sessionCount < 2
                    ? 'Not enough history yet. Make some predictions first.'
                    : `${sessionCount} sessions of material. I have receipts.`}
            </h2>
          </div>
        )}

        {/* Message log */}
        <MessageList messages={messages} roastBundle={roastBundle ?? null} />

        {/* Input */}
        <MessageInput
          onSend={send}
          isLoading={isLoading}
          mode={currentMode}
          currentMatch={currentMatch}
          oraclePrediction={oraclePrediction}
          disabled={!walletAddress}
        />
      </section>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .chat-container {
    display: flex;
    height: calc(100vh - var(--header-height) - 32px);
    overflow: hidden;
  }

  /* ── Sidebar ── */
  .chat-sidebar {
    width: var(--sidebar-width);
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--border);
    background: var(--bg-surface);
    overflow: hidden;
  }

  .sidebar-section {
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .sidebar-section--panel {
    flex-shrink: 0;
  }

  .sidebar-section--timeline {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    border-bottom: none;
  }

  .sidebar-label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    flex-shrink: 0;
  }

  .sidebar-footer {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-4);
    border-top: 1px solid var(--border);
    flex-shrink: 0;
    background: var(--bg-base);
  }

  .sidebar-memwal-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--status-pending);
    flex-shrink: 0;
  }
  .sidebar-memwal-dot[data-ready="true"] { background: var(--accent); }

  .sidebar-memwal-label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    flex: 1;
  }

  .sidebar-session-count {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
  }

  /* ── Main ── */
  .chat-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .chat-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: var(--space-8);
    text-align: center;
  }

  .chat-empty__title {
    font-size: 18px;
    color: var(--text-primary);
    font-weight: 600;
    max-width: 400px;
    line-height: 1.4;
  }

  @media (max-width: 768px) {
    .chat-sidebar { display: none; }
  }
`

export default ChatContainer
