/* ============================================================
   PUBLIC TWIN PAGE — /twin/:blobId
   No wallet required. Fetches PublicTwinCard from Walrus
   aggregator by blobId via layer4-public.getPublicTwin().

   Loading: skeleton matching TwinCard's exact dimensions (no layout shift)
   Error:   "This fan hasn't built their Twin yet"
   Success: full TwinCard + ShareButton row
   Meta:    document.title + meta description updated via useEffect
   ============================================================ */

import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPublicTwin } from '@/lib/memory/layer4-public'
import { TwinCard } from '@/components/twin/TwinCard'
import { ShareButton } from '@/components/common/ShareButton'
import { Button } from '@/components/common/Button'
import type { PublicTwinCard } from '@/types/memory.types'

type LoadState = 'loading' | 'success' | 'error' | 'invalid'

export default function PublicTwinPage() {
  const { blobId } = useParams<{ blobId: string }>()
  const [state, setState] = useState<LoadState>('loading')
  const [card, setCard]   = useState<PublicTwinCard | null>(null)

  /* ── Fetch on mount ── */
  useEffect(() => {
    if (!blobId) {
      setState('invalid')
      return
    }

    let cancelled = false
    setState('loading')

    void getPublicTwin(blobId).then((result) => {
      if (cancelled) return
      if (result) {
        setCard(result)
        setState('success')
      } else {
        setState('error')
      }
    })

    return () => { cancelled = true }
  }, [blobId])

  /* ── Meta tags ── */
  useEffect(() => {
    const prevTitle = document.title
    const metaDesc = document.querySelector('meta[name="description"]')
    const prevDesc = metaDesc?.getAttribute('content') ?? ''

    if (state === 'success' && card) {
      document.title = `${card.personality.displayName} — World Cup Oracle`
      metaDesc?.setAttribute(
        'content',
        `${card.personality.displayName}'s Fan Twin: ${card.accuracyStats.totalPredictions} predictions tracked, ` +
        `${card.personality.traits.length} trait signals. Built on Walrus Memory.`
      )
    }

    return () => {
      document.title = prevTitle
      metaDesc?.setAttribute('content', prevDesc)
    }
  }, [state, card])

  return (
    <div className="twin-public">
      {/* ── Standalone header — no AppShell, no wallet ── */}
      <header className="twin-public__header">
        <Link to="/" className="twin-public__logo">
          <span aria-hidden="true">⚽</span>
          <span className="twin-public__logo-text">WORLD CUP <em>ORACLE</em></span>
        </Link>
      </header>

      <main className="twin-public__main">
        {/* ── Loading: skeleton matching TwinCard dimensions ── */}
        {state === 'loading' && (
          <div className="tc tc--public twin-skeleton" aria-label="Loading Fan Twin">
            <div className="twin-skeleton__header">
              <div className="skeleton twin-skeleton__avatar" />
              <div className="twin-skeleton__header-text">
                <div className="skeleton skeleton--heading" />
                <div className="skeleton skeleton--text-short" />
              </div>
            </div>
            <div className="twin-skeleton__stats">
              <div className="skeleton skeleton--text" />
              <div className="skeleton skeleton--text" />
              <div className="skeleton skeleton--text" />
            </div>
            <div className="skeleton skeleton--text" />
            <div className="skeleton skeleton--text" />
            <div className="skeleton skeleton--text-short" />
            <div className="skeleton skeleton--card" style={{ height: 60 }} />
          </div>
        )}

        {/* ── Invalid blobId (no param) ── */}
        {state === 'invalid' && (
          <div className="twin-empty">
            <span className="twin-empty__icon" aria-hidden="true">⚠</span>
            <h1 className="twin-empty__title">Invalid link</h1>
            <p className="twin-empty__desc">This Fan Twin link is malformed or incomplete.</p>
            <Link to="/"><Button variant="primary">Go to Oracle</Button></Link>
          </div>
        )}

        {/* ── Error: card not found on Walrus ── */}
        {state === 'error' && (
          <div className="twin-empty">
            <span className="twin-empty__icon" aria-hidden="true">◈</span>
            <h1 className="twin-empty__title">This fan hasn't built their Twin yet</h1>
            <p className="twin-empty__desc">
              Play World Cup Oracle to build your own prediction DNA — permanently
              stored on Walrus, shareable with one link.
            </p>
            <Link to="/"><Button variant="primary">Build your Fan Twin</Button></Link>
          </div>
        )}

        {/* ── Success: full TwinCard + share row ── */}
        {state === 'success' && card && (
          <div className="twin-success">
            <TwinCard
              personality={card.personality}
              predictions={card.recentPredictions}
              accuracyStats={card.accuracyStats}
              isPublic
            />
            <ShareButton
              url={typeof window !== 'undefined' ? window.location.href : ''}
              personalityName={card.personality.displayName}
            />
            <Link to="/" className="twin-success__cta">
              <Button variant="secondary" size="sm" fullWidth>
                Build your own Fan Twin
              </Button>
            </Link>
          </div>
        )}
      </main>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .twin-public {
    min-height: 100vh;
    background: var(--bg-base);
    display: flex;
    flex-direction: column;
  }

  .twin-public__header {
    height: var(--header-height);
    display: flex;
    align-items: center;
    padding: 0 var(--space-6);
    border-bottom: 1px solid var(--border);
    background: var(--bg-surface);
    flex-shrink: 0;
  }

  .twin-public__logo {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    text-decoration: none;
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .twin-public__logo em {
    font-style: normal;
    color: var(--accent-text);
  }

  .twin-public__main {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-8) var(--space-4);
  }

  /* ── Success layout ── */
  .twin-success {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: 100%;
    max-width: 480px;
  }

  .twin-success__cta {
    text-decoration: none;
  }

  /* ── Empty/error states ── */
  .twin-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    text-align: center;
    max-width: 420px;
  }

  .twin-empty__icon {
    font-size: 32px;
    color: var(--text-tertiary);
  }

  .twin-empty__title {
    font-size: 20px;
    color: var(--text-primary);
    font-weight: 600;
  }

  .twin-empty__desc {
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }

  /* ── Loading skeleton — matches TwinCard's exact dimensions ── */
  .twin-skeleton {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: 100%;
  }

  .twin-skeleton__header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .twin-skeleton__avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .twin-skeleton__header-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .twin-skeleton__stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    padding: var(--space-3) 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
`
