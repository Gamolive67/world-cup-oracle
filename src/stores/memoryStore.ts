import { create } from 'zustand'
import type {
  FanPersonality,
  PredictionEntry,
  TraitEvent,
  MemWalHealth,
  RoastBundle,
  AccuracyStats,
} from '@/types/memory.types'
import type { BiasReportData } from '@/types/prediction.types'

/* ============================================================
   MEMORY STORE
   Holds hydrated Layer 2–4 data fetched from MemWal.
   Write operations are NEVER done here — only in hooks.
   This store is read-only from the UI's perspective.
   ============================================================ */

interface MemoryStoreState {
  // Layer 2 — personality
  personality: FanPersonality | null
  personalityLoading: boolean

  // Layer 3 — predictions ledger
  predictions: PredictionEntry[]
  predictionsLoading: boolean
  accuracyStats: AccuracyStats | null
  biasReport: BiasReportData | null

  // Layer 1 derived — roast bundle
  roastBundle: RoastBundle | null
  roastLoading: boolean

  // Timeline events (cross-layer)
  traitEvents: TraitEvent[]

  // MemWal health
  memWalHealth: MemWalHealth

  // actions (called by hooks after fetching)
  setPersonality: (p: FanPersonality | null) => void
  setPersonalityLoading: (v: boolean) => void

  setPredictions: (predictions: PredictionEntry[]) => void
  addPrediction: (entry: PredictionEntry) => void
  updatePredictionOutcome: (id: string, correct: boolean, actualResult: string) => void
  setPredictionsLoading: (v: boolean) => void
  setAccuracyStats: (stats: AccuracyStats | null) => void
  setBiasReport: (report: BiasReportData | null) => void

  setRoastBundle: (bundle: RoastBundle | null) => void
  setRoastLoading: (v: boolean) => void

  appendTraitEvent: (event: TraitEvent) => void
  setTraitEvents: (events: TraitEvent[]) => void

  setMemWalHealth: (health: MemWalHealth) => void

  reset: () => void
}

const INITIAL_STATE = {
  personality: null,
  personalityLoading: false,
  predictions: [] as PredictionEntry[],
  predictionsLoading: false,
  accuracyStats: null,
  biasReport: null,
  roastBundle: null,
  roastLoading: false,
  traitEvents: [] as TraitEvent[],
  memWalHealth: {
    isReady: false,
    checkedAt: 0,
  } as MemWalHealth,
}

export const useMemoryStore = create<MemoryStoreState>((set) => ({
  ...INITIAL_STATE,

  setPersonality: (p) => set({ personality: p }),
  setPersonalityLoading: (v) => set({ personalityLoading: v }),

  setPredictions: (predictions) => set({ predictions }),

  addPrediction: (entry) =>
    set((state) => ({ predictions: [entry, ...state.predictions] })),

  updatePredictionOutcome: (id, correct, actualResult) =>
    set((state) => ({
      predictions: state.predictions.map((p) =>
        p.id === id
          ? {
              ...p,
              correct,
              actualResult,
              outcome: correct ? 'correct' : 'wrong',
              resolvedAt: Date.now(),
            }
          : p
      ),
    })),

  setPredictionsLoading: (v) => set({ predictionsLoading: v }),
  setAccuracyStats: (stats) => set({ accuracyStats: stats }),
  setBiasReport: (report) => set({ biasReport: report }),

  setRoastBundle: (bundle) => set({ roastBundle: bundle }),
  setRoastLoading: (v) => set({ roastLoading: v }),

  appendTraitEvent: (event) =>
    set((state) => ({ traitEvents: [...state.traitEvents, event] })),

  setTraitEvents: (events) => set({ traitEvents: events }),

  setMemWalHealth: (health) => set({ memWalHealth: health }),

  reset: () => set(INITIAL_STATE),
}))
