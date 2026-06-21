/**
 * World Cup Oracle — Cloudflare Worker Proxy
 *
 * Routes:
 *   POST /v1/messages  → Groq API (non-streaming, faked as SSE stream)
 *   GET  /fixtures     → openfootball GitHub raw JSON (CORS proxy)
 */

export interface Env {
  GROQ_API_KEY: string
  ALLOWED_ORIGIN?: string
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_MODEL   = 'llama-3.3-70b-versatile'
const FIXTURES_URL = 'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    /* ── CORS preflight ── */
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env) })
    }

    /* ── GET /fixtures ── */
    if (request.method === 'GET' && (url.pathname === '/fixtures' || url.pathname === '/fixtures/live')) {
      try {
        const res  = await fetch(FIXTURES_URL, { headers: { 'Accept': 'application/json' } })
        const data = await res.text()
        return new Response(data, {
          status: res.status,
          headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
        })
      } catch {
        return new Response(JSON.stringify({ error: 'Fixtures unavailable' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
        })
      }
    }

    /* ── POST /v1/messages → Groq ── */
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
      })
    }

    let body: Record<string, unknown>
    try {
      body = await request.json() as Record<string, unknown>
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
      })
    }

    const wantsStream = body.stream === true

    /* Convert Anthropic → Groq format */
    const anthropicMessages = (body.messages ?? []) as Array<{ role: string; content: unknown }>
    const systemPrompt = body.system as string | undefined

    const messages: Array<{ role: string; content: string }> = []
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })

    for (const msg of anthropicMessages) {
      const content = typeof msg.content === 'string'
        ? msg.content
        : Array.isArray(msg.content)
          ? (msg.content as Array<{ type: string; text?: string }>)
              .filter(b => b.type === 'text').map(b => b.text ?? '').join('\n')
          : String(msg.content)
      messages.push({ role: msg.role === 'assistant' ? 'assistant' : 'user', content })
    }

    /* Always call Groq non-streaming — we fake SSE ourselves */
    let groqRes: Response
    try {
      groqRes = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model:       GROQ_MODEL,
          messages,
          max_tokens:  (body.max_tokens as number) ?? 1024,
          temperature: 0.7,
          stream:      false,
        }),
      })
    } catch {
      return new Response(JSON.stringify({ error: 'Groq unreachable' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
      })
    }

    const groqData = await groqRes.json() as {
      choices?: Array<{ message?: { content?: string } }>
      error?: { message: string }
    }

    if (!groqRes.ok || groqData.error) {
      return new Response(JSON.stringify({ error: groqData.error?.message ?? 'Groq error' }), {
        status: groqRes.status,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
      })
    }

    const text = groqData.choices?.[0]?.message?.content ?? ''

    /* If client wants SSE stream, fake it by sending the full text as one chunk */
    if (wantsStream) {
      const msgId = `msg_${Date.now()}`

      const sseEvents = [
        `data: ${JSON.stringify({ type: 'message_start', message: { id: msgId, type: 'message', role: 'assistant', content: [], model: GROQ_MODEL, usage: { input_tokens: 0, output_tokens: 0 } } })}\n\n`,
        `data: ${JSON.stringify({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } })}\n\n`,
        `data: ${JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } })}\n\n`,
        `data: ${JSON.stringify({ type: 'content_block_stop', index: 0 })}\n\n`,
        `data: ${JSON.stringify({ type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 0 } })}\n\n`,
        `data: ${JSON.stringify({ type: 'message_stop' })}\n\n`,
        'data: [DONE]\n\n',
      ].join('')

      return new Response(sseEvents, {
        status: 200,
        headers: {
          'Content-Type':  'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection':    'keep-alive',
          ...corsHeaders(env),
        },
      })
    }

    /* Non-streaming: return Anthropic-format JSON */
    return new Response(JSON.stringify({
      id:            `msg_${Date.now()}`,
      type:          'message',
      role:          'assistant',
      content:       [{ type: 'text', text }],
      model:         GROQ_MODEL,
      stop_reason:   'end_turn',
      stop_sequence: null,
      usage:         { input_tokens: 0, output_tokens: 0 },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
    })
  },
}

function corsHeaders(env: Env): Record<string, string> {
  return {
    'Access-Control-Allow-Origin':  env.ALLOWED_ORIGIN ?? '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age':       '86400',
  }
}