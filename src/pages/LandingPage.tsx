import { Link } from 'react-router-dom'
import { useUserStore } from '@/stores/userStore'
import { Button } from '@/components/common/Button'
import { TwinCard } from '@/components/twin/TwinCard'
import type { FanPersonality, PredictionEntry, AccuracyStats } from '@/types/memory.types'

/* ── Static sample card — no API calls, instant paint ── */
const SAMPLE_PERSONALITY: FanPersonality = {
  walletAddress: 'demo',
  displayName: 'The Underdog Merchant',
  traits: [
    { trait: 'backs underdogs emotionally', confidence: 0.88, evidenceCount: 7, lastSeenAt: Date.now() - 86400000, exampleQuote: 'I always want the underdog to win' },
    { trait: 'catastrophises at halftime', confidence: 0.74, evidenceCount: 5, lastSeenAt: Date.now() - 172800000, exampleQuote: 'This is over, they can\'t come back from this' },
    { trait: 'trusts tournament pedigree', confidence: 0.61, evidenceCount: 4, lastSeenAt: Date.now() - 259200000, exampleQuote: 'Argentina have been here before, experience wins finals' },
    { trait: 'recency bias in form assessment', confidence: 0.55, evidenceCount: 3, lastSeenAt: Date.now() - 432000000, exampleQuote: 'They looked incredible last week so they\'ll dominate' },
  ],
  biases: { mostOverrated: 'France', mostUnderrated: 'Morocco', favouriteTeam: 'Argentina' },
  predictionAccuracy: 0.56,
  totalPredictions: 18,
  upsetsCalledCorrectly: 4,
  emotionalProfile: 'romantic',
  sessionCount: 12,
  firstSessionAt: Date.now() - 14 * 86400000,
  lastSessionAt:  Date.now() - 86400000,
  updatedAt:      Date.now() - 86400000,
}

const SAMPLE_ACCURACY: AccuracyStats = {
  walletAddress: 'demo',
  totalPredictions: 18,
  correctPredictions: 10,
  upsetsCalled: 6,
  upsetsCorrect: 4,
  favouritePredictions: 5,
  favouritesCorrect: 4,
  oracleTotalPredictions: 12,
  oracleCorrect: 9,
  oracleHitRate: 0.75,
  byStage: {
    group:    { total: 12, correct: 7 },
    knockout: { total: 6,  correct: 3 },
  },
}

const SAMPLE_PREDICTIONS: PredictionEntry[] = [
  { id: 'p1', walletAddress: 'demo', matchId: 'gB1', matchLabel: 'Argentina vs Morocco', userPick: 'Morocco to upset Argentina here', oraclePick: 'Argentina to win', oracleConfidence: 0.81, outcome: 'wrong', reasoning: '', createdAt: Date.now() - 4 * 86400000 },
  { id: 'p2', walletAddress: 'demo', matchId: 'gD1', matchLabel: 'England vs Cameroon', userPick: 'England will dominate', oraclePick: 'England to win', oracleConfidence: 0.78, outcome: 'correct', reasoning: '', createdAt: Date.now() - 3 * 86400000 },
  { id: 'p3', walletAddress: 'demo', matchId: 'gC1', matchLabel: 'France vs Saudi Arabia', userPick: 'France easily 4-0', oraclePick: 'France to win comfortably', oracleConfidence: 0.85, outcome: 'correct', reasoning: '', createdAt: Date.now() - 2 * 86400000 },
]

export default function LandingPage() {
  const { isConnected, sessionCount, traitSignalCount } = useUserStore()

  return (
    <div className="landing">
      {/* ── Hero ── */}
      <section className="landing__hero">
        <div className="landing__eyebrow">
          POWERED BY WALRUS MEMORY · FIFA WORLD CUP 2026
        </div>
        <h1 className="landing__headline">
          The AI that predicts<br />
          what <em>you'll</em> predict.
        </h1>
        <p className="landing__subline">
          World Cup Oracle builds a psychological portrait of your football fandom
          across every session — then uses it against you.
        </p>
        <div className="landing__cta">
          <Link to="/chat">
            <Button variant="primary" size="lg">
              {isConnected ? 'Open Oracle' : 'Start Predicting'}
            </Button>
          </Link>
          {isConnected && sessionCount > 0 && (
            <span className="landing__memory-note">
              {sessionCount} sessions · {traitSignalCount} traits in memory
            </span>
          )}
        </div>
      </section>

      {/* ── Two-column: mode cards + sample Twin ── */}
      <div className="landing__split">
        {/* Mode cards */}
        <section className="landing__modes" aria-label="Oracle modes">
          {[
            { mode: 'twin',   badge: 'Fan Twin',   title: 'Your Prediction DNA',   desc: 'Every session extracts your biases, favourite teams, emotional tells — and stores them forever on Walrus.', features: ['Persistent across every session', 'Shareable public card', 'Accuracy stats and bias report'] },
            { mode: 'roast',  badge: 'Roast Mode', title: 'Your Receipts',          desc: 'Nothing gets forgotten. The Oracle quotes your worst calls, your flip-flops, your emotional spirals — in your own words.', features: ['Verbatim quote receipts', 'Contradiction detector', 'Escalates with session count'] },
            { mode: 'oracle', badge: 'Oracle Mode', title: 'Pre-Prediction',        desc: 'Pick a fixture. Before you type a word, the Oracle tells you what it thinks you\'ll predict — with a confidence score.', features: ['Confidence meter 0–100%', 'Reasoning from your past picks', 'Oracle vs. you accuracy tracking'] },
          ].map(({ mode, badge, title, desc, features }) => (
            <div key={mode} className="mode-card" data-mode={mode}>
              <div className="mode-card__badge">{badge}</div>
              <h2 className="mode-card__title">{title}</h2>
              <p className="mode-card__desc">{desc}</p>
              <ul className="mode-card__features">
                {features.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          ))}
        </section>

        {/* Sample Fan Twin card */}
        <aside className="landing__sample-twin" aria-label="Sample Fan Twin card">
          <span className="landing__sample-label">EXAMPLE FAN TWIN CARD</span>
          <TwinCard
            personality={SAMPLE_PERSONALITY}
            predictions={SAMPLE_PREDICTIONS}
            accuracyStats={SAMPLE_ACCURACY}
            isPublic
          />
        </aside>
      </div>

      {/* ── How it works ── */}
      <section className="landing__how">
        <h2 className="landing__section-title">How it works</h2>
        <div className="landing__steps">
          {[
            { n: '01', title: 'Connect your Sui wallet', desc: 'One click. Your wallet address becomes your identity — no account, no email, no server.' },
            { n: '02', title: 'Chat about World Cup matches', desc: 'Every message is analysed and stored on Walrus via MemWal. Traits, biases, and predictions are extracted silently in the background.' },
            { n: '03', title: 'Watch the Oracle learn you', desc: 'By session 5, the Oracle predicts your takes before you make them. By session 10, it\'s quoting your own words back at you in Roast mode.' },
          ].map(({ n, title, desc }) => (
            <div key={n} className="landing__step">
              <span className="landing__step-num" aria-hidden="true">{n}</span>
              <div>
                <h3 className="landing__step-title">{title}</h3>
                <p className="landing__step-desc">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="landing__footer">
        <span>Built on</span>
        <span className="landing__footer-brand">Walrus Memory</span>
        <span>·</span>
        <span>Sui Network</span>
        <span>·</span>
        <span>Walrus Sessions 4 · June 2026</span>
      </footer>

      <style>{styles}</style>
    </div>
  )
}

const styles = `
  .landing {
    flex: 1; display: flex; flex-direction: column; align-items: center;
    padding: var(--space-16) var(--space-6) var(--space-12);
    max-width: 1100px; margin: 0 auto; width: 100%;
    gap: var(--space-16);
    overflow-y: auto;
  }

  .landing__hero {
    text-align: center; max-width: 640px;
    display: flex; flex-direction: column; align-items: center; gap: var(--space-4);
  }

  .landing__eyebrow {
    font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.15em;
    color: var(--accent-text); text-transform: uppercase;
  }

  .landing__headline {
    font-size: 44px; font-weight: 700; color: var(--text-primary); line-height: 1.1;
  }
  .landing__headline em { font-style: normal; color: var(--accent-text); }

  .landing__subline {
    font-size: 16px; color: var(--text-secondary); line-height: 1.6;
    max-width: 520px; margin: 0 auto;
  }

  .landing__cta { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); }
  .landing__memory-note { font-family: var(--font-mono); font-size: 11px; color: var(--accent-text); letter-spacing: 0.08em; }

  /* Two-column split */
  .landing__split {
    display: grid; grid-template-columns: 1fr 400px; gap: var(--space-8); width: 100%; align-items: start;
  }

  .landing__modes { display: flex; flex-direction: column; gap: var(--space-4); }

  .mode-card {
    background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-3);
    transition: border-color var(--transition-base);
  }
  .mode-card:hover { border-color: var(--border-strong); }
  .mode-card[data-mode="twin"]   { border-left: 3px solid var(--mode-twin); }
  .mode-card[data-mode="roast"]  { border-left: 3px solid var(--mode-roast); }
  .mode-card[data-mode="oracle"] { border-left: 3px solid var(--mode-oracle); }

  .mode-card__badge { font-family: var(--font-mono); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; }
  .mode-card[data-mode="twin"]   .mode-card__badge { color: var(--mode-twin-text); }
  .mode-card[data-mode="roast"]  .mode-card__badge { color: var(--mode-roast-text); }
  .mode-card[data-mode="oracle"] .mode-card__badge { color: var(--mode-oracle-text); }

  .mode-card__title { font-size: 15px; font-weight: 600; color: var(--text-primary); }
  .mode-card__desc  { font-size: 13px; color: var(--text-secondary); line-height: 1.6; }
  .mode-card__features { list-style: none; display: flex; flex-direction: column; gap: 3px; }
  .mode-card__features li {
    font-size: 12px; color: var(--text-tertiary); font-family: var(--font-mono);
    padding-left: 14px; position: relative;
  }
  .mode-card__features li::before { content: '→'; position: absolute; left: 0; color: var(--text-tertiary); }

  /* Sample twin */
  .landing__sample-twin {
    display: flex; flex-direction: column; gap: var(--space-3); position: sticky; top: var(--space-4);
  }
  .landing__sample-label {
    font-family: var(--font-mono); font-size: 10px; color: var(--text-tertiary);
    letter-spacing: 0.12em; text-transform: uppercase; text-align: center;
  }

  /* How it works */
  .landing__how { display: flex; flex-direction: column; gap: var(--space-6); width: 100%; max-width: 680px; }
  .landing__section-title { font-size: 22px; font-weight: 700; color: var(--text-primary); }
  .landing__steps { display: flex; flex-direction: column; gap: var(--space-5); }
  .landing__step { display: grid; grid-template-columns: 40px 1fr; gap: var(--space-4); align-items: start; }
  .landing__step-num { font-family: var(--font-mono); font-size: 24px; font-weight: 700; color: var(--accent-dim); line-height: 1.2; }
  .landing__step-title { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: var(--space-1); }
  .landing__step-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.6; margin: 0; }

  .landing__footer {
    display: flex; align-items: center; gap: var(--space-2);
    font-size: 12px; color: var(--text-tertiary); font-family: var(--font-mono);
  }
  .landing__footer-brand { color: var(--accent-text); }

  @media (max-width: 768px) {
    .landing { padding: var(--space-10) var(--space-4) var(--space-8); gap: var(--space-10); }
    .landing__headline { font-size: 28px; }
    .landing__split { grid-template-columns: 1fr; }
    .landing__sample-twin { position: static; }
  }
`
