/* ============================================================
   CHAT TYPES
   Message rendering, mode switching, and chat store shapes.
   Zero imports from the rest of the codebase.
   ============================================================ */

import type { OracleMode, MatchContext } from './memory.types'
import type { OraclePrediction } from './prediction.types'
import type { MatchFixture } from './prediction.types'

/* A single rendered message in the chat UI */
export interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  text: string
  mode: OracleMode
  timestamp: number
  matchContext?: MatchContext
  // Agent-only fields
  oraclePrediction?: OraclePrediction   // parsed from [ORACLE_PREDICTION:] tag
  receipts?: string[]                    // quoted receipts in roast mode (for tooltip)
  traitExtracted?: string               // parsed from [TRAIT:] tag
  isStreaming?: boolean                  // true while response is streaming in
}

/* Mode selector option */
export interface ModeOption {
  id: OracleMode
  label: string
  description: string
  colorVar: string   // CSS var name, e.g. '--mode-twin'
}

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'twin',
    label: 'Fan Twin',
    description: 'Build your football personality',
    colorVar: '--mode-twin',
  },
  {
    id: 'roast',
    label: 'Roast',
    description: 'Confront your worst predictions',
    colorVar: '--mode-roast',
  },
  {
    id: 'oracle',
    label: 'Oracle',
    description: 'Predict what you will predict',
    colorVar: '--mode-oracle',
  },
]

/* Chat store state shape (store implementation in stores/chatStore.ts) */
export interface ChatStoreState {
  messages: ChatMessage[]
  currentMode: OracleMode
  currentMatch: MatchFixture | null
  isLoading: boolean
  oraclePrediction: OraclePrediction | null
  streamingMessageId: string | null
}
