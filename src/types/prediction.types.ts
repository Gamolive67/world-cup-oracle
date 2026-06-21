/* ============================================================
   PREDICTION TYPES
   Oracle engine outputs and confidence modelling.
   Zero imports from the rest of the codebase.
   ============================================================ */

/* Oracle pre-prediction (generated before user types) */
export interface OraclePrediction {
  matchId: string
  matchLabel: string
  predictedOutcome: string         // e.g. "Argentina 2-1 · penalties"
  confidence: number               // 0.0 – 1.0
  confidenceLevel: 'low' | 'mid' | 'high'  // <0.4 / 0.4–0.7 / >0.7
  reasoning: string                // narrative explanation
  relevantMemories: string[]       // quoted recalled memories that drove it
  generatedAt: number              // Unix ms
  sessionCount: number             // user's session count at time of prediction
  isFirstSession: boolean          // Day 1 — no data yet
}

/* Comparison result after user submits their actual prediction */
export interface OracleComparison {
  oraclePrediction: OraclePrediction
  userPrediction: string
  matched: boolean                 // did Oracle call it?
  similarityScore: number          // 0.0 – 1.0 (Claude-judged)
  message: string                  // "I called it." / "You surprised me."
}

/* Confidence calculation factors — internal to confidence-calculator.ts */
export interface ConfidenceFactors {
  sessionWeight: number            // min(sessionCount / 20, 1.0)
  consistencyScore: number         // low variance in past picks
  recencyDecay: number             // exp(-days/7) weight on old memories
  teamOverlap: number              // 0.5 bonus if these teams seen before
  oracleHitRate: number            // past oracle accuracy on this user
  finalScore: number               // weighted composite 0.0 – 1.0
}

/* Match fixture — shared between prediction engine and UI */
export interface MatchFixture {
  id: string                       // "m001" – "m104"
  homeTeam: string
  awayTeam: string
  homeFlag: string                 // emoji flag
  awayFlag: string
  stage: 'group' | 'r32' | 'r16' | 'qf' | 'sf' | '3rd' | 'final'
  group?: string                   // "A" – "L" for group stage
  round?: string                   // "Round of 32" etc
  kickoffUTC: string               // ISO 8601
  stadiumCity: string
  result?: string                  // "2-1" once played
  winner?: 'home' | 'away' | 'draw'
}

/* Prediction DNA — five-axis personality from Layer 2 signals */
export interface PredictionDNA {
  aggressive: number               // 0.0 – 1.0
  cautious: number
  romantic: number
  pragmatic: number
  chaotic: number
}

/* Bias report data (from Layer 3 aggregation) */
export interface BiasReportData {
  mostOverratedTeam: string | null
  mostUnderratedTeam: string | null
  groupStageAccuracy: number
  knockoutAccuracy: number
  volatilityScore: number          // 0.0 – 1.0 (how often they flip opinions)
  dominantBias: string | null      // e.g. "underdog bias", "recency bias"
}
