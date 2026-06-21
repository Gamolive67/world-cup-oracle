import { create } from 'zustand'
import type { ChatMessage, ChatStoreState } from '@/types/chat.types'
import type { OracleMode } from '@/types/memory.types'
import type { MatchFixture, OraclePrediction } from '@/types/prediction.types'

/* ============================================================
   CHAT STORE
   Manages the active chat session: messages, mode, match.
   Reset on wallet disconnect.
   No direct MemWal calls — that's in hooks/useChat.ts (Phase 3).
   ============================================================ */

interface ChatStore extends ChatStoreState {
  // message actions
  addMessage: (msg: ChatMessage) => void
  updateStreamingMessage: (id: string, appendText: string) => void
  finaliseStreamingMessage: (id: string) => void
  clearMessages: () => void

  // mode actions
  setMode: (mode: OracleMode) => void

  // match actions
  setCurrentMatch: (match: MatchFixture | null) => void

  // oracle prediction (pre-generated before user types)
  setOraclePrediction: (prediction: OraclePrediction | null) => void

  // loading
  setLoading: (loading: boolean) => void

  // full reset (on disconnect)
  reset: () => void
}

const INITIAL_STATE: ChatStoreState = {
  messages: [],
  currentMode: 'twin',
  currentMatch: null,
  isLoading: false,
  oraclePrediction: null,
  streamingMessageId: null,
}

export const useChatStore = create<ChatStore>((set) => ({
  ...INITIAL_STATE,

  addMessage(msg) {
    set((state) => ({
      messages: [...state.messages, msg],
      streamingMessageId: msg.isStreaming ? msg.id : state.streamingMessageId,
    }))
  },

  updateStreamingMessage(id, appendText) {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, text: m.text + appendText } : m
      ),
    }))
  },

  finaliseStreamingMessage(id) {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, isStreaming: false } : m
      ),
      streamingMessageId: null,
    }))
  },

  clearMessages() {
    set({ messages: [], streamingMessageId: null })
  },

  setMode(mode) {
    set({ currentMode: mode })
  },

  setCurrentMatch(match) {
    set({ currentMatch: match, oraclePrediction: null })
  },

  setOraclePrediction(prediction) {
    set({ oraclePrediction: prediction })
  },

  setLoading(loading) {
    set({ isLoading: loading })
  },

  reset() {
    set(INITIAL_STATE)
  },
}))
