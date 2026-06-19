import { useCallback, useEffect, useReducer, useRef } from 'react'
import { Dashboard } from './ui/screens/Dashboard'
import { SessionScreen } from './ui/screens/Session'
import { BlockSummary } from './ui/screens/BlockSummary'
import { SessionSummary } from './ui/screens/SessionSummary'
import { SettingsScreen } from './ui/screens/Settings'
import { useSession } from './game/useSession'
import { repo } from './storage/repository'
import { updateProgress } from './stats/aggregate'
import { audioEngine } from './audio/AudioEngine'
import type { BlockResult, Settings, Progress, SessionRecord } from './engine/types'

type AppView = 'dashboard' | 'session' | 'settings'

interface AppState {
  view: AppView
  settings: Settings
  progress: Progress
  sessions: SessionRecord[]
}

function loadState(): AppState {
  return {
    view: 'dashboard',
    settings: repo.getSettings(),
    progress: repo.getProgress(),
    sessions: repo.getSessions(),
  }
}

type AppAction =
  | { type: 'GOTO'; view: AppView }
  | { type: 'UPDATE_SETTINGS'; settings: Settings }
  // Save session data without navigating away — SessionSummary will call GOTO on Done
  | { type: 'SAVE_SESSION'; record: SessionRecord; progress: Progress }

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'GOTO':
      return { ...state, view: action.view }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: action.settings }
    case 'SAVE_SESSION':
      return {
        ...state,
        sessions: [...state.sessions, action.record],
        progress: action.progress,
      }
    default:
      return state
  }
}

export default function App() {
  const [appState, appDispatch] = useReducer(appReducer, undefined, loadState)
  const sessionStartRef = useRef<number>(0)

  const handleSettingsChange = useCallback((s: Settings) => {
    repo.saveSettings(s)
    appDispatch({ type: 'UPDATE_SETTINGS', settings: s })
    audioEngine.setVolume(s.volume)
  }, [])

  // Called when a session ends (last block done or user quits with ≥1 block completed).
  // Saves the data and updates in-memory state, but does NOT navigate — SessionSummary
  // is still displayed and the user taps "Done" to go back to the dashboard.
  const handleSessionComplete = useCallback(
    (results: BlockResult[], startN: number, endN: number) => {
      if (results.length === 0) return

      const durationMs = performance.now() - sessionStartRef.current
      const avgN = results.reduce((s, b) => s + b.n, 0) / results.length

      const record: SessionRecord = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        startN,
        endN,
        avgN,
        partial: results.length < appState.settings.sessionBlocks,
        blocks: results,
      }

      const prevProgress = repo.getProgress()
      const newProgress = updateProgress(
        { ...prevProgress, totalTimeMs: prevProgress.totalTimeMs + durationMs },
        record,
      )

      repo.appendSession(record)
      repo.saveProgress({ ...newProgress, totalTimeMs: prevProgress.totalTimeMs + durationMs })
      appDispatch({ type: 'SAVE_SESSION', record, progress: newProgress })
    },
    [appState.settings.sessionBlocks],
  )

  const { state: sessionState, startSession, continueToNextBlock, quit, pressPosition, pressAudio } =
    useSession({
      settings: appState.settings,
      initialN: appState.settings.nLock.enabled
        ? appState.settings.nLock.value
        : appState.progress.currentN,
      onSessionComplete: handleSessionComplete,
    })

  const handleStart = useCallback(async () => {
    await audioEngine.init(appState.settings.volume)
    sessionStartRef.current = performance.now()
    startSession()
    appDispatch({ type: 'GOTO', view: 'session' })
  }, [appState.settings.volume, startSession])

  // Detect reduced motion preference on mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches && !appState.settings.reducedMotion) {
      handleSettingsChange({ ...appState.settings, reducedMotion: true })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const phase = sessionState.phase

  return (
    <div className="min-h-screen bg-surface text-white font-mono">
      <div className="max-w-md mx-auto min-h-screen flex flex-col">
        {appState.view === 'dashboard' && (
          <Dashboard
            progress={appState.progress}
            sessions={appState.sessions}
            onStart={handleStart}
            onSettings={() => appDispatch({ type: 'GOTO', view: 'settings' })}
          />
        )}

        {appState.view === 'settings' && (
          <SettingsScreen
            settings={appState.settings}
            onChange={handleSettingsChange}
            onBack={() => appDispatch({ type: 'GOTO', view: 'dashboard' })}
          />
        )}

        {appState.view === 'session' && (phase === 'leadIn' || phase === 'running') && (
          <SessionScreen
            state={sessionState}
            onPressPosition={pressPosition}
            onPressAudio={pressAudio}
            onQuit={quit}
            reducedMotion={appState.settings.reducedMotion}
          />
        )}

        {appState.view === 'session' && phase === 'blockSummary' && sessionState.lastBlockResult && (
          <BlockSummary
            result={sessionState.lastBlockResult}
            nextN={sessionState.nextBlockN}
            blockIndex={sessionState.blockIndex}
            totalBlocks={sessionState.totalBlocks}
            onContinue={continueToNextBlock}
            onQuit={quit}
          />
        )}

        {appState.view === 'session' && phase === 'sessionSummary' && (
          <SessionSummary
            blockResults={sessionState.blockResults}
            startN={sessionState.sessionStartN}
            nextN={sessionState.nextBlockN}
            onDone={() => appDispatch({ type: 'GOTO', view: 'dashboard' })}
          />
        )}
      </div>
    </div>
  )
}
