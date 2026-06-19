import { useCallback, useEffect, useReducer, useRef } from 'react'
import { generateBlock } from '../engine/sequence'
import { scoreTrials } from '../engine/scoring'
import { nextN } from '../engine/adaptive'
import type { Trial, Response, BlockResult, Settings } from '../engine/types'
import { audioEngine } from '../audio/AudioEngine'

export type Phase =
  | 'idle'
  | 'leadIn'
  | 'running'
  | 'blockSummary'
  | 'sessionSummary'

export interface FeedbackState {
  posFlash: 'hit' | 'miss' | 'fa' | null
  audFlash: 'hit' | 'miss' | 'fa' | null
}

export interface SessionState {
  phase: Phase
  currentN: number
  sessionStartN: number      // N at start of session (for record)
  blockIndex: number         // 0-based within session
  totalBlocks: number
  trialIndex: number         // within current block
  trials: Trial[]
  responses: Response[]
  currentResponse: Response
  activePosition: number | null
  activeLetter: string | null
  blockResults: BlockResult[]
  lastBlockResult: BlockResult | null
  nextBlockN: number
  feedback: FeedbackState
  leadInCount: number
}

type Action =
  | { type: 'START_SESSION'; initialN: number; totalBlocks: number; trials: Trial[] }
  | { type: 'LEAD_IN_TICK'; count: number }
  | { type: 'TRIAL_ONSET'; position: number; letter: string }
  | { type: 'TRIAL_OFFSET' }
  | { type: 'PRESS_POSITION' }
  | { type: 'PRESS_AUDIO' }
  | { type: 'SHOW_FEEDBACK'; pos: FeedbackState['posFlash']; aud: FeedbackState['audFlash'] }
  | { type: 'CLEAR_FEEDBACK' }
  | { type: 'BLOCK_DONE'; result: BlockResult; nextN: number }
  | { type: 'CONTINUE_BLOCK'; trials: Trial[]; n: number }
  | { type: 'SESSION_DONE' }
  | { type: 'QUIT_SESSION' }
  | { type: 'RESET' }

function initialState(): SessionState {
  return {
    phase: 'idle',
    currentN: 2,
    sessionStartN: 2,
    blockIndex: 0,
    totalBlocks: 5,
    trialIndex: 0,
    trials: [],
    responses: [],
    currentResponse: { positionPressed: false, audioPressed: false },
    activePosition: null,
    activeLetter: null,
    blockResults: [],
    lastBlockResult: null,
    nextBlockN: 2,
    feedback: { posFlash: null, audFlash: null },
    leadInCount: 3,
  }
}

function reducer(state: SessionState, action: Action): SessionState {
  switch (action.type) {
    case 'START_SESSION':
      return {
        ...initialState(),
        phase: 'leadIn',
        currentN: action.initialN,
        sessionStartN: action.initialN,
        totalBlocks: action.totalBlocks,
        nextBlockN: action.initialN,
        trials: action.trials,
        leadInCount: 3,
      }

    case 'LEAD_IN_TICK':
      if (action.count <= 0) return { ...state, phase: 'running', leadInCount: 0 }
      return { ...state, leadInCount: action.count }

    case 'TRIAL_ONSET':
      return {
        ...state,
        activePosition: action.position,
        activeLetter: action.letter,
        currentResponse: { positionPressed: false, audioPressed: false },
      }

    case 'TRIAL_OFFSET':
      return {
        ...state,
        activePosition: null,
        activeLetter: null,
        responses: [...state.responses, state.currentResponse],
        trialIndex: state.trialIndex + 1,
      }

    case 'PRESS_POSITION':
      if (state.currentResponse.positionPressed || state.activePosition === null) return state
      return { ...state, currentResponse: { ...state.currentResponse, positionPressed: true } }

    case 'PRESS_AUDIO':
      if (state.currentResponse.audioPressed || state.activePosition === null) return state
      return { ...state, currentResponse: { ...state.currentResponse, audioPressed: true } }

    case 'SHOW_FEEDBACK':
      return { ...state, feedback: { posFlash: action.pos, audFlash: action.aud } }

    case 'CLEAR_FEEDBACK':
      return { ...state, feedback: { posFlash: null, audFlash: null } }

    case 'BLOCK_DONE':
      return {
        ...state,
        phase: 'blockSummary',
        lastBlockResult: action.result,
        blockResults: [...state.blockResults, action.result],
        nextBlockN: action.nextN,
        activePosition: null,
        activeLetter: null,
      }

    case 'CONTINUE_BLOCK':
      return {
        ...state,
        phase: 'running',
        currentN: action.n,
        blockIndex: state.blockIndex + 1,
        trialIndex: 0,
        trials: action.trials,
        responses: [],
        currentResponse: { positionPressed: false, audioPressed: false },
        activePosition: null,
        activeLetter: null,
        feedback: { posFlash: null, audFlash: null },
      }

    case 'SESSION_DONE':
      return { ...state, phase: 'sessionSummary' }

    case 'QUIT_SESSION':
      return { ...state, phase: 'sessionSummary' }

    case 'RESET':
      return initialState()

    default:
      return state
  }
}

interface UseSessionOptions {
  settings: Settings
  initialN: number
  onSessionComplete: (results: BlockResult[], startN: number, endN: number) => void
}

export function useSession({ settings, initialN, onSessionComplete }: UseSessionOptions) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const schedulerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const t0Ref = useRef<number>(0)
  const settingsRef = useRef(settings)
  // Always reflects the latest committed state for use inside callbacks/timeouts
  const stateRef = useRef(state)
  settingsRef.current = settings
  stateRef.current = state

  const clearScheduler = () => {
    if (schedulerRef.current !== null) {
      clearTimeout(schedulerRef.current)
      schedulerRef.current = null
    }
  }

  const makeTrials = useCallback((n: number) => {
    const s = settingsRef.current
    return generateBlock({
      n,
      baseTrials: s.baseTrials,
      positionTargets: s.positionTargets,
      audioTargets: s.audioTargets,
      dualTargets: s.dualTargets,
      seed: Math.floor(Math.random() * 0xffffffff),
    })
  }, [])

  const startSession = useCallback(() => {
    const trials = makeTrials(initialN)
    dispatch({ type: 'START_SESSION', initialN, totalBlocks: settings.sessionBlocks, trials })
  }, [initialN, settings.sessionBlocks, makeTrials])

  // Lead-in countdown — runs once when phase enters 'leadIn'
  useEffect(() => {
    if (state.phase !== 'leadIn') return
    clearScheduler()
    let count = 3
    const tick = () => {
      count--
      dispatch({ type: 'LEAD_IN_TICK', count })
      if (count > 0) {
        schedulerRef.current = setTimeout(tick, 1000)
      }
    }
    schedulerRef.current = setTimeout(tick, 1000)
    return clearScheduler
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase])

  // Drift-free block scheduler — runs when phase enters 'running' or blockIndex changes
  useEffect(() => {
    if (state.phase !== 'running') return
    if (state.trials.length === 0) return

    clearScheduler()
    const s = settingsRef.current
    const trialMs = s.stimulusOnMs + s.interTrialMs
    t0Ref.current = performance.now()

    // Capture these from state at effect-run time (they won't change mid-block)
    const trials = state.trials
    const n = state.currentN

    let i = 0
    const total = trials.length

    const scheduleOnset = () => {
      const target = t0Ref.current + i * trialMs
      const delay = Math.max(0, target - performance.now())
      schedulerRef.current = setTimeout(() => {
        const trial = trials[i]
        dispatch({ type: 'TRIAL_ONSET', position: trial.position, letter: trial.letter })
        audioEngine.play(trial.letter)

        schedulerRef.current = setTimeout(() => {
          dispatch({ type: 'TRIAL_OFFSET' })
          i++
          if (i < total) {
            scheduleOnset()
          } else {
            // Score using stateRef (reflects current responses accumulated during block)
            const st = stateRef.current
            // st.responses has n-1 entries; currentResponse has the last trial's response
            const allResponses = [...st.responses, st.currentResponse]
            const result = scoreTrials(trials, allResponses, n)
            const nLock = settingsRef.current.nLock
            const nNext = nextN(n, result.errors, nLock.enabled)
            dispatch({ type: 'BLOCK_DONE', result, nextN: nNext })
          }
        }, s.stimulusOnMs)
      }, delay)
    }

    scheduleOnset()
    return clearScheduler
  // Depend on blockIndex so each new block restarts the scheduler
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.blockIndex])

  // Per-trial feedback after each trial
  useEffect(() => {
    if (!settings.perTrialFeedback) return
    if (state.phase !== 'running') return
    const idx = state.trialIndex - 1
    if (idx < 0) return
    const trial = state.trials[idx]
    const resp = state.responses[idx]
    if (!trial || !resp) return

    const eligible = idx >= state.currentN
    if (!eligible) return

    const posFlash: FeedbackState['posFlash'] =
      trial.positionIsTarget && resp.positionPressed ? 'hit'
      : trial.positionIsTarget && !resp.positionPressed ? 'miss'
      : !trial.positionIsTarget && resp.positionPressed ? 'fa'
      : null
    const audFlash: FeedbackState['audFlash'] =
      trial.audioIsTarget && resp.audioPressed ? 'hit'
      : trial.audioIsTarget && !resp.audioPressed ? 'miss'
      : !trial.audioIsTarget && resp.audioPressed ? 'fa'
      : null

    if (posFlash || audFlash) {
      dispatch({ type: 'SHOW_FEEDBACK', pos: posFlash, aud: audFlash })
      const t = setTimeout(() => dispatch({ type: 'CLEAR_FEEDBACK' }), 400)
      return () => clearTimeout(t)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.trialIndex])

  const continueToNextBlock = useCallback(() => {
    const st = stateRef.current
    const isLastBlock = st.blockIndex + 1 >= st.totalBlocks
    if (isLastBlock) {
      dispatch({ type: 'SESSION_DONE' })
      onSessionComplete(st.blockResults, st.sessionStartN, st.nextBlockN)
    } else {
      const newN = st.nextBlockN
      const trials = makeTrials(newN)
      dispatch({ type: 'CONTINUE_BLOCK', trials, n: newN })
    }
  }, [makeTrials, onSessionComplete])

  const quit = useCallback(() => {
    clearScheduler()
    const st = stateRef.current
    dispatch({ type: 'QUIT_SESSION' })
    if (st.blockResults.length > 0) {
      onSessionComplete(st.blockResults, st.sessionStartN, st.nextBlockN)
    } else {
      // no completed blocks → just go back without saving
    }
  }, [onSessionComplete])

  const reset = useCallback(() => {
    clearScheduler()
    dispatch({ type: 'RESET' })
  }, [])

  const pressPosition = useCallback(() => dispatch({ type: 'PRESS_POSITION' }), [])
  const pressAudio = useCallback(() => dispatch({ type: 'PRESS_AUDIO' }), [])

  return { state, startSession, continueToNextBlock, quit, reset, pressPosition, pressAudio }
}
