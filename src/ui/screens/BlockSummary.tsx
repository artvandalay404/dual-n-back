import type { BlockResult } from '../../engine/types'
import { nChangeLabel } from '../../engine/adaptive'

interface BlockSummaryProps {
  result: BlockResult
  nextN: number
  blockIndex: number
  totalBlocks: number
  onContinue: () => void
  onQuit: () => void
}

function pct(hits: number, targets: number): string {
  if (targets === 0) return '—'
  return `${Math.round((hits / targets) * 100)}%`
}

export function BlockSummary({ result, nextN, blockIndex, totalBlocks, onContinue, onQuit }: BlockSummaryProps) {
  const isLastBlock = blockIndex + 1 >= totalBlocks
  const changeLabel = nChangeLabel(result.n, nextN)
  const improved = nextN > result.n
  const regressed = nextN < result.n

  return (
    <div className="flex flex-col items-center gap-6 max-w-sm mx-auto px-4 py-8">
      <div className="text-center">
        <p className="text-muted font-mono text-xs uppercase tracking-widest mb-1">
          Block {blockIndex + 1} / {totalBlocks}
        </p>
        <h2 className="text-white font-mono font-bold text-xl">Block complete</h2>
      </div>

      {/* Results table */}
      <div className="w-full rounded-xl border border-border bg-panel p-4 font-mono text-sm">
        <div className="grid grid-cols-3 gap-2 text-center mb-3">
          <div className="text-muted text-xs uppercase tracking-wider"></div>
          <div className="text-muted text-xs uppercase tracking-wider">POS</div>
          <div className="text-muted text-xs uppercase tracking-wider">SOUND</div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="text-muted text-xs self-center">Accuracy</div>
          <div className="text-white font-bold">{pct(result.posHits, result.posTargets)}</div>
          <div className="text-white font-bold">{pct(result.audHits, result.audTargets)}</div>

          <div className="text-muted text-xs self-center">False alarms</div>
          <div className={result.posFalseAlarms > 0 ? 'text-error' : 'text-muted'}>{result.posFalseAlarms}</div>
          <div className={result.audFalseAlarms > 0 ? 'text-error' : 'text-muted'}>{result.audFalseAlarms}</div>

          <div className="text-muted text-xs self-center">Errors total</div>
          <div className="col-span-2 text-center font-bold"
            style={{ color: result.errors < 3 ? '#22c55e' : result.errors > 5 ? '#ef4444' : '#f59e0b' }}>
            {result.errors}
          </div>
        </div>
      </div>

      {/* N change */}
      <div className={`w-full rounded-xl border p-4 text-center font-mono font-bold text-lg
        ${improved ? 'border-hit bg-hit/10 text-hit'
          : regressed ? 'border-error bg-error/10 text-error'
          : 'border-border bg-panel text-muted'}`}>
        {changeLabel}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3 w-full">
        {!isLastBlock && (
          <button
            onClick={onContinue}
            className="w-full py-4 rounded-xl bg-accent hover:bg-accent-dim font-mono font-bold text-white transition-colors active:scale-95"
          >
            Continue
          </button>
        )}
        {isLastBlock && (
          <button
            onClick={onContinue}
            className="w-full py-4 rounded-xl bg-accent hover:bg-accent-dim font-mono font-bold text-white transition-colors active:scale-95"
          >
            Finish Session
          </button>
        )}
        {!isLastBlock && (
          <button
            onClick={onQuit}
            className="w-full py-3 rounded-xl border border-border text-muted hover:text-white hover:border-white/30 font-mono text-sm transition-colors"
          >
            Quit &amp; save
          </button>
        )}
      </div>
    </div>
  )
}
