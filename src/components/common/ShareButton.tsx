/* ============================================================
   SHARE BUTTON
   Two actions: copy URL (clipboard) + X/Twitter share intent.
   Used in PublicTwinPage (full row) and FanTwinPanel (compact).
   ============================================================ */

import { useState, useCallback } from 'react'

interface ShareButtonProps {
  url: string
  personalityName: string
  compact?: boolean
}

export function ShareButton({ url, personalityName, compact = false }: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* Clipboard API unavailable — fail silently, button stays as "Copy" */
    }
  }, [url])

  const handleTweet = useCallback(() => {
    const text = `My @WalrusProtocol Fan Twin says I'm a ${personalityName}.\nRoast me. 🔮⚽\n${url}\n#WorldCupOracle #Walrus`
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(tweetUrl, '_blank', 'noopener,noreferrer')
  }, [url, personalityName])

  return (
    <div className={`sb ${compact ? 'sb--compact' : ''}`}>
      <button className="sb__btn sb__btn--copy" onClick={handleCopy} aria-label="Copy share link">
        <span className="sb__icon" aria-hidden="true">{copied ? '✓' : '⎘'}</span>
        {copied ? 'Copied!' : 'Copy Link'}
      </button>
      <button className="sb__btn sb__btn--x" onClick={handleTweet} aria-label="Share on X">
        <span className="sb__icon" aria-hidden="true">𝕏</span>
        Share
      </button>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .sb {
    display: flex;
    gap: var(--space-2);
  }

  .sb--compact {
    flex-direction: column;
  }

  .sb__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 16px;
    border-radius: var(--radius-md);
    font-size: 12px;
    font-weight: 500;
    font-family: var(--font-sans);
    cursor: pointer;
    border: 1px solid var(--border-strong);
    background: var(--bg-raised);
    color: var(--text-primary);
    transition:
      background var(--transition-fast),
      border-color var(--transition-fast),
      color var(--transition-fast);
    flex: 1;
  }

  .sb__btn:hover {
    background: var(--bg-hover);
    border-color: var(--accent-dim);
  }

  .sb__btn--copy:hover {
    color: var(--accent-text);
  }

  .sb__btn--x:hover {
    color: var(--text-primary);
    border-color: var(--text-tertiary);
  }

  .sb__icon {
    font-size: 13px;
    line-height: 1;
  }

  .sb__btn:focus-visible {
    box-shadow: var(--focus-ring);
    outline: none;
  }
`

export default ShareButton
