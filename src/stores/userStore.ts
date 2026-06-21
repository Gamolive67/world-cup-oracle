import { create } from 'zustand'
import type { UserSession } from '@/types/user.types'

/* ============================================================
   USER STORE
   Single source of truth for session metadata.
   Populated by MemWal client in Phase 2.
   Persists in localStorage under 'wco_user_{address}'.
   ============================================================ */

interface UserStoreState extends UserSession {
  // computed
  isConnected: boolean
  daysSinceFirst: number | null
  memoryDepthPct: number   // 0–100 clamped

  // actions
  setAddress: (address: string) => void
  disconnect: () => void
  hydrateFromMemWal: (session: UserSession) => void
  incrementSession: () => void
  setPublicTwinBlobId: (blobId: string) => void
  setTraitSignalCount: (count: number) => void
}

const EMPTY_SESSION: UserSession = {
  walletAddress: '',
  sessionId: '',
  sessionCount: 0,
  firstSessionAt: 0,
  lastSessionAt: 0,
  memoryDepth: 0,
  traitSignalCount: 0,
  publicTwinBlobId: null,
}

function computeMemoryDepthPct(sessionCount: number): number {
  // Reaches ~100 at 20 sessions: min(sessionCount / 20 * 100, 100)
  return Math.min(Math.round((sessionCount / 20) * 100), 100)
}

function computeDaysSinceFirst(firstSessionAt: number): number | null {
  if (!firstSessionAt) return null
  const diffMs = Date.now() - firstSessionAt
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
}

export const useUserStore = create<UserStoreState>((set, get) => ({
  ...EMPTY_SESSION,
  isConnected: false,
  daysSinceFirst: null,
  memoryDepthPct: 0,

  setAddress(address) {
    set({
      walletAddress: address,
      isConnected: true,
      sessionId: crypto.randomUUID(),
    })
  },

  disconnect() {
    set({
      ...EMPTY_SESSION,
      isConnected: false,
      daysSinceFirst: null,
      memoryDepthPct: 0,
    })
  },

  hydrateFromMemWal(session) {
    set({
      ...session,
      isConnected: true,
      daysSinceFirst: computeDaysSinceFirst(session.firstSessionAt),
      memoryDepthPct: computeMemoryDepthPct(session.sessionCount),
    })
  },

  incrementSession() {
    const { sessionCount, firstSessionAt } = get()
    const newCount = sessionCount + 1
    const newFirst = firstSessionAt || Date.now()
    set({
      sessionCount: newCount,
      lastSessionAt: Date.now(),
      firstSessionAt: newFirst,
      memoryDepthPct: computeMemoryDepthPct(newCount),
      daysSinceFirst: computeDaysSinceFirst(newFirst),
    })
  },

  setPublicTwinBlobId(blobId) {
    set({ publicTwinBlobId: blobId })
  },

  setTraitSignalCount(count) {
    set({ traitSignalCount: count })
  },
}))
