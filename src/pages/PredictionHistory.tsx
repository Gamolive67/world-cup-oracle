/* ============================================================
   PREDICTION HISTORY PAGE — Phase 7 complete
   Real data from memoryStore. Full accuracy dashboard.
   Includes outcome-updater sync trigger for played matches.
   ============================================================ */

import { useEffect, useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUserStore } from '@/stores/userStore'
import { useMemoryStore } from '@/stores/memoryStore'
import { syncAllKnownResults } from '@/lib/memory/outcome-updater'
import { BiasReport } from '@/components/twin/BiasReport'
import { Button } from '@/components/common/Button'
import { formatDateTime, formatAccuracy, formatPct } from '@/utils/formatters'

export default function PredictionHistory() {
  const { isConnected, walletAddress, sessionCount } = useUserStore()
  const { predictions, accuracyStats, personality } = useMemoryStore()
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  /* Auto-sync on mount if connected */
  useEffect(() => {
    if (!isConnected || !walletAddress || sessionCount === 0) return
    void syncAllKnownResults(walletAddress)
  }, [isConnected, walletAddress, sessionCount])

  const handleSync = useCallback(async () => {
    if (!walletAddress) return
    setSyncing(true)
    setSyncMsg(null)
    try {
      await syncAllKnownResults(walletAddress)
      setSyncMsg('Results synced')
    } catch {
      setSyncMsg('Sync failed — try again')
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncMsg(null), 3000)
    }
  }, [walletAddress])

  /* Gates */
  if (!isConnected) {
    return (
      <div className="hist-gate">
        <p>Connect your wallet to view prediction history.</p>
        <Link to="/"><Button variant="primary" size="sm">Go home</Button></Link>
        <style>{styles}</style>
      </div>
    )
  }

  const total   = predictions.length
  const resolved = predictions.filter((p) => p.outcome !== 'pending')
  const correct  = resolved.filter((p) => p.outcome === 'correct')

  return (
    <div className="hist">
      {/* ── Header ── */}
      <div className="hist-header">
        <div>
          <h1 className="hist-title">Prediction History</h1>
          <p className="hist-sub">
            {sessionCount} session{sessionCount !== 1 ? 's' : ''} · {total} prediction{total !== 1 ? 's' : ''} recorded
          </p>
        </div>
        <div className="hist-header__actions">
          {syncMsg && <span className="hist-sync-msg">{syncMsg}</span>}
          <Button variant="secondary" size="sm" loading={syncing} onClick={handleSync}>
            Sync Results
          </Button>
        </div>
      </div>

      {/* ── Accuracy summary ── */}
      {accuracyStats && resolved.length > 0 && (
        <div className="hist-summary">
          <div className="hist-stat">
            <span className="hist-stat__label">Overall</span>
            <span className="hist-stat__value" data-numeric>
              {formatAccuracy(correct.length, resolved.length)}
            </span>
          </div>
          <div className="hist-stat">
            <span className="hist-stat__label">Upsets called</span>
            <span className="hist-stat__value" data-numeric>
              {accuracyStats.upsetsCorrect}/{accuracyStats.upsetsCalled}
            </span>
          </div>
          <div className="hist-stat">
            <span className="hist-stat__label">Oracle accuracy</span>
            <span className="hist-stat__value" data-numeric>
              {accuracyStats.oracleTotalPredictions > 0
                ? formatPct(accuracyStats.oracleHitRate)
                : '—'}
            </span>
          </div>
          <div className="hist-stat">
            <span className="hist-stat__label">Group stage</span>
            <span className="hist-stat__value" data-numeric>
              {formatAccuracy(
                accuracyStats.byStage.group.correct,
                accuracyStats.byStage.group.total
              )}
            </span>
          </div>
          <div className="hist-stat">
            <span className="hist-stat__label">Knockout</span>
            <span className="hist-stat__value" data-numeric>
              {formatAccuracy(
                accuracyStats.byStage.knockout.correct,
                accuracyStats.byStage.knockout.total
              )}
            </span>
          </div>
        </div>
      )}

      {/* ── Bias report (from Phase 7) ── */}
      {personality && accuracyStats && total > 0 && (
        <div className="hist-bias">
          <BiasReport
            personality={personality}
            accuracyStats={accuracyStats}
            predictions={predictions}
          />
        </div>
      )}

      {/* ── Prediction table ── */}
      {total === 0 ? (
        <div className="hist-empty">
          <span className="hist-empty__icon" aria-hidden="true">📋</span>
          <h2>No predictions yet</h2>
          <p>Start chatting in Oracle mode to build your prediction ledger.</p>
          <Link to="/chat"><Button variant="primary" size="sm">Open Oracle</Button></Link>
        </div>
      ) : (
        <div className="hist-table" role="table" aria-label="Prediction history">
          <div className="hist-table__head" role="row">
            <span role="columnheader">Match</span>
            <span role="columnheader">Your pick</span>
            <span role="columnheader">Oracle said</span>
            <span role="columnheader">Result</span>
            <span role="columnheader">Outcome</span>
            <span role="columnheader">Date</span>
          </div>

          {[...predictions]
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((p) => (
              <div key={p.id} className="hist-table__row" role="row" data-outcome={p.outcome}>
                <span className="hist-cell hist-cell--match" role="cell">{p.matchLabel}</span>
                <span className="hist-cell" role="cell">{p.userPick || '—'}</span>
                <span className="hist-cell hist-cell--oracle" role="cell">
                  {p.oraclePick || '—'}
                  {p.oracleConfidence !== undefined && p.oraclePick && (
                    <span className="hist-cell__conf" data-numeric>
                      {' '}({Math.round(p.oracleConfidence * 100)}%)
                    </span>
                  )}
                </span>
                <span className="hist-cell" role="cell">{p.actualResult || '—'}</span>
                <span className="hist-cell" role="cell">
                  <span className={`status-pill status-pill--${p.outcome}`}>{p.outcome}</span>
                </span>
                <time className="hist-cell hist-cell--date" role="cell">
                  {formatDateTime(p.createdAt)}
                </time>
              </div>
            ))}
        </div>
      )}

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .hist-gate {
    flex: 1; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: var(--space-4); padding: var(--space-8);
    text-align: center; color: var(--text-secondary);
  }

  .hist {
    flex: 1; display: flex; flex-direction: column; gap: var(--space-5);
    padding: var(--space-6); max-width: 1000px; margin: 0 auto; width: 100%;
    overflow-y: auto;
  }

  .hist-header {
    display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4);
  }
  .hist-title { font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0; }
  .hist-sub   { font-size: 13px; color: var(--text-secondary); margin: var(--space-1) 0 0; }
  .hist-header__actions { display: flex; align-items: center; gap: var(--space-2); }
  .hist-sync-msg { font-size: 11px; color: var(--accent-text); font-family: var(--font-mono); }

  .hist-summary {
    display: flex; flex-wrap: wrap; gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md);
  }

  .hist-stat { display: flex; flex-direction: column; gap: 2px; }
  .hist-stat__label {
    font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary);
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .hist-stat__value { font-size: 20px; font-family: var(--font-mono); font-weight: 700; color: var(--text-primary); }

  .hist-bias {
    background: var(--bg-surface); border: 1px solid var(--border);
    border-radius: var(--radius-md); padding: var(--space-4);
  }

  .hist-empty {
    flex: 1; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: var(--space-4); padding: var(--space-8); text-align: center;
  }
  .hist-empty__icon { font-size: 40px; }
  .hist-empty h2    { font-size: 18px; color: var(--text-primary); }
  .hist-empty p     { font-size: 14px; color: var(--text-secondary); }

  .hist-table {
    background: var(--bg-surface); border: 1px solid var(--border);
    border-radius: var(--radius-md); overflow: hidden; overflow-x: auto;
  }

  .hist-table__head {
    display: grid;
    grid-template-columns: 180px 1fr 1fr 120px 90px 130px;
    gap: 0;
    background: var(--bg-base);
    border-bottom: 1px solid var(--border);
    padding: var(--space-2) var(--space-4);
  }
  .hist-table__head > [role="columnheader"] {
    font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary);
    text-transform: uppercase; letter-spacing: 0.08em;
  }

  .hist-table__row {
    display: grid;
    grid-template-columns: 180px 1fr 1fr 120px 90px 130px;
    gap: 0;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--border);
    transition: background var(--transition-fast);
    align-items: center;
  }
  .hist-table__row:last-child { border-bottom: none; }
  .hist-table__row:hover { background: var(--bg-raised); }
  .hist-table__row[data-outcome="correct"] { border-left: 2px solid var(--status-correct); }
  .hist-table__row[data-outcome="wrong"]   { border-left: 2px solid var(--status-wrong); }
  .hist-table__row[data-outcome="pending"] { border-left: 2px solid var(--status-pending); }

  .hist-cell {
    font-size: 12px; color: var(--text-primary);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    padding-right: var(--space-3);
  }
  .hist-cell--match { font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary); }
  .hist-cell--oracle { color: var(--mode-oracle-text); }
  .hist-cell__conf { font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); }
  .hist-cell--date { font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary); }

  @media (max-width: 768px) {
    .hist { padding: var(--space-4); }
    .hist-summary { gap: var(--space-3); }
    .hist-table__head, .hist-table__row {
      grid-template-columns: 1fr 1fr 80px;
    }
    .hist-table__head > [role="columnheader"]:nth-child(3),
    .hist-table__head > [role="columnheader"]:nth-child(4),
    .hist-table__head > [role="columnheader"]:nth-child(6),
    .hist-table__row .hist-cell--oracle,
    .hist-table__row .hist-cell:nth-child(4),
    .hist-table__row .hist-cell--date { display: none; }
  }
`
