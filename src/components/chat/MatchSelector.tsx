import { useState, useRef, useEffect } from 'react'
import { ALL_FIXTURES } from '@/lib/fixtures/worldcup2026'
import { fetchLiveFixtures } from '@/lib/fixtures/liveFixtures'
import { formatISODay, stageLabel } from '@/utils/formatters'
import type { MatchFixture } from '@/types/prediction.types'

interface MatchSelectorProps {
  value: MatchFixture | null
  onChange: (match: MatchFixture | null) => void
  compact?: boolean
}

export function MatchSelector({ value, onChange, compact = false }: MatchSelectorProps) {
  const [open, setOpen]         = useState(false)
  const [query, setQuery]       = useState('')
  const [fixtures, setFixtures] = useState<MatchFixture[]>(ALL_FIXTURES)
  const [loading, setLoading]   = useState(false)
  const [isLive, setIsLive]     = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  /* Fetch live fixtures on mount */
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchLiveFixtures()
      .then((data) => {
        if (cancelled) return
        setFixtures(data)
        setIsLive(data !== ALL_FIXTURES && data.length > 0)
      })
      .catch(() => {
        if (!cancelled) setFixtures(ALL_FIXTURES)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  /* Close on outside click */
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  /* Filter fixtures */
  const now = Date.now()

  const filtered = query.trim().length > 1
    ? fixtures.filter((f) =>
        f.homeTeam.toLowerCase().includes(query.toLowerCase()) ||
        f.awayTeam.toLowerCase().includes(query.toLowerCase()) ||
        (f.group?.toLowerCase().includes(query.toLowerCase()) ?? false)
      ).slice(0, 30)
    : [...fixtures]
        .sort((a, b) => {
          // Sort: live/recent first, then upcoming, then past
          const aTime = new Date(a.kickoffUTC).getTime()
          const bTime = new Date(b.kickoffUTC).getTime()
          const aRecent = Math.abs(aTime - now)
          const bRecent = Math.abs(bTime - now)
          return aRecent - bRecent
        })
        .slice(0, 40)

  /* Group by stage for display */
  const byStage = filtered.reduce<Record<string, MatchFixture[]>>((acc, f) => {
    const key = f.stage
    if (!acc[key]) acc[key] = []
    acc[key]!.push(f)
    return acc
  }, {})

  const stageOrder = ['group', 'r32', 'r16', 'qf', 'sf', '3rd', 'final']

  return (
    <div className="ms" ref={ref}>
      {/* Trigger */}
      <button
        className={`ms__trigger ${compact ? 'ms__trigger--compact' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {value ? (
          <span className="ms__selected">
            <span className="ms__flags">{value.homeFlag} {value.awayFlag}</span>
            <span className="ms__teams">{value.homeTeam} vs {value.awayTeam}</span>
          </span>
        ) : (
          <span className="ms__placeholder">
            {loading ? 'Loading matches...' : 'Select a match'}
          </span>
        )}
        <span className="ms__right">
          {isLive && !loading && (
            <span className="ms__live-badge">● LIVE</span>
          )}
          <span className="ms__chevron" aria-hidden="true">{open ? '▲' : '▼'}</span>
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="ms__dropdown" role="listbox" aria-label="Select a match">
          {/* Header */}
          <div className="ms__header">
            <span className="ms__header-label">
              {isLive ? '🔴 Live data from worldcup26.ir' : '📋 Static fixture list'}
            </span>
            {loading && <span className="ms__header-loading">refreshing…</span>}
          </div>

          {/* Search */}
          <div className="ms__search-wrap">
            <input
              className="ms__search"
              type="text"
              placeholder="Search team or group..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              aria-label="Search fixtures"
            />
          </div>

          {/* Clear */}
          {value && (
            <button
              className="ms__clear"
              onClick={() => { onChange(null); setOpen(false) }}
            >
              Clear selection
            </button>
          )}

          {/* Fixture list */}
          <div className="ms__list">
            {stageOrder.map((stage) => {
              const stageFixtures = byStage[stage]
              if (!stageFixtures || stageFixtures.length === 0) return null
              return (
                <div key={stage} className="ms__group">
                  <div className="ms__group-label">{stageLabel(stage)}</div>
                  {stageFixtures.map((f) => {
                    const isPast    = new Date(f.kickoffUTC).getTime() < now && !f.result
                    const isToday   = Math.abs(new Date(f.kickoffUTC).getTime() - now) < 24 * 60 * 60 * 1000
                    return (
                      <button
                        key={f.id}
                        className={`ms__item ${value?.id === f.id ? 'ms__item--selected' : ''} ${isToday ? 'ms__item--today' : ''}`}
                        role="option"
                        aria-selected={value?.id === f.id}
                        onClick={() => { onChange(f); setOpen(false); setQuery('') }}
                      >
                        <span className="ms__item-flags">{f.homeFlag} {f.awayFlag}</span>
                        <span className="ms__item-body">
                          <span className="ms__item-teams">
                            {f.homeTeam} <span className="ms__item-vs">vs</span> {f.awayTeam}
                          </span>
                          <span className="ms__item-meta">
                            {formatISODay(f.kickoffUTC)} · {f.stadiumCity}
                            {f.result && <span className="ms__item-result"> · {f.result}</span>}
                            {isToday && !f.result && <span className="ms__item-today-badge"> · TODAY</span>}
                          </span>
                        </span>
                        {f.result
                          ? <span className="ms__item-done">FT</span>
                          : isPast
                            ? <span className="ms__item-tbd">TBD</span>
                            : isToday
                              ? <span className="ms__item-today-ft">TODAY</span>
                              : null
                        }
                      </button>
                    )
                  })}
                </div>
              )
            })}
            {filtered.length === 0 && (
              <div className="ms__empty">No matches found</div>
            )}
          </div>
        </div>
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .ms { position: relative; width: 100%; }

  .ms__trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    cursor: pointer;
    text-align: left;
    transition: border-color var(--transition-fast);
  }
  .ms__trigger:hover { border-color: var(--accent-dim); }
  .ms__trigger--compact { padding: var(--space-1) var(--space-2); }
  .ms__trigger:focus-visible { box-shadow: var(--focus-ring); outline: none; }

  .ms__selected { display: flex; align-items: center; gap: var(--space-2); min-width: 0; flex: 1; }
  .ms__flags { font-size: 14px; flex-shrink: 0; }
  .ms__teams { font-size: 12px; color: var(--text-primary); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ms__placeholder { font-size: 12px; color: var(--text-tertiary); flex: 1; }

  .ms__right { display: flex; align-items: center; gap: var(--space-2); flex-shrink: 0; }
  .ms__live-badge { font-family: var(--font-mono); font-size: 9px; color: #e53935; letter-spacing: 0.05em; animation: ms-pulse 2s infinite; }
  @keyframes ms-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
  .ms__chevron { font-size: 9px; color: var(--text-tertiary); }

  .ms__dropdown {
    position: absolute;
    top: calc(100% + 4px);
    left: 0; right: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    z-index: var(--z-overlay);
    box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    display: flex;
    flex-direction: column;
    max-height: 400px;
  }

  .ms__header { display: flex; align-items: center; justify-content: space-between; padding: var(--space-1) var(--space-3); border-bottom: 1px solid var(--border); flex-shrink: 0; }
  .ms__header-label { font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); }
  .ms__header-loading { font-family: var(--font-mono); font-size: 10px; color: var(--accent-text); }

  .ms__search-wrap { padding: var(--space-2); border-bottom: 1px solid var(--border); flex-shrink: 0; }
  .ms__search { width: 100%; padding: var(--space-2) var(--space-3); font-size: 12px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text-primary); outline: none; }
  .ms__search:focus { border-color: var(--accent); }

  .ms__clear { padding: var(--space-1) var(--space-3); font-size: 11px; color: #e53935; background: transparent; border: none; cursor: pointer; text-align: left; border-bottom: 1px solid var(--border); flex-shrink: 0; }
  .ms__clear:hover { background: var(--bg-raised); }

  .ms__list { overflow-y: auto; flex: 1; }
  .ms__group { display: flex; flex-direction: column; }
  .ms__group-label { padding: var(--space-1) var(--space-3); font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); letter-spacing: 0.1em; text-transform: uppercase; background: var(--bg-base); position: sticky; top: 0; }

  .ms__item {
    display: flex; align-items: center; gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: transparent; border: none;
    cursor: pointer; text-align: left; width: 100%;
    transition: background var(--transition-fast);
  }
  .ms__item:hover { background: var(--bg-raised); }
  .ms__item--selected { background: rgba(46,125,50,0.08); }
  .ms__item--today { border-left: 2px solid var(--accent); }

  .ms__item-flags { font-size: 14px; flex-shrink: 0; }
  .ms__item-body { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
  .ms__item-teams { font-size: 12px; color: var(--text-primary); font-weight: 500; }
  .ms__item-vs { color: var(--text-tertiary); font-weight: 400; }
  .ms__item-meta { font-size: 10px; color: var(--text-tertiary); font-family: var(--font-mono); }
  .ms__item-result { color: var(--accent-text); }
  .ms__item-today-badge { color: var(--accent-text); font-weight: 600; }

  .ms__item-done { font-family: var(--font-mono); font-size: 10px; color: var(--accent-text); flex-shrink: 0; }
  .ms__item-tbd { font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); flex-shrink: 0; }
  .ms__item-today-ft { font-family: var(--font-mono); font-size: 10px; color: var(--accent); flex-shrink: 0; font-weight: 600; }

  .ms__empty { padding: var(--space-4); text-align: center; font-size: 12px; color: var(--text-tertiary); }
`

export default MatchSelector
