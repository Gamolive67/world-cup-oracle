/* ============================================================
   MEMORY TYPES
   All types related to MemWal storage layers 1–4.
   Zero imports from the rest of the codebase.
   ============================================================ */

/* --- MemWal client config --- */
export interface MemWalConfig {
  key: string          // Ed25519 delegate key hex
  accountId: string    // MemWal account ID
  serverUrl: string    // Relayer URL
  namespace: string    // App-level namespace isolator
}

/* --- Layer 1: Raw session turn --- */
export type MessageRole = 'user' | 'agent'
export type OracleMode  = 'twin' | 'roast' | 'oracle'

export interface MatchContext {
  matchId: string
  homeTeam: string
  awayTeam: string
  stage: string
  kickoffUTC: string
}

export interface SessionTurn {
  id: string
  walletAddress: string
  text: string
  role: MessageRole
  timestamp: number        // Unix ms
  mode: OracleMode
  matchContext?: MatchContext
}

/* --- Layer 2: Trait signal --- */
export interface TraitSignal {
  trait: string            // e.g. "backs underdogs emotionally"
  confidence: number       // 0.0 – 1.0
  evidenceCount: number    // how many sessions this was seen
  lastSeenAt: number       // Unix ms
  exampleQuote: string     // verbatim triggering quote
}

/* Emotional profile labels derived from trait analysis */
export type EmotionalProfile =
  | 'romantic'
  | 'pragmatist'
  | 'catastrophiser'
  | 'contrarian'
  | 'loyalist'
  | 'chaotic'
  | 'glass-half-empty'
  | 'believer'

/* Fan personality — the full Layer 2 snapshot */
export interface FanPersonality {
  walletAddress: string
  displayName: string            // e.g. "The Romantic Underdog Merchant"
  traits: TraitSignal[]
  biases: {
    mostOverrated: string | null   // team name
    mostUnderrated: string | null  // team name
    favouriteTeam: string | null
  }
  predictionAccuracy: number       // 0.0 – 1.0
  totalPredictions: number
  upsetsCalledCorrectly: number
  emotionalProfile: EmotionalProfile | null
  sessionCount: number
  firstSessionAt: number           // Unix ms
  lastSessionAt: number            // Unix ms
  updatedAt: number                // Unix ms
}

/* --- Layer 3: Prediction ledger entry --- */
export type PredictionOutcome = 'correct' | 'wrong' | 'pending'

export interface PredictionEntry {
  id: string                       // uuid
  walletAddress: string
  matchId: string
  matchLabel: string               // e.g. "Argentina vs Spain — R16"
  userPick: string                 // e.g. "Argentina to win on penalties"
  oraclePick?: string              // Oracle's pre-prediction
  oracleConfidence?: number        // 0.0 – 1.0
  oracleWasRight?: boolean         // set when outcome known
  actualResult?: string            // e.g. "Argentina won 2-1"
  correct?: boolean                // was user's prediction right?
  outcome: PredictionOutcome
  reasoning: string                // Oracle's reasoning text
  createdAt: number                // Unix ms
  resolvedAt?: number              // Unix ms
}

/* Aggregated accuracy stats */
export interface AccuracyStats {
  walletAddress: string
  totalPredictions: number
  correctPredictions: number
  upsetsCalled: number
  upsetsCorrect: number
  favouritePredictions: number
  favouritesCorrect: number
  oracleTotalPredictions: number
  oracleCorrect: number
  oracleHitRate: number            // 0.0 – 1.0
  byStage: {
    group:    { total: number; correct: number }
    knockout: { total: number; correct: number }
  }
}

/* --- Layer 4: Public Fan Twin card --- */
export interface PublicTwinCard {
  blobId: string                   // Walrus blob ID (the shareable identifier)
  walletAddress: string
  personality: FanPersonality
  recentPredictions: PredictionEntry[]
  accuracyStats: AccuracyStats
  generatedAt: number              // Unix ms
  version: number                  // increment on each regeneration
}

/* --- Memory timeline event (for MemoryTimeline component) --- */
export type TraitEventType =
  | 'trait_extracted'
  | 'session_started'
  | 'prediction_recorded'
  | 'oracle_correct'
  | 'oracle_wrong'
  | 'twin_generated'

export interface TraitEvent {
  id: string
  type: TraitEventType
  timestamp: number
  triggeringQuote?: string         // exact user quote that triggered extraction
  traitExtracted?: string          // trait label
  confidenceDelta?: number         // +0.12 etc
  mode: OracleMode
  matchContext?: MatchContext
}

/* --- Roast types (Layer 1 read) --- */
export interface Receipt {
  quote: string                    // verbatim user statement
  matchLabel: string
  matchDate: number
  actualResult: string
  wasWrong: boolean
}

export interface Contradiction {
  firstStatement: string
  laterStatement: string
  team: string
  firstDate: number
  laterDate: number
}

export type RoastIntensity = 'gentle' | 'pointed' | 'brutal'

export interface RoastBundle {
  worst: Receipt[]
  contradictions: Contradiction[]
  emotionalSpikes: string[]
  roastIntensity: RoastIntensity
}

/* --- MemWal health --- */
export interface MemWalHealth {
  isReady: boolean
  latencyMs?: number
  error?: string
  checkedAt: number
}

/* --- Accuracy stats (here to avoid circular imports from prediction.types) --- */
export interface AccuracyStats {
  walletAddress: string
  totalPredictions: number
  correctPredictions: number
  upsetsCalled: number
  upsetsCorrect: number
  favouritePredictions: number
  favouritesCorrect: number
  oracleTotalPredictions: number
  oracleCorrect: number
  oracleHitRate: number            // 0.0 – 1.0
  byStage: {
    group:    { total: number; correct: number }
    knockout: { total: number; correct: number }
  }
}
