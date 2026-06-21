/* ============================================================
   FORMATTERS
   Pure utility functions — no imports from project source.
   ============================================================ */

import { format, formatDistanceToNow, parseISO } from 'date-fns'

/* ── Address ── */

export function shortenAddress(address: string, prefixLen = 6, suffixLen = 4): string {
  if (!address || address.length <= prefixLen + suffixLen + 3) return address
  return `${address.slice(0, prefixLen)}...${address.slice(-suffixLen)}`
}

/* ── Date/time ── */

export function formatDate(ts: number | string | undefined): string {
  if (!ts) return '—'
  try {
    const date = typeof ts === 'string' ? parseISO(ts) : new Date(ts)
    return format(date, 'MMM d, yyyy')
  } catch {
    return '—'
  }
}

export function formatDateTime(ts: number | string | undefined): string {
  if (!ts) return '—'
  try {
    const date = typeof ts === 'string' ? parseISO(ts) : new Date(ts)
    return format(date, 'MMM d · HH:mm')
  } catch {
    return '—'
  }
}

export function formatRelative(ts: number | undefined): string {
  if (!ts) return '—'
  try {
    return formatDistanceToNow(new Date(ts), { addSuffix: true })
  } catch {
    return '—'
  }
}

export function formatISODay(isoString: string): string {
  try {
    return format(parseISO(isoString), 'EEE d MMM')
  } catch {
    return isoString.slice(0, 10)
  }
}

export function formatShortDate(isoString: string): string {
  try {
    return format(parseISO(isoString), 'MMM d')
  } catch {
    return isoString.slice(5, 10)
  }
}

/* ── Numbers ── */

export function formatPct(value: number, decimals = 0): string {
  return `${(value * 100).toFixed(decimals)}%`
}

export function formatConfidence(value: number): string {
  return `${Math.round(value * 100)}%`
}

export function formatAccuracy(correct: number, total: number): string {
  if (total === 0) return '—'
  return `${correct}/${total} (${Math.round((correct / total) * 100)}%)`
}

/* ── Memory depth ── */

export function sessionCountToDepthPct(sessionCount: number): number {
  return Math.min(Math.round((sessionCount / 20) * 100), 100)
}

export function depthLabel(pct: number): string {
  if (pct === 0) return 'No memory yet'
  if (pct < 20) return 'Just started'
  if (pct < 50) return 'Building...'
  if (pct < 75) return 'Developing'
  if (pct < 90) return 'Deep memory'
  return 'Full depth'
}

/* ── Roast intensity ── */

import type { RoastIntensity } from '@/types/memory.types'

export function sessionCountToRoastIntensity(sessionCount: number): RoastIntensity {
  if (sessionCount <= 3) return 'gentle'
  if (sessionCount <= 7) return 'pointed'
  return 'brutal'
}

/* ── Match ── */

export function formatKickoff(isoString: string): string {
  try {
    const date = parseISO(isoString)
    return format(date, "EEE d MMM · HH:mm 'UTC'")
  } catch {
    return isoString
  }
}

export function stageLabel(stage: string): string {
  const labels: Record<string, string> = {
    group:  'Group Stage',
    r32:    'Round of 32',
    r16:    'Round of 16',
    qf:     'Quarter-Final',
    sf:     'Semi-Final',
    '3rd':  'Third Place',
    final:  'Final',
  }
  return labels[stage] ?? stage
}

/* ── Oracle confidence level ── */

export function confidenceLevel(score: number): 'low' | 'mid' | 'high' {
  if (score < 0.4) return 'low'
  if (score < 0.7) return 'mid'
  return 'high'
}

export function confidenceLabel(score: number): string {
  if (score < 0.3) return 'Very uncertain'
  if (score < 0.5) return 'Leaning'
  if (score < 0.7) return 'Confident'
  if (score < 0.85) return 'Very confident'
  return 'Near-certain'
}
