/* ============================================================
   useChat — chat orchestration hook
   Pipeline: recall memory → build prompt → stream response
             → extract traits → save turn → save prediction

   Called from ChatContainer. Owns all business logic.
   Components are purely presentational.
   ============================================================ */

import { useCallback, useRef } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { useChatStore } from '@/stores/chatStore'
import { useMemoryStore } from '@/stores/memoryStore'
import { useUserStore } from '@/stores/userStore'
import { sendMessage } from '@/lib/claude/client'
import { buildSystemPrompt, getModeAnnouncement } from '@/lib/claude/prompts'
import { extractTraitsAsync } from '@/lib/claude/trait-extractor'
import { useOracle } from './useOracle'
import { useRoast } from './useRoast'
import { saveTurn, getRecentTurns } from '@/lib/memory/layer1-raw'
import { getTraitContextString } from '@/lib/memory/layer2-traits'
import { getAccuracyLine, getRecentVerbatimBlock } from '@/lib/memory/layer3-ledger'
import type { ChatMessage } from '@/types/chat.types'
import type { OracleMode } from '@/types/memory.types'
import type { MatchFixture } from '@/types/prediction.types'
import { formatDate } from '@/utils/formatters'

/* ── Oracle tag parsers ── */

function parseOraclePrediction(text: string): string | null {
  const m = text.match(/\[ORACLE_PREDICTION:\s*([^\]]+)\]/)
  return m?.[1]?.trim() ?? null
}

function parseOracleConfidence(text: string): number | null {
  const m = text.match(/\[ORACLE_CONFIDENCE:\s*([\d.]+)\]/)
  return m ? parseFloat(m[1] ?? '0') : null
}

function parseTraitTag(text: string): string | null {
  const m = text.match(/\[TRAIT:\s*([^|]+)\|/)
  return m?.[1]?.trim() ?? null
}

function parseReceipts(text: string): string[] {
  const receipts: string[] = []
  const re = /\[RECEIPT:\s*"([^"]+)"\]/g
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    if (match[1]) receipts.push(match[1])
  }
  return receipts
}

/* ── Memory context assembler ── */

async function buildMemCtx(walletAddress: string, sessionCount: number, firstSessionAt: number, lastSessionAt: number) {
  const [traitSignals, recentVerbatim, accuracyLine] = await Promise.all([
    getTraitContextString(walletAddress),
    getRecentVerbatimBlock(walletAddress, 4),
    getAccuracyLine(walletAddress),
  ])

  return {
    sessionCount,
    firstSessionDate: firstSessionAt ? formatDate(firstSessionAt) : 'today',
    lastSessionDate: lastSessionAt ? formatDate(lastSessionAt) : 'today',
    traitSignals,
    recentVerbatim,
    accuracyLine,
    oracleAccuracyLine: `ORACLE ACCURACY ON THIS USER: calculating...`,
  }
}

/* ── Hook ── */

export function useChat() {
  const account      = useCurrentAccount()
  const walletAddress = account?.address ?? ''

  /* Store slices */
  const messages        = useChatStore((s) => s.messages)
  const currentMode     = useChatStore((s) => s.currentMode)
  const currentMatch    = useChatStore((s) => s.currentMatch)
  const isLoading       = useChatStore((s) => s.isLoading)
  const oraclePrediction = useChatStore((s) => s.oraclePrediction)

  const addMessage           = useChatStore((s) => s.addMessage)
  const updateStreaming      = useChatStore((s) => s.updateStreamingMessage)
  const finaliseStreaming    = useChatStore((s) => s.finaliseStreamingMessage)
  const setLoading           = useChatStore((s) => s.setLoading)
  const setMode              = useChatStore((s) => s.setMode)
  const setCurrentMatch      = useChatStore((s) => s.setCurrentMatch)
  const setOraclePrediction  = useChatStore((s) => s.setOraclePrediction)
  const clearMessages        = useChatStore((s) => s.clearMessages)

  const sessionCount    = useUserStore((s) => s.sessionCount)
  const firstSessionAt  = useUserStore((s) => s.firstSessionAt)
  const lastSessionAt   = useUserStore((s) => s.lastSessionAt)
  const traitSignalCount = useUserStore((s) => s.traitSignalCount)

  const appendTraitEvent = useMemoryStore((s) => s.appendTraitEvent)

  /* Oracle prediction lifecycle — pre-fetch + comparison */
  const oracle = useOracle(walletAddress)

  /* Roast bundle lifecycle — receipts, contradictions, emotional spikes */
  const roast = useRoast(walletAddress, sessionCount)

  /* Prevent double-send */
  const sendingRef = useRef(false)

  /* ── Send message ── */
  const send = useCallback(async (userText: string) => {
    if (!userText.trim() || sendingRef.current || !walletAddress) return
    sendingRef.current = true
    setLoading(true)

    /* 1. Add user message to UI */
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: userText.trim(),
      mode: currentMode,
      timestamp: Date.now(),
      ...(currentMatch ? { matchContext: {
        matchId: currentMatch.id,
        homeTeam: currentMatch.homeTeam,
        awayTeam: currentMatch.awayTeam,
        stage: currentMatch.stage,
        kickoffUTC: currentMatch.kickoffUTC,
      }} : {}),
    }
    addMessage(userMsg)

    /* 2. Save turn to MemWal (fire-and-forget) */
    void saveTurn(walletAddress, { ...userMsg, walletAddress })

    /* 2b. Oracle comparison — fires immediately, independent of Claude response.
       Only relevant in oracle mode when a pre-prediction exists. */
    if (currentMode === 'oracle' && oraclePrediction) {
      void oracle.compareUserPick(userText.trim(), walletAddress)
    }

    try {
      /* 3. Assemble memory context */
      const memCtx = await buildMemCtx(walletAddress, sessionCount, firstSessionAt, lastSessionAt)

      /* 4. Build system prompt — roast mode injects the AMMUNITION block */
      const systemPrompt = buildSystemPrompt(
        currentMode,
        memCtx,
        currentMatch,
        currentMode === 'roast' ? (roast.roastBundle ?? undefined) : undefined
      )

      /* 5. Build wire messages from chat history */
      const wireMessages = messages
        .slice(-10)   // last 10 for context window efficiency
        .map((m) => ({
          role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.text,
        }))
      wireMessages.push({ role: 'user', content: userText.trim() })

      /* 6. Create streaming agent message */
      const agentMsgId = crypto.randomUUID()
      const agentMsg: ChatMessage = {
        id: agentMsgId,
        role: 'agent',
        text: '',
        mode: currentMode,
        timestamp: Date.now(),
        isStreaming: true,
      }
      addMessage(agentMsg)

      /* 7. Stream Claude response */
      let fullResponse = ''

      await sendMessage({
        systemPrompt,
        messages: wireMessages,
        mode: currentMode,
        onChunk: (chunk) => {
          fullResponse += chunk
          updateStreaming(agentMsgId, chunk)
        },
        onComplete: (text) => {
          fullResponse = text

          /* Parse oracle tags */
          const oraclePick   = parseOraclePrediction(text)
          const oracleConf   = parseOracleConfidence(text)
          const traitTag     = parseTraitTag(text)
          const receipts     = parseReceipts(text)

          /* Finalise the streaming message first */
          finaliseStreaming(agentMsgId)

          /* Patch the store message with parsed fields */
          useChatStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === agentMsgId
                ? {
                    ...m,
                    text,
                    ...(oraclePick && oracleConf !== null ? {
                      oraclePrediction: {
                        matchId: currentMatch?.id ?? '',
                        matchLabel: currentMatch
                          ? `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`
                          : 'Unknown match',
                        predictedOutcome: oraclePick,
                        confidence: oracleConf,
                        confidenceLevel: oracleConf < 0.4 ? 'low' : oracleConf < 0.7 ? 'mid' : 'high',
                        reasoning: text,
                        relevantMemories: [],
                        generatedAt: Date.now(),
                        sessionCount,
                        isFirstSession: sessionCount <= 1,
                      },
                    } : {}),
                    ...(receipts.length > 0 ? { receipts } : {}),
                    ...(traitTag ? { traitExtracted: traitTag } : {}),
                  }
                : m
            ),
          }))

          /* Oracle prediction sidebar card */
          if (oraclePick && oracleConf !== null) {
            setOraclePrediction({
              matchId: currentMatch?.id ?? '',
              matchLabel: currentMatch
                ? `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`
                : 'Unknown match',
              predictedOutcome: oraclePick,
              confidence: oracleConf,
              confidenceLevel: oracleConf < 0.4 ? 'low' : oracleConf < 0.7 ? 'mid' : 'high',
              reasoning: text,
              relevantMemories: [],
              generatedAt: Date.now(),
              sessionCount,
              isFirstSession: sessionCount <= 1,
            })
          }

          /* Trait timeline event */
          if (traitTag) {
            appendTraitEvent({
              id: crypto.randomUUID(),
              type: 'trait_extracted',
              timestamp: Date.now(),
              traitExtracted: traitTag,
              confidenceDelta: 0,
              mode: currentMode,
              ...(currentMatch ? { matchContext: {
                matchId: currentMatch.id,
                homeTeam: currentMatch.homeTeam,
                awayTeam: currentMatch.awayTeam,
                stage: currentMatch.stage,
                kickoffUTC: currentMatch.kickoffUTC,
              }} : {}),
            })
          }

          /* Save agent turn to MemWal (fire-and-forget) */
          void saveTurn(walletAddress, {
            id: agentMsgId,
            walletAddress,
            text,
            role: 'agent',
            timestamp: Date.now(),
            mode: currentMode,
          })

          /* Fire-and-forget trait extraction */
          extractTraitsAsync(userText.trim(), text, walletAddress)
        },
                onError: (err) => {
          console.error('[useChat] stream error:', err)
          finaliseStreaming(agentMsgId)
        },
      })
    } catch (err) {
      console.error('[useChat] send error:', err)
    } finally {
      sendingRef.current = false
      setLoading(false)
    }
  }, [
    walletAddress, currentMode, currentMatch, messages,
    sessionCount, firstSessionAt, lastSessionAt,
    addMessage, updateStreaming, finaliseStreaming, setLoading,
    setOraclePrediction, appendTraitEvent, oracle, roast,
  ])

  /* ── Switch mode ── */
  const switchMode = useCallback((mode: OracleMode) => {
    setMode(mode)
    clearMessages()
    oracle.clearComparison()

    const announcement = getModeAnnouncement(mode, sessionCount, traitSignalCount)
    const systemMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'agent',
      text: announcement,
      mode,
      timestamp: Date.now(),
    }
    addMessage(systemMsg)
  }, [setMode, clearMessages, addMessage, sessionCount, traitSignalCount, oracle])

  /* ── Set match ── */
  const setMatch = useCallback((match: MatchFixture | null) => {
    setCurrentMatch(match)
    oracle.clearComparison()
  }, [setCurrentMatch, oracle])

  /* ── Recall recent context (for Oracle pre-prediction trigger) ── */
  const recallForOracle = useCallback(async () => {
    if (!walletAddress || !currentMatch) return
    const turns = await getRecentTurns(
      walletAddress,
      `${currentMatch.homeTeam} ${currentMatch.awayTeam} prediction opinion`,
      5
    )
    return turns.map((t) => t.text).join('\n')
  }, [walletAddress, currentMatch])

  return {
    messages,
    currentMode,
    currentMatch,
    isLoading,
    oraclePrediction,
    send,
    switchMode,
    setMatch,
    recallForOracle,
    walletAddress,
    /* Oracle lifecycle */
    isPredicting: oracle.isPredicting,
    predictionError: oracle.predictionError,
    comparison: oracle.comparison,
    /* Roast lifecycle */
    roastBundle: roast.roastBundle,
    isLoadingRoast: roast.isLoadingRoast,
  }
}
