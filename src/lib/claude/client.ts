/* ============================================================
   CLAUDE API CLIENT
   - Calls VITE_CLAUDE_PROXY_URL (Option A — Cloudflare Worker)
   - Streams responses via SSE
   - Token bucket rate limiter: 20 req / hour per session
   - Exponential backoff retry: 3 attempts, 1s / 2s / 4s
   - Fallback canned responses when API unavailable
   ============================================================ */

import type { OracleMode } from '@/types/memory.types'
import { FALLBACK_RESPONSES } from './prompts'
import { CLAUDE_MAX_TOKENS, CLAUDE_RETRY_ATTEMPTS, CLAUDE_RETRY_DELAYS_MS, CLAUDE_RATE_LIMIT_HOURLY, RATE_LIMIT_KEY } from '@/utils/constants'

const PROXY_URL = import.meta.env.VITE_CLAUDE_PROXY_URL as string | undefined

/* ── Wire message shape ── */
export interface WireMessage {
  role: 'user' | 'assistant'
  content: string
}

/* ── Rate limiter (sliding window in localStorage) ── */

function getRateLimitTimestamps(): number[] {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY)
    return raw ? (JSON.parse(raw) as number[]) : []
  } catch { return [] }
}

function setRateLimitTimestamps(ts: number[]): void {
  try { localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(ts)) } catch { /* ignore */ }
}

function isRateLimited(): boolean {
  const now      = Date.now()
  const hourAgo  = now - 60 * 60 * 1000
  const recent   = getRateLimitTimestamps().filter((t) => t > hourAgo)
  return recent.length >= CLAUDE_RATE_LIMIT_HOURLY
}

function recordRequest(): void {
  const now     = Date.now()
  const hourAgo = now - 60 * 60 * 1000
  const recent  = getRateLimitTimestamps().filter((t) => t > hourAgo)
  setRateLimitTimestamps([...recent, now])
}

/* ── SSE parser ── */

async function* parseSSEStream(
  stream: ReadableStream<Uint8Array>
): AsyncGenerator<string> {
  const reader  = stream.getReader()
  const decoder = new TextDecoder()
  let buffer    = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') return

        try {
          const parsed = JSON.parse(payload) as Record<string, unknown>
          if (parsed.type === 'content_block_delta') {
            const delta = parsed.delta as Record<string, unknown> | undefined
            if (delta?.type === 'text_delta' && typeof delta.text === 'string') {
              yield delta.text
            }
          }
        } catch { /* skip malformed line */ }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/* ── Core send function ── */

export interface SendMessageOptions {
  systemPrompt: string
  messages: WireMessage[]
  mode: OracleMode
  onChunk: (text: string) => void
  onComplete: (fullText: string) => void
  onError: (err: Error) => void
}

async function attemptSend(
  systemPrompt: string,
  messages: WireMessage[]
): Promise<ReadableStream<Uint8Array>> {
  if (!PROXY_URL) {
    throw new Error('VITE_CLAUDE_PROXY_URL is not configured')
  }

  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      max_tokens: CLAUDE_MAX_TOKENS,
      stream: true,
      system: systemPrompt,
      messages,
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    throw new Error(`Claude API error ${res.status}: ${errText}`)
  }

  if (!res.body) throw new Error('No response body from Claude proxy')
  return res.body
}

export async function sendMessage(opts: SendMessageOptions): Promise<void> {
  const { systemPrompt, messages, mode, onChunk, onComplete, onError } = opts

  /* Rate limit check */
  if (isRateLimited()) {
    onError(new Error('Rate limit reached (20 req/hour). Please wait before sending more messages.'))
    return
  }

  /* Retry loop */
  let lastError: Error | null = null
  for (let attempt = 0; attempt < CLAUDE_RETRY_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      const delay = CLAUDE_RETRY_DELAYS_MS[attempt - 1] ?? 4000
      await new Promise((r) => setTimeout(r, delay))
    }

    try {
      const stream   = await attemptSend(systemPrompt, messages)
      recordRequest()

      let fullText = ''
      for await (const chunk of parseSSEStream(stream)) {
        fullText += chunk
        onChunk(chunk)
      }
      onComplete(fullText)
      return
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      console.warn(`[ClaudeClient] attempt ${attempt + 1} failed:`, lastError.message)
    }
  }

  /* All retries failed — use fallback */
  const fallback = FALLBACK_RESPONSES[mode]
  console.warn('[ClaudeClient] using fallback response')
  onChunk(fallback)
  onComplete(fallback)

  /* Still surface the error for logging/UI */
  if (lastError) onError(lastError)
}

/* ── Non-streaming single call (for trait extraction) ── */

export async function sendOnce(
  systemPrompt: string,
  userMessage: string
): Promise<string | null> {
  if (!PROXY_URL) return null
  if (isRateLimited()) return null

  for (let attempt = 0; attempt < CLAUDE_RETRY_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      const delay = CLAUDE_RETRY_DELAYS_MS[attempt - 1] ?? 4000
      await new Promise((r) => setTimeout(r, delay))
    }
    try {
      const res = await fetch(PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          max_tokens: 300,
          stream: false,
          system: systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        }),
      })
      if (!res.ok) continue
      recordRequest()
      const data = await res.json() as { content?: Array<{ text?: string }> }
      return data.content?.[0]?.text ?? null
    } catch {
      /* retry */
    }
  }
  return null
}
