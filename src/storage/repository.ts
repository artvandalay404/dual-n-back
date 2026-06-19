import type { Settings, Progress, SessionRecord } from '../engine/types'

const KEYS = {
  settings: 'dnb.v1.settings',
  progress: 'dnb.v1.progress',
  sessions: 'dnb.v1.sessions',
} as const

export const DEFAULT_SETTINGS: Settings = {
  sessionBlocks: 5,
  baseTrials: 20,
  stimulusOnMs: 500,
  interTrialMs: 2500,
  positionTargets: 4,
  audioTargets: 4,
  dualTargets: 2,
  perTrialFeedback: true,
  nLock: { enabled: false, value: 2 },
  volume: 0.8,
  reducedMotion: false,
}

export const DEFAULT_PROGRESS: Progress = {
  currentN: 2,
  bestN: 2,
  streak: 0,
  lastSessionDate: null,
  totalSessions: 0,
  totalTrials: 0,
  totalTimeMs: 0,
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) } as T
  } catch {
    return fallback
  }
}

function save<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export const repo = {
  getSettings: (): Settings => load(KEYS.settings, DEFAULT_SETTINGS),
  saveSettings: (s: Settings): void => save(KEYS.settings, s),

  getProgress: (): Progress => load(KEYS.progress, DEFAULT_PROGRESS),
  saveProgress: (p: Progress): void => save(KEYS.progress, p),

  getSessions: (): SessionRecord[] => {
    try {
      const raw = localStorage.getItem(KEYS.sessions)
      return raw ? (JSON.parse(raw) as SessionRecord[]) : []
    } catch {
      return []
    }
  },

  appendSession: (session: SessionRecord): void => {
    const sessions = repo.getSessions()
    sessions.push(session)
    save(KEYS.sessions, sessions)
  },

  exportAll: (): string => {
    const data: Record<string, unknown> = {}
    for (const key of Object.values(KEYS)) {
      const raw = localStorage.getItem(key)
      if (raw) data[key] = JSON.parse(raw)
    }
    return JSON.stringify(data, null, 2)
  },

  importAll: (json: string): void => {
    const data = JSON.parse(json) as Record<string, unknown>
    for (const [key, value] of Object.entries(data)) {
      if (Object.values(KEYS).includes(key as (typeof KEYS)[keyof typeof KEYS])) {
        localStorage.setItem(key, JSON.stringify(value))
      }
    }
  },

  resetProgress: (): void => {
    localStorage.removeItem(KEYS.progress)
    localStorage.removeItem(KEYS.sessions)
  },
}
