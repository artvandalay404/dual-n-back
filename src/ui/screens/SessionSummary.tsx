import type { BlockResult } from '../../engine/types'

interface SessionSummaryProps {
  blockResults: BlockResult[]
  startN: number     // N at session start (sessionStartN)
  nextN: number      // adapted N for next session (nextBlockN)
  onDone: () => void
}

function pct(hits: number, targets: number): string {
  if (targets === 0) return '—'
  return `${Math.round((hits / targets) * 100)}%`
}

export function SessionSummary({ blockResults, startN, nextN, onDone }: SessionSummaryProps) {
  if (blockResults.length === 0) {
    return (
      <div className="flex flex-col items-center gap-6 max-w-sm mx-auto px-4 py-16 text-center">
        <p className="text-muted font-mono">No blocks completed.</p>
        <button onClick={onDone} className="px-6 py-3 rounded-xl bg-accent font-mono text-white">
          Back
        </button>
      </div>
    )
  }

  const avgN = blockResults.reduce((s, b) => s + b.n, 0) / blockResults.length
  const maxN = Math.max(...blockResults.map((b) => b.n))
  const totalPos = blockResults.reduce((s, b) => s + b.posHits, 0)
  const totalPosT = blockResults.reduce((s, b) => s + b.posTargets, 0)
  const totalAud = blockResults.reduce((s, b) => s + b.audHits, 0)
  const totalAudT = blockResults.reduce((s, b) => s + b.audTargets, 0)

  return (
    <div className="flex flex-col items-center gap-6 max-w-sm mx-auto px-4 py-8">
      <div className="text-center">
        <p className="text-muted font-mono text-xs uppercase tracking-widest mb-1">Session complete</p>
        <h2 className="text-white font-mono font-bold text-2xl">
          N {startN} → {nextN}
        </h2>
        <p className="text-muted font-mono text-sm mt-1">avg {avgN.toFixed(1)} · max {maxN}</p>
      </div>

      {/* Overall accuracy */}
      <div className="w-full rounded-xl border border-border bg-panel p-4 font-mono text-sm">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-muted text-xs uppercase tracking-wider mb-1">Position</div>
            <div className="text-white font-bold text-2xl">{pct(totalPos, totalPosT)}</div>
          </div>
          <div>
            <div className="text-muted text-xs uppercase tracking-wider mb-1">Sound</div>
            <div className="text-white font-bold text-2xl">{pct(totalAud, totalAudT)}</div>
          </div>
        </div>
      </div>

      {/* Block breakdown */}
      <div className="w-full rounded-xl border border-border bg-panel p-4">
        <p className="text-muted text-xs font-mono uppercase tracking-wider mb-3">Blocks</p>
        <div className="flex flex-col gap-2">
          {blockResults.map((b, i) => (
            <div key={i} className="grid grid-cols-4 text-xs font-mono gap-2 items-center">
              <span className="text-muted">#{i + 1} N{b.n}</span>
              <span className="text-white">{pct(b.posHits, b.posTargets)}</span>
              <span className="text-white">{pct(b.audHits, b.audTargets)}</span>
              <span className={b.errors < 3 ? 'text-hit' : b.errors > 5 ? 'text-error' : 'text-yellow-500'}>
                {b.errors} err
              </span>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onDone}
        className="w-full py-4 rounded-xl bg-accent hover:bg-accent-dim font-mono font-bold text-white transition-colors active:scale-95"
      >
        Done
      </button>
    </div>
  )
}
