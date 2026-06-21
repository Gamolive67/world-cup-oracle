/**
 * Live Fixtures Client — openfootball/worldcup.json
 * Source: https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json
 * No API key needed. Updated daily by the openfootball community.
 * Falls back to static data on any error. Cache TTL: 5 minutes.
 */

import type { MatchFixture } from '@/types/prediction.types'
import { ALL_FIXTURES } from './worldcup2026'

const OPENFOOTBALL_URL =
  'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json'

const CACHE_TTL = 5 * 60 * 1000

/* ── Flag emoji lookup ── */
const FLAGS: Record<string, string> = {
  'Mexico': '🇲🇽', 'South Africa': '🇿🇦', 'South Korea': '🇰🇷',
  'Czech Republic': '🇨🇿', 'Canada': '🇨🇦',
  'Bosnia & Herzegovina': '🇧🇦', 'Bosnia and Herzegovina': '🇧🇦',
  'Qatar': '🇶🇦', 'Switzerland': '🇨🇭',
  'Brazil': '🇧🇷', 'Morocco': '🇲🇦', 'Haiti': '🇭🇹', 'Scotland': '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  'USA': '🇺🇸', 'United States': '🇺🇸',
  'Paraguay': '🇵🇾', 'Australia': '🇦🇺', 'Turkey': '🇹🇷',
  'Germany': '🇩🇪', 'Curaçao': '🇨🇼', 'Ivory Coast': '🇨🇮',
  "Côte d'Ivoire": '🇨🇮', 'Ecuador': '🇪🇨',
  'Netherlands': '🇳🇱', 'Japan': '🇯🇵', 'Sweden': '🇸🇪', 'Tunisia': '🇹🇳',
  'Belgium': '🇧🇪', 'Egypt': '🇪🇬', 'Iran': '🇮🇷', 'New Zealand': '🇳🇿',
  'Spain': '🇪🇸', 'Cape Verde': '🇨🇻', 'Saudi Arabia': '🇸🇦', 'Uruguay': '🇺🇾',
  'France': '🇫🇷', 'Senegal': '🇸🇳', 'Iraq': '🇮🇶', 'Norway': '🇳🇴',
  'Argentina': '🇦🇷', 'Algeria': '🇩🇿', 'Austria': '🇦🇹', 'Jordan': '🇯🇴',
  'Portugal': '🇵🇹', 'DR Congo': '🇨🇩', 'Uzbekistan': '🇺🇿', 'Colombia': '🇨🇴',
  'England': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'Croatia': '🇭🇷', 'Ghana': '🇬🇭', 'Panama': '🇵🇦',
}

function getFlag(team: string): string {
  return FLAGS[team] ?? '🏳️'
}

/* ── Real shape from openfootball ── */
interface OFMatch {
  round: string         // "Matchday 1", "Round of 16", "Final", etc.
  date: string          // "2026-06-11"
  time?: string         // "13:00 UTC-6"
  team1: string         // "Mexico"
  team2: string         // "South Africa"
  group?: string        // "Group A" (only group stage)
  ground?: string       // "Mexico City"
  score?: {
    ft?: [number, number]
    et?: [number, number]
    p?: [number, number]
  }
}

interface OFRoot {
  name: string
  matches: OFMatch[]
}

function mapStage(round: string): MatchFixture['stage'] {
  const r = round.toLowerCase()
  if (r.includes('matchday') || r.includes('group')) return 'group'
  if (r.includes('round of 32') || r.includes('r32'))  return 'r32'
  if (r.includes('round of 16') || r.includes('r16'))  return 'r16'
  if (r.includes('quarter'))                            return 'qf'
  if (r.includes('semi'))                               return 'sf'
  if (r.includes('third') || r.includes('3rd') || r.includes('bronze')) return '3rd'
  if (r.includes('final'))                              return 'final'
  return 'group'
}

function parseKickoff(date: string, time?: string): string {
  // time is like "13:00 UTC-6" — strip timezone label, convert to UTC
  if (!time) return `${date}T00:00:00Z`
  const match = time.match(/(\d{1,2}):(\d{2})\s*UTC([+-]\d+)?/)
  if (!match) return `${date}T00:00:00Z`
  const hours   = parseInt(match[1]!)
  const minutes = parseInt(match[2]!)
  const offset  = parseInt(match[3] ?? '0')
  // Convert local time to UTC
  const utcHours = ((hours - offset) + 24) % 24
  return `${date}T${String(utcHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00Z`
}

function ofMatchToFixture(match: OFMatch, index: number): MatchFixture {
  const stage   = mapStage(match.round)
  const kickoff = parseKickoff(match.date, match.time)

  let result: string | undefined
  let winner: MatchFixture['winner']

  if (match.score?.ft) {
    const [h, a] = match.score.ft
    result = `${h}-${a}`
    if (h > a)      winner = 'home'
    else if (a > h) winner = 'away'
    else            winner = 'draw'
  }

  const groupLetter = match.group?.replace('Group ', '')

  const fixture: MatchFixture = {
    id:          `of-${index}`,
    homeTeam:    match.team1,
    awayTeam:    match.team2,
    homeFlag:    getFlag(match.team1),
    awayFlag:    getFlag(match.team2),
    stage,
    round:       match.round,
    kickoffUTC:  kickoff,
    stadiumCity: match.ground ?? '',
    ...(groupLetter ? { group: groupLetter } : {}),
    ...(result  ? { result }  : {}),
    ...(winner  ? { winner }  : {}),
  }

  return fixture
}

/* ── Cache ── */
let cachedFixtures: MatchFixture[] | null = null
let cacheTimestamp = 0

export async function fetchLiveFixtures(): Promise<MatchFixture[]> {
  if (cachedFixtures && Date.now() - cacheTimestamp < CACHE_TTL) {
    return cachedFixtures
  }

  try {
    const res = await fetch(OPENFOOTBALL_URL, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const json: OFRoot = await res.json()

    if (!Array.isArray(json.matches)) {
      throw new Error(`Expected json.matches array, got: ${JSON.stringify(Object.keys(json))}`)
    }

    const fixtures = json.matches.map((m, i) => ofMatchToFixture(m, i))

    cachedFixtures = fixtures
    cacheTimestamp = Date.now()

    console.log(`[liveFixtures] Loaded ${fixtures.length} fixtures from openfootball`)
    return fixtures

  } catch (err) {
    console.warn('[liveFixtures] Failed, using static fixtures:', err)
    return ALL_FIXTURES
  }
}

export function invalidateFixturesCache(): void {
  cachedFixtures = null
  cacheTimestamp = 0
}

export async function getLiveUpcomingMatches(): Promise<MatchFixture[]> {
  const fixtures = await fetchLiveFixtures()
  const now = Date.now()
  return fixtures
    .filter(f => new Date(f.kickoffUTC).getTime() > now)
    .sort((a, b) => new Date(a.kickoffUTC).getTime() - new Date(b.kickoffUTC).getTime())
}

export async function getLiveRecentMatches(days = 3): Promise<MatchFixture[]> {
  const fixtures = await fetchLiveFixtures()
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  return fixtures
    .filter(f => f.result && new Date(f.kickoffUTC).getTime() > cutoff)
    .sort((a, b) => new Date(b.kickoffUTC).getTime() - new Date(a.kickoffUTC).getTime())
}

export async function getLiveFixtureById(id: string): Promise<MatchFixture | null> {
  const fixtures = await fetchLiveFixtures()
  return fixtures.find(f => f.id === id) ?? null
}