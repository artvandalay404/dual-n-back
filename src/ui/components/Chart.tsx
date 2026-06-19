import type { NPoint, AccuracyPoint } from '../../stats/aggregate'

interface NChartProps {
  data: NPoint[]
  width?: number
  height?: number
}

export function NChart({ data, width = 340, height = 120 }: NChartProps) {
  if (data.length < 2) {
    return (
      <div className="flex items-center justify-center text-muted text-sm font-mono" style={{ width, height }}>
        Play more sessions to see progress
      </div>
    )
  }

  const maxN = Math.max(...data.map((d) => d.n), 3)
  const minN = Math.max(1, Math.min(...data.map((d) => d.n)) - 1)
  const pad = { left: 28, right: 8, top: 10, bottom: 20 }
  const w = width - pad.left - pad.right
  const h = height - pad.top - pad.bottom

  const xScale = (i: number) => pad.left + (i / (data.length - 1)) * w
  const yScale = (n: number) => pad.top + h - ((n - minN) / (maxN - minN)) * h

  const path = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(d.n).toFixed(1)}`)
    .join(' ')

  const areaPath =
    path +
    ` L ${xScale(data.length - 1).toFixed(1)} ${(pad.top + h).toFixed(1)}` +
    ` L ${xScale(0).toFixed(1)} ${(pad.top + h).toFixed(1)} Z`

  // Y-axis labels
  const yTicks: number[] = []
  for (let n = minN; n <= maxN; n++) yTicks.push(n)

  return (
    <svg width={width} height={height} aria-label="N over time chart">
      {/* Area */}
      <path d={areaPath} fill="rgba(99,102,241,0.12)" />
      {/* Line */}
      <path d={path} fill="none" stroke="#6366f1" strokeWidth={2} strokeLinejoin="round" />
      {/* Dots */}
      {data.map((d, i) => (
        <circle
          key={i}
          cx={xScale(i)}
          cy={yScale(d.n)}
          r={3}
          fill="#6366f1"
        />
      ))}
      {/* Y-axis */}
      {yTicks.map((n) => (
        <g key={n}>
          <line
            x1={pad.left}
            x2={pad.left + w}
            y1={yScale(n)}
            y2={yScale(n)}
            stroke="#272727"
            strokeWidth={1}
          />
          <text
            x={pad.left - 4}
            y={yScale(n) + 4}
            textAnchor="end"
            fontSize={9}
            fill="#888"
            fontFamily="monospace"
          >
            {n}
          </text>
        </g>
      ))}
      {/* X-axis date labels: first and last */}
      {data.length >= 2 && (
        <>
          <text x={xScale(0)} y={height - 4} textAnchor="middle" fontSize={9} fill="#888" fontFamily="monospace">
            {data[0].date.slice(5)}
          </text>
          <text x={xScale(data.length - 1)} y={height - 4} textAnchor="middle" fontSize={9} fill="#888" fontFamily="monospace">
            {data[data.length - 1].date.slice(5)}
          </text>
        </>
      )}
    </svg>
  )
}

interface AccChartProps {
  data: AccuracyPoint[]
  width?: number
  height?: number
}

export function AccuracyChart({ data, width = 340, height = 80 }: AccChartProps) {
  if (data.length < 2) return null
  const pad = { left: 28, right: 8, top: 8, bottom: 16 }
  const w = width - pad.left - pad.right
  const h = height - pad.top - pad.bottom

  const xScale = (i: number) => pad.left + (i / (data.length - 1)) * w
  const yScale = (v: number) => pad.top + h - v * h

  const mkPath = (key: 'posAcc' | 'audAcc') =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(d[key]).toFixed(1)}`)
      .join(' ')

  return (
    <svg width={width} height={height} aria-label="Accuracy trend">
      <path d={mkPath('posAcc')} fill="none" stroke="#6366f1" strokeWidth={1.5} />
      <path d={mkPath('audAcc')} fill="none" stroke="#22c55e" strokeWidth={1.5} strokeDasharray="4 2" />
      {/* Legend */}
      <rect x={pad.left} y={pad.top} width={8} height={2} fill="#6366f1" />
      <text x={pad.left + 10} y={pad.top + 4} fontSize={8} fill="#888" fontFamily="monospace">pos</text>
      <rect x={pad.left + 28} y={pad.top} width={8} height={2} fill="#22c55e" />
      <text x={pad.left + 38} y={pad.top + 4} fontSize={8} fill="#888" fontFamily="monospace">aud</text>
    </svg>
  )
}
