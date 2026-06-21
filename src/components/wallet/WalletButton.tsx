import { useCurrentAccount, useConnectWallet, useDisconnectWallet, useWallets } from '@mysten/dapp-kit'
import { useEffect } from 'react'
import { useUserStore } from '@/stores/userStore'
import { useChatStore } from '@/stores/chatStore'
import { useMemoryStore } from '@/stores/memoryStore'

/* ============================================================
   WALLET BUTTON
   Handles connect / disconnect.
   On connect: sets address in userStore.
   On disconnect: resets all stores.
   MemWal hydration happens in Phase 2 (useMemWal hook).
   ============================================================ */

export function WalletButton() {
  const account      = useCurrentAccount()
  const wallets      = useWallets()
  const { mutate: connectWallet }    = useConnectWallet()
  const { mutate: disconnectWallet } = useDisconnectWallet()

  const setAddress    = useUserStore((s) => s.setAddress)
  const disconnect    = useUserStore((s) => s.disconnect)
  const resetChat     = useChatStore((s) => s.reset)
  const resetMemory   = useMemoryStore((s) => s.reset)

  /* Sync wallet address → userStore */
  useEffect(() => {
    if (account?.address) {
      setAddress(account.address)
    }
  }, [account?.address, setAddress])

  function handleConnect() {
    const suiWallet = wallets.find(
      (w) => w.name === 'Sui Wallet' || w.name.toLowerCase().includes('sui')
    ) ?? wallets[0]
    if (suiWallet) {
      connectWallet({ wallet: suiWallet })
    }
  }

  function handleDisconnect() {
    disconnectWallet()
    disconnect()
    resetChat()
    resetMemory()
  }

  /* ── Disconnected ── */
  if (!account) {
    return (
      <button className="wallet-btn wallet-btn--connect" onClick={handleConnect}>
        Connect Wallet
        <style>{styles}</style>
      </button>
    )
  }

  /* ── Connected ── */
  const short = `${account.address.slice(0, 6)}...${account.address.slice(-4)}`

  return (
    <button
      className="wallet-btn wallet-btn--connected"
      onClick={handleDisconnect}
      title={`Disconnect ${account.address}`}
    >
      <span className="wallet-btn__dot" aria-hidden="true" />
      <span className="wallet-btn__address">{short}</span>
      <style>{styles}</style>
    </button>
  )
}

const styles = `
  .wallet-btn {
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
      color var(--transition-fast);
  }

  .wallet-btn--connect {
    background: var(--accent);
    border-color: var(--accent);
    color: #fff;
  }

  .wallet-btn--connect:hover {
    background: var(--accent-dim);
    border-color: var(--accent-dim);
  }

  .wallet-btn--connected {
    background: var(--bg-raised);
    border-color: var(--border-strong);
    color: var(--text-secondary);
  }

  .wallet-btn--connected:hover {
    background: rgba(198, 40, 40, 0.08);
    border-color: var(--status-wrong);
    color: var(--status-wrong);
  }

  .wallet-btn--connected:hover .wallet-btn__dot {
    background: var(--status-wrong);
  }

  .wallet-btn__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    flex-shrink: 0;
    transition: background var(--transition-fast);
  }

  .wallet-btn__address {
    font-variant-numeric: tabular-nums;
  }
`

export default WalletButton
