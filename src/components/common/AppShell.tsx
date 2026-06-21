import { type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MemoryStatsBar } from './MemoryStatsBar'
import { WalletConnect } from '@/components/wallet/WalletConnect'
import { useMemWal } from '@/hooks/useMemWal'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation()
  /* Drive MemWal lifecycle — init + hydrate stores when wallet connects */
  useMemWal()

  return (
    <div className="shell">
      {/* ── Top header ── */}
      <header className="shell__header">
        <Link to="/" className="shell__logo" aria-label="World Cup Oracle home">
          <span className="shell__logo-icon" aria-hidden="true">⚽</span>
          <span className="shell__logo-text">
            WORLD CUP <em>ORACLE</em>
          </span>
        </Link>

        {/* Centre nav */}
        <nav className="shell__nav" aria-label="Main navigation">
          <Link
            to="/chat"
            className={`shell__nav-link ${location.pathname === '/chat' ? 'shell__nav-link--active' : ''}`}
          >
            Oracle
          </Link>
          <Link
            to="/history"
            className={`shell__nav-link ${location.pathname === '/history' ? 'shell__nav-link--active' : ''}`}
          >
            History
          </Link>
        </nav>

        {/* Wallet button — right side */}
        <div className="shell__actions">
          <WalletConnect />
        </div>
      </header>

      {/* ── Memory stats ticker ── */}
      <MemoryStatsBar />

      {/* ── Page content ── */}
      <main className="shell__main">
        {children}
      </main>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .shell {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: var(--bg-base);
  }

  .shell__header {
    height: var(--header-height);
    display: flex;
    align-items: center;
    gap: var(--space-6);
    padding: 0 var(--space-6);
    border-bottom: 1px solid var(--border);
    background: var(--bg-surface);
    position: sticky;
    top: 0;
    z-index: var(--z-overlay);
    flex-shrink: 0;
  }

  .shell__logo {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    text-decoration: none;
    flex-shrink: 0;
  }

  .shell__logo-icon {
    font-size: 18px;
  }

  .shell__logo-text {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .shell__logo-text em {
    font-style: normal;
    color: var(--accent-text);
  }

  .shell__nav {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex: 1;
  }

  .shell__nav-link {
    padding: 5px 12px;
    border-radius: var(--radius-md);
    font-size: 13px;
    color: var(--text-secondary);
    text-decoration: none;
    transition:
      color var(--transition-fast),
      background var(--transition-fast);
    font-weight: 500;
  }

  .shell__nav-link:hover {
    color: var(--text-primary);
    background: var(--bg-raised);
  }

  .shell__nav-link--active {
    color: var(--accent-text);
    background: rgba(46, 125, 50, 0.08);
  }

  .shell__actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .shell__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  @media (max-width: 768px) {
    .shell__header {
      padding: 0 var(--space-3);
      gap: var(--space-3);
    }

    .shell__nav { display: none; }

    .shell__logo-text { font-size: 11px; }
  }
`

export default AppShell
