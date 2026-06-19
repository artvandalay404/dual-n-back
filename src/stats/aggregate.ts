import type { SessionRecord, Progress } from '../engine/types'

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
}

export function computeStreak(lastDate: string | null, streak: number): number {
  const today = todayStr()
  if (!lastDate) return 0
  const diff = daysBetween(lastDate, today)
  if (diff === 0) return streak          // same day, no change
  if (diff === 1) return streak          // yesterday → still valid (will be incremented on session save)
  return 0                               // gap → reset
}

export function updateProgress(prev: Progress, session: SessionRecord): Progress {
  const today = todayStr()
  const last = prev.lastSessionDate
  let streak = prev.streak

  if (last === null) {
    streak = 1
  } else {
    const diff = daysBetween(last, today)
    if (diff === 0) {
      // already played today, streak unchanged
    } else if (diff === 1) {
      streak += 1
    } else {
      streak = 1
    }
  }

  const avgN = session.avgN
  const endN = session.endN
  const totalTrials = session.blocks.reduce((s, b) => s + b.posTargets + b.audTargets, 0)

  return {
    currentN: endN,
    bestN: Math.max(prev.bestN, endN, avgN),
    streak,
    lastSessionDate: today,
    totalSessions: prev.totalSessions + 1,
    totalTrials: prev.totalTrials + totalTrials,
    totalTimeMs: prev.totalTimeMs,
  }
}

export interface NPoint {
  date: string
  n: number
}

export function nOverTime(sessions: SessionRecord[]): NPoint[] {
  return sessions.map((s) => ({ date: s.date.slice(0, 10), n: s.endN }))
}

export interface AccuracyPoint {
  date: string
  posAcc: number
  audAcc: number
}

export function accuracyOverTime(sessions: SessionRecord[]): AccuracyPoint[] {
  return sessions.map((s) => {
    const posHits = s.blocks.reduce((a, b) => a + b.posHits, 0)
    const posTargets = s.blocks.reduce((a, b) => a + b.posTargets, 0)
    const audHits = s.blocks.reduce((a, b) => a + b.audHits, 0)
    const audTargets = s.blocks.reduce((a, b) => a + b.audTargets, 0)
    return {
      date: s.date.slice(0, 10),
      posAcc: posTargets > 0 ? posHits / posTargets : 0,
      audAcc: audTargets > 0 ? audHits / audTargets : 0,
    }
  })
}
