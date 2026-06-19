import { GRID_POSITIONS } from '../../engine/sequence'

interface GridProps {
  activePosition: number | null  // 0-7 index into GRID_POSITIONS
  reducedMotion?: boolean
}

export function Grid({ activePosition, reducedMotion }: GridProps) {
  return (
    <div className="grid grid-cols-3 gap-2 w-64 h-64 md:w-72 md:h-72">
      {Array.from({ length: 9 }, (_, gridIdx) => {
        const isCenter = gridIdx === 4
        if (isCenter) {
          return (
            <div key={gridIdx} className="flex items-center justify-center">
              <span className="text-muted text-2xl select-none">+</span>
            </div>
          )
        }
        const posIdx = GRID_POSITIONS.indexOf(gridIdx)
        const isActive = activePosition === posIdx
        return (
          <Cell key={gridIdx} active={isActive} reducedMotion={reducedMotion} />
        )
      })}
    </div>
  )
}

interface CellProps {
  active: boolean
  reducedMotion?: boolean
}

function Cell({ active, reducedMotion }: CellProps) {
  return (
    <div
      className={[
        'rounded-lg border',
        active
          ? 'bg-accent border-accent shadow-lg shadow-accent/40'
          : 'bg-panel border-border',
        !reducedMotion && active ? 'transition-colors duration-75' : '',
      ].join(' ')}
    />
  )
}
