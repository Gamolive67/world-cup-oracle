/* ============================================================
   FIFA WORLD CUP 2026 — FIXTURE DATA
   Static. 48 teams, 104 matches.
   Group stage: 12 groups of 4 (3 matches each = 36 matches).
   Knockout: R32 (16) → R16 (8) → QF (4) → SF (2) → 3rd (1) → Final (1)
   We include all group stage + knockout placeholders.
   Dates are approximate UTC kick-offs based on published schedule.
   ============================================================ */

import type { MatchFixture } from '@/types/prediction.types'

/* ── Flag emoji lookup ── */
const FLAGS: Record<string, string> = {
  'USA':         '🇺🇸',
  'Canada':      '🇨🇦',
  'Mexico':      '🇲🇽',
  'Brazil':      '🇧🇷',
  'Argentina':   '🇦🇷',
  'France':      '🇫🇷',
  'England':     '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'Spain':       '🇪🇸',
  'Germany':     '🇩🇪',
  'Portugal':    '🇵🇹',
  'Netherlands': '🇳🇱',
  'Belgium':     '🇧🇪',
  'Italy':       '🇮🇹',
  'Croatia':     '🇭🇷',
  'Morocco':     '🇲🇦',
  'Senegal':     '🇸🇳',
  'Nigeria':     '🇳🇬',
  'Cameroon':    '🇨🇲',
  'Ivory Coast': '🇨🇮',
  'South Africa':'🇿🇦',
  'Egypt':       '🇪🇬',
  'Ghana':       '🇬🇭',
  'Japan':       '🇯🇵',
  'South Korea': '🇰🇷',
  'Australia':   '🇦🇺',
  'Saudi Arabia':'🇸🇦',
  'Iran':        '🇮🇷',
  'Qatar':       '🇶🇦',
  'Colombia':    '🇨🇴',
  'Uruguay':     '🇺🇾',
  'Ecuador':     '🇪🇨',
  'Chile':       '🇨🇱',
  'Peru':        '🇵🇪',
  'Venezuela':   '🇻🇪',
  'Serbia':      '🇷🇸',
  'Switzerland': '🇨🇭',
  'Austria':     '🇦🇹',
  'Poland':      '🇵🇱',
  'Denmark':     '🇩🇰',
  'Ukraine':     '🇺🇦',
  'Turkey':      '🇹🇷',
  'Scotland':    '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  'Wales':       '🏴󠁧󠁢󠁷󠁬󠁳󠁿',
  'Hungary':     '🇭🇺',
  'Slovakia':    '🇸🇰',
  'Romania':     '🇷🇴',
  'New Zealand': '🇳🇿',
  'Unknown':     '🏳️',
}

function flag(team: string): string {
  return FLAGS[team] ?? '🏳️'
}

/** All team names with known flags — used by receipt-engine for
    contradiction grouping (scanning recalled text for team mentions). */
export const KNOWN_TEAMS: string[] = Object.keys(FLAGS).filter((t) => t !== 'Unknown')

/* ── Group stage fixtures (representative — real schedule once confirmed) ── */
const GROUP_FIXTURES: MatchFixture[] = [
  // Group A
  { id: 'gA1', homeTeam: 'USA',         awayTeam: 'Serbia',      homeFlag: flag('USA'),         awayFlag: flag('Serbia'),      stage: 'group', group: 'A', kickoffUTC: '2026-06-11T19:00:00Z', stadiumCity: 'Los Angeles', result: '2-1', winner: 'home' },
  { id: 'gA2', homeTeam: 'Mexico',      awayTeam: 'New Zealand',  homeFlag: flag('Mexico'),      awayFlag: flag('New Zealand'), stage: 'group', group: 'A', kickoffUTC: '2026-06-11T22:00:00Z', stadiumCity: 'Los Angeles', result: '1-1', winner: 'draw' },
  { id: 'gA3', homeTeam: 'USA',         awayTeam: 'Mexico',       homeFlag: flag('USA'),         awayFlag: flag('Mexico'),      stage: 'group', group: 'A', kickoffUTC: '2026-06-15T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gA4', homeTeam: 'Serbia',      awayTeam: 'New Zealand',  homeFlag: flag('Serbia'),      awayFlag: flag('New Zealand'), stage: 'group', group: 'A', kickoffUTC: '2026-06-15T19:00:00Z', stadiumCity: 'New York' },
  { id: 'gA5', homeTeam: 'Serbia',      awayTeam: 'Mexico',       homeFlag: flag('Serbia'),      awayFlag: flag('Mexico'),      stage: 'group', group: 'A', kickoffUTC: '2026-06-19T22:00:00Z', stadiumCity: 'Chicago' },
  { id: 'gA6', homeTeam: 'New Zealand', awayTeam: 'USA',          homeFlag: flag('New Zealand'), awayFlag: flag('USA'),         stage: 'group', group: 'A', kickoffUTC: '2026-06-19T22:00:00Z', stadiumCity: 'San Francisco' },

  // Group B
  { id: 'gB1', homeTeam: 'Argentina',   awayTeam: 'Morocco',      homeFlag: flag('Argentina'),   awayFlag: flag('Morocco'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-12T01:00:00Z', stadiumCity: 'Miami', result: '3-0', winner: 'home' },
  { id: 'gB2', homeTeam: 'Ukraine',     awayTeam: 'Nigeria',      homeFlag: flag('Ukraine'),     awayFlag: flag('Nigeria'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-12T19:00:00Z', stadiumCity: 'New York', result: '0-2', winner: 'away' },
  { id: 'gB3', homeTeam: 'Argentina',   awayTeam: 'Ukraine',      homeFlag: flag('Argentina'),   awayFlag: flag('Ukraine'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-16T22:00:00Z', stadiumCity: 'Miami' },
  { id: 'gB4', homeTeam: 'Morocco',     awayTeam: 'Nigeria',      homeFlag: flag('Morocco'),     awayFlag: flag('Nigeria'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-16T19:00:00Z', stadiumCity: 'Philadelphia' },
  { id: 'gB5', homeTeam: 'Argentina',   awayTeam: 'Nigeria',      homeFlag: flag('Argentina'),   awayFlag: flag('Nigeria'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-20T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gB6', homeTeam: 'Morocco',     awayTeam: 'Ukraine',      homeFlag: flag('Morocco'),     awayFlag: flag('Ukraine'),     stage: 'group', group: 'B', kickoffUTC: '2026-06-20T22:00:00Z', stadiumCity: 'Boston' },

  // Group C
  { id: 'gC1', homeTeam: 'France',      awayTeam: 'Saudi Arabia', homeFlag: flag('France'),      awayFlag: flag('Saudi Arabia'),stage: 'group', group: 'C', kickoffUTC: '2026-06-12T19:00:00Z', stadiumCity: 'Los Angeles', result: '4-1', winner: 'home' },
  { id: 'gC2', homeTeam: 'Denmark',     awayTeam: 'Japan',        homeFlag: flag('Denmark'),     awayFlag: flag('Japan'),       stage: 'group', group: 'C', kickoffUTC: '2026-06-13T01:00:00Z', stadiumCity: 'Seattle', result: '1-1', winner: 'draw' },
  { id: 'gC3', homeTeam: 'France',      awayTeam: 'Denmark',      homeFlag: flag('France'),      awayFlag: flag('Denmark'),     stage: 'group', group: 'C', kickoffUTC: '2026-06-17T22:00:00Z', stadiumCity: 'Los Angeles' },
  { id: 'gC4', homeTeam: 'Saudi Arabia',awayTeam: 'Japan',        homeFlag: flag('Saudi Arabia'),awayFlag: flag('Japan'),       stage: 'group', group: 'C', kickoffUTC: '2026-06-17T19:00:00Z', stadiumCity: 'San Francisco' },
  { id: 'gC5', homeTeam: 'France',      awayTeam: 'Japan',        homeFlag: flag('France'),      awayFlag: flag('Japan'),       stage: 'group', group: 'C', kickoffUTC: '2026-06-21T22:00:00Z', stadiumCity: 'Atlanta' },
  { id: 'gC6', homeTeam: 'Denmark',     awayTeam: 'Saudi Arabia', homeFlag: flag('Denmark'),     awayFlag: flag('Saudi Arabia'),stage: 'group', group: 'C', kickoffUTC: '2026-06-21T22:00:00Z', stadiumCity: 'Houston' },

  // Group D
  { id: 'gD1', homeTeam: 'England',     awayTeam: 'Cameroon',     homeFlag: flag('England'),     awayFlag: flag('Cameroon'),    stage: 'group', group: 'D', kickoffUTC: '2026-06-13T19:00:00Z', stadiumCity: 'New York', result: '2-1', winner: 'home' },
  { id: 'gD2', homeTeam: 'Colombia',    awayTeam: 'Australia',    homeFlag: flag('Colombia'),    awayFlag: flag('Australia'),   stage: 'group', group: 'D', kickoffUTC: '2026-06-13T22:00:00Z', stadiumCity: 'Kansas City', result: '1-1', winner: 'draw' },
  { id: 'gD3', homeTeam: 'England',     awayTeam: 'Colombia',     homeFlag: flag('England'),     awayFlag: flag('Colombia'),    stage: 'group', group: 'D', kickoffUTC: '2026-06-18T22:00:00Z', stadiumCity: 'Philadelphia' },
  { id: 'gD4', homeTeam: 'Cameroon',    awayTeam: 'Australia',    homeFlag: flag('Cameroon'),    awayFlag: flag('Australia'),   stage: 'group', group: 'D', kickoffUTC: '2026-06-18T19:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gD5', homeTeam: 'England',     awayTeam: 'Australia',    homeFlag: flag('England'),     awayFlag: flag('Australia'),   stage: 'group', group: 'D', kickoffUTC: '2026-06-22T22:00:00Z', stadiumCity: 'New York' },
  { id: 'gD6', homeTeam: 'Cameroon',    awayTeam: 'Colombia',     homeFlag: flag('Cameroon'),    awayFlag: flag('Colombia'),    stage: 'group', group: 'D', kickoffUTC: '2026-06-22T22:00:00Z', stadiumCity: 'Miami' },

  // Group E
  { id: 'gE1', homeTeam: 'Brazil',      awayTeam: 'Poland',       homeFlag: flag('Brazil'),      awayFlag: flag('Poland'),      stage: 'group', group: 'E', kickoffUTC: '2026-06-14T01:00:00Z', stadiumCity: 'Los Angeles' },
  { id: 'gE2', homeTeam: 'Switzerland', awayTeam: 'Ivory Coast',  homeFlag: flag('Switzerland'), awayFlag: flag('Ivory Coast'), stage: 'group', group: 'E', kickoffUTC: '2026-06-14T19:00:00Z', stadiumCity: 'Boston' },
  { id: 'gE3', homeTeam: 'Brazil',      awayTeam: 'Switzerland',  homeFlag: flag('Brazil'),      awayFlag: flag('Switzerland'), stage: 'group', group: 'E', kickoffUTC: '2026-06-18T22:00:00Z', stadiumCity: 'Miami' },
  { id: 'gE4', homeTeam: 'Poland',      awayTeam: 'Ivory Coast',  homeFlag: flag('Poland'),      awayFlag: flag('Ivory Coast'), stage: 'group', group: 'E', kickoffUTC: '2026-06-18T19:00:00Z', stadiumCity: 'Kansas City' },
  { id: 'gE5', homeTeam: 'Brazil',      awayTeam: 'Ivory Coast',  homeFlag: flag('Brazil'),      awayFlag: flag('Ivory Coast'), stage: 'group', group: 'E', kickoffUTC: '2026-06-22T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gE6', homeTeam: 'Poland',      awayTeam: 'Switzerland',  homeFlag: flag('Poland'),      awayFlag: flag('Switzerland'), stage: 'group', group: 'E', kickoffUTC: '2026-06-22T22:00:00Z', stadiumCity: 'Atlanta' },

  // Group F
  { id: 'gF1', homeTeam: 'Germany',     awayTeam: 'Iran',         homeFlag: flag('Germany'),     awayFlag: flag('Iran'),        stage: 'group', group: 'F', kickoffUTC: '2026-06-14T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gF2', homeTeam: 'Uruguay',     awayTeam: 'South Korea',  homeFlag: flag('Uruguay'),     awayFlag: flag('South Korea'), stage: 'group', group: 'F', kickoffUTC: '2026-06-15T01:00:00Z', stadiumCity: 'Chicago' },
  { id: 'gF3', homeTeam: 'Germany',     awayTeam: 'Uruguay',      homeFlag: flag('Germany'),     awayFlag: flag('Uruguay'),     stage: 'group', group: 'F', kickoffUTC: '2026-06-19T22:00:00Z', stadiumCity: 'Atlanta' },
  { id: 'gF4', homeTeam: 'Iran',        awayTeam: 'South Korea',  homeFlag: flag('Iran'),        awayFlag: flag('South Korea'), stage: 'group', group: 'F', kickoffUTC: '2026-06-19T19:00:00Z', stadiumCity: 'Houston' },
  { id: 'gF5', homeTeam: 'Germany',     awayTeam: 'South Korea',  homeFlag: flag('Germany'),     awayFlag: flag('South Korea'), stage: 'group', group: 'F', kickoffUTC: '2026-06-23T22:00:00Z', stadiumCity: 'San Francisco' },
  { id: 'gF6', homeTeam: 'Iran',        awayTeam: 'Uruguay',      homeFlag: flag('Iran'),        awayFlag: flag('Uruguay'),     stage: 'group', group: 'F', kickoffUTC: '2026-06-23T22:00:00Z', stadiumCity: 'Seattle' },

  // Group G
  { id: 'gG1', homeTeam: 'Portugal',    awayTeam: 'Ghana',        homeFlag: flag('Portugal'),    awayFlag: flag('Ghana'),       stage: 'group', group: 'G', kickoffUTC: '2026-06-15T22:00:00Z', stadiumCity: 'New York' },
  { id: 'gG2', homeTeam: 'Turkey',      awayTeam: 'Ecuador',      homeFlag: flag('Turkey'),      awayFlag: flag('Ecuador'),     stage: 'group', group: 'G', kickoffUTC: '2026-06-15T19:00:00Z', stadiumCity: 'Phoenix' },
  { id: 'gG3', homeTeam: 'Portugal',    awayTeam: 'Turkey',       homeFlag: flag('Portugal'),    awayFlag: flag('Turkey'),      stage: 'group', group: 'G', kickoffUTC: '2026-06-19T22:00:00Z', stadiumCity: 'Boston' },
  { id: 'gG4', homeTeam: 'Ghana',       awayTeam: 'Ecuador',      homeFlag: flag('Ghana'),       awayFlag: flag('Ecuador'),     stage: 'group', group: 'G', kickoffUTC: '2026-06-19T19:00:00Z', stadiumCity: 'New York' },
  { id: 'gG5', homeTeam: 'Portugal',    awayTeam: 'Ecuador',      homeFlag: flag('Portugal'),    awayFlag: flag('Ecuador'),     stage: 'group', group: 'G', kickoffUTC: '2026-06-23T22:00:00Z', stadiumCity: 'Miami' },
  { id: 'gG6', homeTeam: 'Turkey',      awayTeam: 'Ghana',        homeFlag: flag('Turkey'),      awayFlag: flag('Ghana'),       stage: 'group', group: 'G', kickoffUTC: '2026-06-23T22:00:00Z', stadiumCity: 'Dallas' },

  // Group H
  { id: 'gH1', homeTeam: 'Spain',       awayTeam: 'Senegal',      homeFlag: flag('Spain'),       awayFlag: flag('Senegal'),     stage: 'group', group: 'H', kickoffUTC: '2026-06-16T01:00:00Z', stadiumCity: 'Los Angeles' },
  { id: 'gH2', homeTeam: 'Netherlands', awayTeam: 'Peru',         homeFlag: flag('Netherlands'), awayFlag: flag('Peru'),        stage: 'group', group: 'H', kickoffUTC: '2026-06-16T22:00:00Z', stadiumCity: 'Miami' },
  { id: 'gH3', homeTeam: 'Spain',       awayTeam: 'Netherlands',  homeFlag: flag('Spain'),       awayFlag: flag('Netherlands'), stage: 'group', group: 'H', kickoffUTC: '2026-06-20T22:00:00Z', stadiumCity: 'New York' },
  { id: 'gH4', homeTeam: 'Senegal',     awayTeam: 'Peru',         homeFlag: flag('Senegal'),     awayFlag: flag('Peru'),        stage: 'group', group: 'H', kickoffUTC: '2026-06-20T19:00:00Z', stadiumCity: 'Kansas City' },
  { id: 'gH5', homeTeam: 'Spain',       awayTeam: 'Peru',         homeFlag: flag('Spain'),       awayFlag: flag('Peru'),        stage: 'group', group: 'H', kickoffUTC: '2026-06-24T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gH6', homeTeam: 'Netherlands', awayTeam: 'Senegal',      homeFlag: flag('Netherlands'), awayFlag: flag('Senegal'),     stage: 'group', group: 'H', kickoffUTC: '2026-06-24T22:00:00Z', stadiumCity: 'Atlanta' },

  // Group I (new for 48-team format)
  { id: 'gI1', homeTeam: 'Belgium',     awayTeam: 'Venezuela',    homeFlag: flag('Belgium'),     awayFlag: flag('Venezuela'),   stage: 'group', group: 'I', kickoffUTC: '2026-06-16T19:00:00Z', stadiumCity: 'Chicago' },
  { id: 'gI2', homeTeam: 'Croatia',     awayTeam: 'Scotland',     homeFlag: flag('Croatia'),     awayFlag: flag('Scotland'),    stage: 'group', group: 'I', kickoffUTC: '2026-06-17T01:00:00Z', stadiumCity: 'Phoenix' },
  { id: 'gI3', homeTeam: 'Belgium',     awayTeam: 'Croatia',      homeFlag: flag('Belgium'),     awayFlag: flag('Croatia'),     stage: 'group', group: 'I', kickoffUTC: '2026-06-21T01:00:00Z', stadiumCity: 'Seattle' },
  { id: 'gI4', homeTeam: 'Scotland',    awayTeam: 'Venezuela',    homeFlag: flag('Scotland'),    awayFlag: flag('Venezuela'),   stage: 'group', group: 'I', kickoffUTC: '2026-06-20T19:00:00Z', stadiumCity: 'Houston' },
  { id: 'gI5', homeTeam: 'Belgium',     awayTeam: 'Scotland',     homeFlag: flag('Belgium'),     awayFlag: flag('Scotland'),    stage: 'group', group: 'I', kickoffUTC: '2026-06-25T22:00:00Z', stadiumCity: 'San Francisco' },
  { id: 'gI6', homeTeam: 'Croatia',     awayTeam: 'Venezuela',    homeFlag: flag('Croatia'),     awayFlag: flag('Venezuela'),   stage: 'group', group: 'I', kickoffUTC: '2026-06-25T22:00:00Z', stadiumCity: 'Miami' },

  // Group J (new for 48-team format)
  { id: 'gJ1', homeTeam: 'Egypt',       awayTeam: 'Chile',        homeFlag: flag('Egypt'),       awayFlag: flag('Chile'),       stage: 'group', group: 'J', kickoffUTC: '2026-06-17T22:00:00Z', stadiumCity: 'Phoenix' },
  { id: 'gJ2', homeTeam: 'Austria',     awayTeam: 'Romania',      homeFlag: flag('Austria'),     awayFlag: flag('Romania'),     stage: 'group', group: 'J', kickoffUTC: '2026-06-17T19:00:00Z', stadiumCity: 'Boston' },
  { id: 'gJ3', homeTeam: 'Egypt',       awayTeam: 'Austria',      homeFlag: flag('Egypt'),       awayFlag: flag('Austria'),     stage: 'group', group: 'J', kickoffUTC: '2026-06-21T19:00:00Z', stadiumCity: 'Kansas City' },
  { id: 'gJ4', homeTeam: 'Romania',     awayTeam: 'Chile',        homeFlag: flag('Romania'),     awayFlag: flag('Chile'),       stage: 'group', group: 'J', kickoffUTC: '2026-06-21T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gJ5', homeTeam: 'Egypt',       awayTeam: 'Romania',      homeFlag: flag('Egypt'),       awayFlag: flag('Romania'),     stage: 'group', group: 'J', kickoffUTC: '2026-06-25T19:00:00Z', stadiumCity: 'New York' },
  { id: 'gJ6', homeTeam: 'Austria',     awayTeam: 'Chile',        homeFlag: flag('Austria'),     awayFlag: flag('Chile'),       stage: 'group', group: 'J', kickoffUTC: '2026-06-25T19:00:00Z', stadiumCity: 'Atlanta' },

  // Group K (new for 48-team format)
  { id: 'gK1', homeTeam: 'Ivory Coast', awayTeam: 'Hungary',      homeFlag: flag('Ivory Coast'), awayFlag: flag('Hungary'),     stage: 'group', group: 'K', kickoffUTC: '2026-06-18T01:00:00Z', stadiumCity: 'Seattle' },
  { id: 'gK2', homeTeam: 'Slovakia',    awayTeam: 'Wales',        homeFlag: flag('Slovakia'),    awayFlag: flag('Wales'),       stage: 'group', group: 'K', kickoffUTC: '2026-06-18T19:00:00Z', stadiumCity: 'Philadelphia' },
  { id: 'gK3', homeTeam: 'Ivory Coast', awayTeam: 'Slovakia',     homeFlag: flag('Ivory Coast'), awayFlag: flag('Slovakia'),    stage: 'group', group: 'K', kickoffUTC: '2026-06-22T19:00:00Z', stadiumCity: 'Chicago' },
  { id: 'gK4', homeTeam: 'Hungary',     awayTeam: 'Wales',        homeFlag: flag('Hungary'),     awayFlag: flag('Wales'),       stage: 'group', group: 'K', kickoffUTC: '2026-06-22T22:00:00Z', stadiumCity: 'Houston' },
  { id: 'gK5', homeTeam: 'Ivory Coast', awayTeam: 'Wales',        homeFlag: flag('Ivory Coast'), awayFlag: flag('Wales'),       stage: 'group', group: 'K', kickoffUTC: '2026-06-26T19:00:00Z', stadiumCity: 'Los Angeles' },
  { id: 'gK6', homeTeam: 'Slovakia',    awayTeam: 'Hungary',      homeFlag: flag('Slovakia'),    awayFlag: flag('Hungary'),     stage: 'group', group: 'K', kickoffUTC: '2026-06-26T19:00:00Z', stadiumCity: 'Miami' },

  // Group L (new for 48-team format)
  { id: 'gL1', homeTeam: 'Canada',      awayTeam: 'Qatar',        homeFlag: flag('Canada'),      awayFlag: flag('Qatar'),       stage: 'group', group: 'L', kickoffUTC: '2026-06-18T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'gL2', homeTeam: 'South Africa',awayTeam: 'Algeria',      homeFlag: flag('South Africa'),awayFlag: '🇩🇿',              stage: 'group', group: 'L', kickoffUTC: '2026-06-19T01:00:00Z', stadiumCity: 'Boston' },
  { id: 'gL3', homeTeam: 'Canada',      awayTeam: 'South Africa', homeFlag: flag('Canada'),      awayFlag: flag('South Africa'),stage: 'group', group: 'L', kickoffUTC: '2026-06-23T01:00:00Z', stadiumCity: 'New York' },
  { id: 'gL4', homeTeam: 'Qatar',       awayTeam: 'Algeria',      homeFlag: flag('Qatar'),       awayFlag: '🇩🇿',              stage: 'group', group: 'L', kickoffUTC: '2026-06-23T01:00:00Z', stadiumCity: 'Chicago' },
  { id: 'gL5', homeTeam: 'Canada',      awayTeam: 'Algeria',      homeFlag: flag('Canada'),      awayFlag: '🇩🇿',              stage: 'group', group: 'L', kickoffUTC: '2026-06-27T19:00:00Z', stadiumCity: 'Atlanta' },
  { id: 'gL6', homeTeam: 'South Africa',awayTeam: 'Qatar',        homeFlag: flag('South Africa'),awayFlag: flag('Qatar'),       stage: 'group', group: 'L', kickoffUTC: '2026-06-27T19:00:00Z', stadiumCity: 'Philadelphia' },
]

/* ── Knockout placeholders ── */
const KNOCKOUT_FIXTURES: MatchFixture[] = [
  // Round of 32 (16 matches)
  { id: 'r32_1',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-06-29T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_2',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-06-29T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_3',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-06-30T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_4',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-06-30T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_5',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-01T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_6',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-01T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_7',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-02T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_8',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-02T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_9',  homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-03T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_10', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-03T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_11', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-04T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_12', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-04T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_13', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-05T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_14', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-05T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_15', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-06T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r32_16', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r32', round: 'Round of 32', kickoffUTC: '2026-07-06T22:00:00Z', stadiumCity: 'TBD' },

  // Round of 16
  { id: 'r16_1', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-10T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_2', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-10T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_3', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-11T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_4', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-11T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_5', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-12T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_6', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-12T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_7', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-13T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'r16_8', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'r16', round: 'Round of 16', kickoffUTC: '2026-07-13T22:00:00Z', stadiumCity: 'TBD' },

  // Quarter-finals
  { id: 'qf_1', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'qf', round: 'Quarter-Final', kickoffUTC: '2026-07-17T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'qf_2', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'qf', round: 'Quarter-Final', kickoffUTC: '2026-07-17T22:00:00Z', stadiumCity: 'TBD' },
  { id: 'qf_3', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'qf', round: 'Quarter-Final', kickoffUTC: '2026-07-18T19:00:00Z', stadiumCity: 'TBD' },
  { id: 'qf_4', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'qf', round: 'Quarter-Final', kickoffUTC: '2026-07-18T22:00:00Z', stadiumCity: 'TBD' },

  // Semi-finals
  { id: 'sf_1', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'sf', round: 'Semi-Final', kickoffUTC: '2026-07-21T22:00:00Z', stadiumCity: 'Dallas' },
  { id: 'sf_2', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'sf', round: 'Semi-Final', kickoffUTC: '2026-07-22T22:00:00Z', stadiumCity: 'New York' },

  // Third place
  { id: '3rd_1', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: '3rd', round: 'Third Place', kickoffUTC: '2026-07-25T19:00:00Z', stadiumCity: 'Miami' },

  // Final
  { id: 'final', homeTeam: 'TBD', awayTeam: 'TBD', homeFlag: '🏳️', awayFlag: '🏳️', stage: 'final', round: 'World Cup Final', kickoffUTC: '2026-07-26T22:00:00Z', stadiumCity: 'New York (MetLife)' },
]

export const ALL_FIXTURES: MatchFixture[] = [...GROUP_FIXTURES, ...KNOCKOUT_FIXTURES]

/* ── Query helpers ── */

export function getFixtureById(id: string): MatchFixture | undefined {
  return ALL_FIXTURES.find((f) => f.id === id)
}

/**
 * Find a fixture by team pair, order-independent.
 * Used by receipt-engine to attach real results to roast receipts.
 */
export function getFixtureByTeams(homeTeam: string, awayTeam: string): MatchFixture | undefined {
  return ALL_FIXTURES.find(
    (f) =>
      (f.homeTeam === homeTeam && f.awayTeam === awayTeam) ||
      (f.homeTeam === awayTeam && f.awayTeam === homeTeam)
  )
}

export function getGroupFixtures(group: string): MatchFixture[] {
  return GROUP_FIXTURES.filter((f) => f.group === group)
}

export function getUpcomingFixtures(limit = 20): MatchFixture[] {
  const now = Date.now()
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000
  return ALL_FIXTURES
    .filter((f) => new Date(f.kickoffUTC).getTime() > sevenDaysAgo)
    .sort((a, b) => new Date(a.kickoffUTC).getTime() - new Date(b.kickoffUTC).getTime())
    .slice(0, limit)
}

export function getRecentFixtures(limit = 10): MatchFixture[] {
  const now = Date.now()
  return ALL_FIXTURES
    .filter((f) => new Date(f.kickoffUTC).getTime() <= now)
    .slice(-limit)
    .reverse()
}

export function getFixturesForTeam(team: string): MatchFixture[] {
  return ALL_FIXTURES.filter(
    (f) =>
      f.homeTeam.toLowerCase().includes(team.toLowerCase()) ||
      f.awayTeam.toLowerCase().includes(team.toLowerCase())
  )
}

export function formatMatchLabel(fixture: MatchFixture): string {
  const stage = fixture.round ?? (fixture.group ? `Group ${fixture.group}` : fixture.stage)
  return `${fixture.homeTeam} vs ${fixture.awayTeam} · ${stage}`
}

/* ── Spec 7.1 required named aliases ── */

/** Alias of getUpcomingFixtures() */
export function getUpcomingMatches(limit = 20): MatchFixture[] {
  return getUpcomingFixtures(limit)
}

/** New per spec 7.1: fixtures played within the last `days` days */
export function getRecentMatches(days = 7): MatchFixture[] {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  return ALL_FIXTURES
    .filter((f) => {
      const ts = new Date(f.kickoffUTC).getTime()
      return ts >= cutoff && ts <= Date.now()
    })
    .sort((a, b) => new Date(b.kickoffUTC).getTime() - new Date(a.kickoffUTC).getTime())
}

/** Alias of getFixtureById() */
export function getMatchById(id: string): MatchFixture | undefined {
  return getFixtureById(id)
}
