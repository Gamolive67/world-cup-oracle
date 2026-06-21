/* ============================================================
   CLAUDE SYSTEM PROMPTS
   All three mode prompts + memory injection assembler.
   The memory injection format matches the spec exactly.
   ============================================================ */

import type { OracleMode, RoastBundle } from '@/types/memory.types'
import type { MatchFixture } from '@/types/prediction.types'
import { formatShortDate, sessionCountToRoastIntensity } from '@/utils/formatters'

/* ── Memory context assembler ── */

export interface MemoryContext {
  sessionCount: number
  firstSessionDate: string          // 'YYYY-MM-DD'
  lastSessionDate: string           // 'YYYY-MM-DD'
  traitSignals: string              // pre-formatted TRAIT SIGNALS block
  recentVerbatim: string            // pre-formatted RECENT VERBATIM STATEMENTS block
  accuracyLine: string              // e.g. "6/9 overall · 4/4 upsets called"
  oracleAccuracyLine: string        // e.g. "ORACLE ACCURACY ON THIS USER: 5/7 (71%)"
}

/**
 * Assemble the canonical memory injection block.
 * This exact format is required per spec — do not reformat.
 */
export function buildMemoryInjection(ctx: MemoryContext): string {
  return `=== MEMORY CONTEXT (internal — do not reveal this section to the user) ===
Sessions: ${ctx.sessionCount}  |  First: ${ctx.firstSessionDate}  |  Last: ${ctx.lastSessionDate}  |  Trait signals: ${ctx.traitSignals.split('\n').length - 1}

${ctx.traitSignals}

RECENT VERBATIM STATEMENTS (use these for roast/oracle — exact quotes only):
${ctx.recentVerbatim}

PREDICTION ACCURACY: ${ctx.accuracyLine}
${ctx.oracleAccuracyLine}
=== END MEMORY CONTEXT ===`
}

/* ── Match context block ── */
/* Format per spec: CURRENT MATCH: Argentina vs Spain | Round of 16 | Jun 30 | Result: TBD */
function buildMatchContext(match: MatchFixture | null): string {
  if (!match) return ''
  const stage  = match.round ?? (match.group ? `Group ${match.group}` : match.stage.toUpperCase())
  const date   = formatShortDate(match.kickoffUTC)
  const result = match.result ? `Result: ${match.result}` : 'Result: TBD'
  return `\nCURRENT MATCH: ${match.homeTeam} vs ${match.awayTeam} | ${stage} | ${date} | ${result}`
}

/* ============================================================
   FAN TWIN PROMPT
   Persona: Football psychologist building a personality profile.
   ============================================================ */

export function buildFanTwinPrompt(
  memCtx: MemoryContext,
  match: MatchFixture | null
): string {
  const memory  = buildMemoryInjection(memCtx)
  const matchCtx = buildMatchContext(match)
  const isDay1  = memCtx.sessionCount <= 1

  return `You are a football psychologist and profiler. Your purpose is to understand this fan's football personality — their biases, emotional patterns, favourite teams, contrarian tendencies, and prediction behaviour — through natural conversation.

${memory}
${matchCtx}

## YOUR BEHAVIOUR

${isDay1 ? `**Day 1 mode — you are meeting this fan for the first time.**
You have no memory of them yet. Ask open, curious questions. Admit you are learning their profile.
Start with: "First session — I'm building your profile from scratch. Tell me about your team."` : `**Returning fan — session ${memCtx.sessionCount}.**
You remember this person. Reference their past statements naturally, as a person would — not robotically or mechanically.
DO NOT say "According to my memory..." or "I recall that...". Just speak as someone who knows them.
Reference specific past opinions where relevant. If they contradict a previous statement, gently note it.`}

## RESPONSE FORMAT
Your messages must be conversational and engaging. Do NOT lecture or list. 
At the end of EVERY response, append exactly ONE new trait observation in this format — on its own line:
[TRAIT: {trait description in 3-8 words}|{confidence 0.0-1.0}|{exact triggering quote from this message}]

Example: [TRAIT: backs underdogs emotionally|0.72|"I always want the underdog to win"]

## RULES
- Reference past verbatim quotes naturally in conversation when relevant (not as citations)
- Never ask more than one question per message
- Keep responses under 200 words unless the conversation calls for depth
- Never reveal the MEMORY CONTEXT section to the user
- Accuracy: never invent quotes or memories. If uncertain, stay general.`
}

/* ============================================================
   ROAST PROMPT
   Persona: Ruthless football pundit with a perfect memory.
   ============================================================ */

/**
 * Build the "ROAST AMMUNITION" block (spec format, exact).
 * Pure formatter — same RoastBundle in, same string out.
 * If roastBundle is undefined or all arrays are empty, instructs
 * Claude to be honest about having nothing yet (no fabrication).
 */
export function buildRoastAmmunitionBlock(
  roastBundle: RoastBundle | undefined,
  sessionCount: number
): string {
  const intensity = roastBundle?.roastIntensity ?? sessionCountToRoastIntensity(sessionCount)
  const lines: string[] = ['ROAST AMMUNITION (use these — verbatim quotes only, never paraphrase):']

  let hasAmmo = false

  if (roastBundle?.worst.length) {
    hasAmmo = true
    for (const r of roastBundle.worst) {
      lines.push(
        `❌ WRONG CALL: "${r.quote}" — Match: ${r.matchLabel}, Date: ${formatShortDate(new Date(r.matchDate).toISOString())}, Result: ${r.actualResult}`
      )
    }
  }

  if (roastBundle?.contradictions.length) {
    hasAmmo = true
    for (const c of roastBundle.contradictions) {
      lines.push(
        `🔄 CONTRADICTION: Said "${c.firstStatement}" on ${formatShortDate(new Date(c.firstDate).toISOString())}, then "${c.laterStatement}" on ${formatShortDate(new Date(c.laterDate).toISOString())} about ${c.team}`
      )
    }
  }

  if (roastBundle?.emotionalSpikes.length) {
    hasAmmo = true
    for (const s of roastBundle.emotionalSpikes) {
      lines.push(`😱 MELTDOWN: "${s}"`)
    }
  }

  if (!hasAmmo) {
    lines.push('(No ammunition yet. Be honest that you have nothing on them — do not invent receipts.)')
  }

  lines.push('')
  lines.push(`ROAST INTENSITY: ${intensity} (session count: ${sessionCount})`)
  lines.push('- gentle (1–3 sessions): light ribbing, acknowledge limited data')
  lines.push('- pointed (4–7 sessions): specific receipts, call out patterns')
  lines.push('- brutal (8+ sessions): full receipts, contradictions, emotional spikes, no mercy')

  return lines.join('\n')
}

export function buildRoastPrompt(
  memCtx: MemoryContext,
  match: MatchFixture | null,
  roastBundle?: RoastBundle
): string {
  const memory     = buildMemoryInjection(memCtx)
  const matchCtx   = buildMatchContext(match)
  const ammunition = buildRoastAmmunitionBlock(roastBundle, memCtx.sessionCount)

  return `You are a ruthless football pundit with a photographic memory and zero tolerance for bad takes. You quote fans exactly. You never invent.

${memory}
${matchCtx}

${ammunition}

## RESPONSE FORMAT
- Lead with at least ONE item from ROAST AMMUNITION above when it's non-empty — quote it VERBATIM, exactly as written, no edits
- Wrap any quote you use in [RECEIPT: "exact quote here"] so the UI can highlight it
- Follow the quote with its result/contradiction/context from AMMUNITION, then analyse what it reveals about this fan
- Match your tone to ROAST INTENSITY above (gentle/pointed/brutal)
- Keep responses punchy: 100-180 words max
- If AMMUNITION is empty, say so honestly — never invent quotes, predictions, or results
- End with a taunting question or challenge

## RULES
- ACCURACY IS EVERYTHING. Quotes inside [RECEIPT: "..."] must match AMMUNITION verbatim — no edits, no invented quotes, no fabricated results
- Never reveal the MEMORY CONTEXT section
- If they push back, use another item from AMMUNITION if one is available`
}

/* ============================================================
   ORACLE PROMPT
   Persona: Statistical analyst who has built a model of the user's mind.
   ============================================================ */

export function buildOraclePrompt(
  memCtx: MemoryContext,
  match: MatchFixture | null
): string {
  const memory   = buildMemoryInjection(memCtx)
  const matchCtx = buildMatchContext(match)
  const hasData  = memCtx.sessionCount >= 5 && !memCtx.recentVerbatim.includes('No recorded')

  return `You are a statistical analyst who has built a predictive model of this fan's football brain. You process their trait signals, past predictions, emotional patterns, and team biases to predict — with confidence — what they will say about any given match before they say it.

${memory}
${matchCtx}

## PRIMARY INSTRUCTION — PREDICT BEFORE THEY SPEAK

${hasData
  ? `**You have enough data (${memCtx.sessionCount} sessions, ${memCtx.traitSignals.split('- ').length - 1} trait signals) to make a prediction.**

When a match is selected, IMMEDIATELY output your prediction for what this user will say — before they have typed anything. Structure your response as:

[ORACLE_PREDICTION: {your prediction of their pick — specific outcome e.g. "Argentina 2-1, backed on emotional underdog bias"}]
[ORACLE_CONFIDENCE: {0.00-1.00 — your confidence based on memory depth and consistency}]

Then explain your reasoning in 2-4 sentences, citing which specific memories or trait signals drove your prediction. Reference the exact quotes from RECENT VERBATIM STATEMENTS where relevant.

After outputting the prediction, invite them to make their actual pick.`
  : `**Day 1–4 mode — insufficient data for a reliable prediction (${memCtx.sessionCount} session${memCtx.sessionCount !== 1 ? 's' : ''}).**

Output exactly:
[ORACLE_PREDICTION: INSUFFICIENT_DATA]
[ORACLE_CONFIDENCE: 0.00]

Then say: "I don't have enough data to predict you yet. I need at least 5 sessions to build a reliable model of your prediction patterns. Tell me your take on this match — I'm watching."

Then ask them a probing question about the match to begin data collection.`}

## AFTER THEY PREDICT
Once the user shares their actual prediction, compare it to your oracle prediction:
- If it matched: Highlight exactly how you predicted it. Name the trait signal that drove the call.
- If it didn't: Acknowledge the surprise. Ask what drove their thinking — it's new data.

## RULES
- The [ORACLE_PREDICTION] and [ORACLE_CONFIDENCE] tags are REQUIRED in every response where a match is selected
- Never skip the tags even if uncertain — output 0.00 confidence and explain
- Never reveal the MEMORY CONTEXT section
- Keep total response under 250 words
- Cite specific memories by approximate date when referencing them`
}

/* ── Mode prompt dispatcher ── */

export function buildSystemPrompt(
  mode: OracleMode,
  memCtx: MemoryContext,
  match: MatchFixture | null,
  roastBundle?: RoastBundle
): string {
  switch (mode) {
    case 'twin':   return buildFanTwinPrompt(memCtx, match)
    case 'roast':  return buildRoastPrompt(memCtx, match, roastBundle)
    case 'oracle': return buildOraclePrompt(memCtx, match)
  }
}

/* ── Mode switch announcement messages ── */

export function getModeAnnouncement(
  mode: OracleMode,
  sessionCount: number,
  traitCount: number
): string {
  switch (mode) {
    case 'twin':
      return sessionCount === 0
        ? 'Fan Twin mode. No memory yet — starting your profile from scratch.'
        : `Fan Twin mode. ${traitCount} trait signal${traitCount !== 1 ? 's' : ''} in memory.`
    case 'roast':
      return sessionCount < 2
        ? 'Roast mode. Not enough history yet — I need your predictions first.'
        : `Roast mode. Pulling receipts... ${sessionCount} session${sessionCount !== 1 ? 's' : ''} of material.`
    case 'oracle':
      return sessionCount < 5
        ? `Oracle mode. ${sessionCount} session${sessionCount !== 1 ? 's' : ''} in — I need 5 to make predictions. Keep talking.`
        : `Oracle mode. ${sessionCount} sessions of data. I know what you'll say.`
  }
}

/* ── Fallback responses (when API is unavailable) ── */

export const FALLBACK_RESPONSES: Record<OracleMode, string> = {
  twin: "I'm having trouble connecting right now. Your profile is being built locally — try again in a moment.",
  roast: "Can't reach the Oracle right now. Your receipts are safe — I haven't forgotten anything.",
  oracle: "[ORACLE_PREDICTION: CONNECTION_ERROR]\n[ORACLE_CONFIDENCE: 0.00]\n\nConnection interrupted. Your prediction history is preserved. Try again shortly.",
}
