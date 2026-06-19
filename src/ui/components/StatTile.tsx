interface StatTileProps {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
}

export function StatTile({ label, value, sub, accent }: StatTileProps) {
  return (
    <div className={`rounded-xl border p-4 flex flex-col gap-1 ${accent ? 'border-accent bg-accent/10' : 'border-border bg-panel'}`}>
      <span className="text-xs text-muted uppercase tracking-widest font-mono">{label}</span>
      <span className={`text-3xl font-mono font-bold ${accent ? 'text-accent' : 'text-white'}`}>{value}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  )
}
