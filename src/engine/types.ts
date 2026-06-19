export type Letter = 'C' | 'H' | 'K' | 'L' | 'Q' | 'R' | 'S' | 'T'

/** 0-7, mapping to grid positions excluding center (index 4) */
export type Position = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface Trial {
  position: Position
  letter: Letter
  positionIsTarget: boolean
  audioIsTarget: boolean
}

export interface BlockConfig {
  n: number
  baseTrials: number
  positionTargets: number
  audioTargets: number
  dualTargets: number
  seed: number
}

export interface Response {
  positionPressed: boolean
  audioPressed: boolean
}

export interface TrialResult {
  posHit: boolean
  posMiss: boolean
  posFalseAlarm: boolean
  posCorrectReject: boolean
  audHit: boolean
  audMiss: boolean
  audFalseAlarm: boolean
  audCorrectReject: boolean
}

export interface BlockResult {
  n: number
  posHits: number
  posTargets: number
  posFalseAlarms: number
  audHits: number
  audTargets: number
  audFalseAlarms: number
  errors: number
}

export interface SessionRecord {
  id: string
  date: string
  startN: number
  endN: number
  avgN: number
  partial: boolean
  blocks: BlockResult[]
}

export interface Settings {
  sessionBlocks: number
  baseTrials: number
  stimulusOnMs: number
  interTrialMs: number
  positionTargets: number
  audioTargets: number
  dualTargets: number
  perTrialFeedback: boolean
  nLock: { enabled: boolean; value: number }
  volume: number
  reducedMotion: boolean
}

export interface Progress {
  currentN: number
  bestN: number
  streak: number
  lastSessionDate: string | null
  totalSessions: number
  totalTrials: number
  totalTimeMs: number
}
