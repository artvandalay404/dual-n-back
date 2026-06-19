import { StatTile } from '../components/StatTile'
import { NChart, AccuracyChart } from '../components/Chart'
import type { Progress, SessionRecord } from '../../engine/types'
import { nOverTime, accuracyOverTime } from '../../stats/aggregate'

interface DashboardProps {
  progress: Progress
  sessions: SessionRecord[]
  onStart: () => void
  onSettings: () => void
}

function fmtTime(ms: number): string {
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function Dashboard({ progress, sessions, onStart, onSettings }: DashboardProps) {
  const nPoints = nOverTime(sessions)
  const accPoints = accuracyOverTime(sessions)
  const recentSessions = sessions.slice(-5).reverse()

  return (
    <div className="flex flex-col gap-6 max-w-md mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white font-mono font-bold text-2xl tracking-tight">Dual N-Back</h1>
          <p className="text-muted text-xs mt-0.5 font-mono">working memory trainer</p>
        </div>
        <button
          onClick={onSettings}
          className="text-muted hover:text-white transition-colors p-2 rounded-lg hover:bg-panel border border-transparent hover:border-border"
          aria-label="Settings"
        >
          ⚙
        </button>
      </div>

      {/* Start button */}
      <button
        onClick={onStart}
        className="w-full py-5 rounded-2xl bg-accent hover:bg-accent-dim transition-colors font-mono font-bold text-white text-xl tracking-wide shadow-lg shadow-accent/30 active:scale-95"
      >
        Start Session
      </button>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Current N" value={progress.currentN} accent />
        <StatTile label="Best N" value={progress.bestN} />
        <StatTile label="Streak" value={progress.streak} sub="days" />
        <StatTile label="Sessions" value={progress.totalSessions} />
      </div>

      {/* N-over-time chart */}
      {nPoints.length >= 2 && (
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="text-xs text-muted font-mono uppercase tracking-wider mb-3">N over time</p>
          <NChart data={nPoints} width={300} height={110} />
          {accPoints.length >= 2 && (
            <>
              <p className="text-xs text-muted font-mono uppercase tracking-wider mt-4 mb-2">Accuracy</p>
              <AccuracyChart data={accPoints} width={300} height={70} />
            </>
          )}
        </div>
      )}

      {/* Recent sessions */}
      {recentSessions.length > 0 && (
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="text-xs text-muted font-mono uppercase tracking-wider mb-3">Recent sessions</p>
          <div className="flex flex-col gap-2">
            {recentSessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm font-mono">
                <span className="text-muted text-xs">{s.date.slice(5, 10)}</span>
                <span className="text-white">N {s.startN}→{s.endN}</span>
                <span className="text-muted text-xs">{s.blocks.length} blocks</span>
                {s.partial && <span className="text-xs text-muted">partial</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Totals */}
      {progress.totalTimeMs > 0 && (
        <div className="text-center text-xs text-muted font-mono">
          {fmtTime(progress.totalTimeMs)} total · {progress.totalTrials} trials
        </div>
      )}
    </div>
  )
}
