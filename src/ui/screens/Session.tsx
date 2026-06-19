import { useEffect } from 'react'
import { Grid } from '../components/Grid'
import { MatchButtons } from '../components/MatchButtons'
import { LeadIn } from './LeadIn'
import type { SessionState } from '../../game/useSession'

interface SessionScreenProps {
  state: SessionState
  onPressPosition: () => void
  onPressAudio: () => void
  onQuit: () => void
  reducedMotion: boolean
}

export function SessionScreen({
  state,
  onPressPosition,
  onPressAudio,
  onQuit,
  reducedMotion,
}: SessionScreenProps) {
  // Keyboard handler
  useEffect(() => {
    if (state.phase !== 'running') return
    const handler = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'a' || e.key === 'A') onPressPosition()
      if (e.key === 'l' || e.key === 'L') onPressAudio()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [state.phase, onPressPosition, onPressAudio])

  if (state.phase === 'leadIn') {
    return <LeadIn count={state.leadInCount} n={state.currentN} />
  }

  const blockDisplay = `${state.blockIndex + 1} / ${state.totalBlocks}`
  const trialDisplay = state.trials.length > 0
    ? `${Math.min(state.trialIndex + 1, state.trials.length)} / ${state.trials.length}`
    : ''

  return (
    <div className="flex flex-col items-center h-full px-4">
      {/* Header */}
      <div className="w-full max-w-md flex items-center justify-between py-4 font-mono text-sm text-muted">
        <span>N = <span className="text-white font-bold">{state.currentN}</span></span>
        <span>Block {blockDisplay}</span>
        <button
          onClick={onQuit}
          className="text-xs hover:text-white transition-colors"
          aria-label="Quit session"
        >
          Quit
        </button>
      </div>

      {/* Trial counter */}
      <div className="text-xs text-muted font-mono mb-4">{trialDisplay}</div>

      {/* Grid */}
      <Grid activePosition={state.activePosition} reducedMotion={reducedMotion} />

      {/* Match buttons */}
      <MatchButtons
        onPosition={onPressPosition}
        onAudio={onPressAudio}
        posPressed={state.currentResponse.positionPressed}
        audPressed={state.currentResponse.audioPressed}
        feedback={state.feedback}
        disabled={state.activePosition === null}
      />
    </div>
  )
}
