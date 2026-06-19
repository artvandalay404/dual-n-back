interface LeadInProps {
  count: number
  n: number
}

export function LeadIn({ count, n }: LeadInProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6">
      <p className="text-muted font-mono text-sm uppercase tracking-widest">N = {n}</p>
      <div className="text-8xl font-mono font-bold text-white tabular-nums w-24 text-center">
        {count > 0 ? count : '▶'}
      </div>
      <p className="text-muted text-sm font-mono">Get ready…</p>
    </div>
  )
}
