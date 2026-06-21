/* ============================================================
   WalletConnect
   Full connect/disconnect widget with network indicator.
   Uses useWallet() hook — not raw dapp-kit calls.
   ============================================================ */

import { useWallet } from '@/hooks/useWallet'
import { useMemoryStore } from '@/stores/memoryStore'

export function WalletConnect() {
  const { address, shortAddress, isConnected, network, connect, disconnect, isConnecting } =
    useWallet()
  const memWalHealth = useMemoryStore((s) => s.memWalHealth)

  /* ── Disconnected state ── */
  if (!isConnected) {
    return (
      <button
        className="wc-btn wc-btn--connect"
        onClick={connect}
        disabled={isConnecting}
        aria-label="Connect Sui wallet"
      >
        {isConnecting ? (
          <>
            <span className="wc-btn__spinner" aria-hidden="true" />
            Connecting...
          </>
        ) : (
          'Connect Wallet'
        )}
        <style>{styles}</style>
      </button>
    )
  }

  /* ── Connected state ── */
  return (
    <div className="wc-connected">
      {/* Network indicator */}
      <div className="wc-network" title={`${network} · MemWal ${memWalHealth.isReady ? 'connected' : 'offline'}`}>
        <span
          className="wc-network__dot"
          data-memwal={memWalHealth.isReady ? 'ready' : 'offline'}
          aria-hidden="true"
        />
        <span className="wc-network__label">{network}</span>
      </div>

      {/* Address + disconnect */}
      <button
        className="wc-btn wc-btn--connected"
        onClick={disconnect}
        title={`${address ?? ''} — click to disconnect`}
        aria-label={`Disconnect wallet ${shortAddress ?? ''}`}
      >
        <span className="wc-btn__address">{shortAddress}</span>
      </button>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .wc-connected {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .wc-network {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    background: var(--bg-raised);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    cursor: default;
  }

  .wc-network__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    flex-shrink: 0;
  }

  .wc-network__dot[data-memwal="offline"] {
    background: var(--status-amber);
  }

  .wc-network__label {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .wc-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px;
    border-radius: var(--radius-md);
    font-size: 12px;
    font-family: var(--font-mono);
    font-weight: 500;
    cursor: pointer;
    border: 1px solid;
    transition:
      background var(--transition-fast),
      border-color var(--transition-fast),
      color var(--transition-fast),
      opacity var(--transition-fast);
  }

  .wc-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .wc-btn:focus-visible {
    box-shadow: var(--focus-ring);
    outline: none;
  }

  .wc-btn--connect {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }

  .wc-btn--connect:not(:disabled):hover {
    background: var(--accent-dim);
    border-color: var(--accent-dim);
  }

  .wc-btn--connected {
    background: var(--bg-raised);
    border-color: var(--border-strong);
    color: var(--text-secondary);
  }

  .wc-btn--connected:hover {
    background: rgba(198, 40, 40, 0.08);
    border-color: var(--status-wrong);
    color: var(--status-wrong);
  }

  .wc-btn__spinner {
    display: inline-block;
    width: 10px;
    height: 10px;
    border: 1.5px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: wc-spin 0.6s linear infinite;
  }

  @keyframes wc-spin {
    to { transform: rotate(360deg); }
  }

  .wc-btn__address {
    font-variant-numeric: tabular-nums;
  }
`

export default WalletConnect
