import { useState } from 'react'
import type { Settings } from '../../engine/types'
import { repo } from '../../storage/repository'

interface SettingsScreenProps {
  settings: Settings
  onChange: (s: Settings) => void
  onBack: () => void
}

export function SettingsScreen({ settings, onChange, onBack }: SettingsScreenProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [importError, setImportError] = useState('')

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    onChange({ ...settings, [k]: v })

  const trialMs = settings.stimulusOnMs + settings.interTrialMs
  const speedLabel = trialMs <= 2500 ? 'Fast' : trialMs >= 3500 ? 'Slow' : 'Normal'

  const handleSpeedChange = (speed: 'Slow' | 'Normal' | 'Fast') => {
    const map = { Slow: 3000, Normal: 2500, Fast: 2000 }
    onChange({ ...settings, interTrialMs: map[speed] })
  }

  const handleExport = () => {
    const data = repo.exportAll()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dnb-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          repo.importAll(e.target?.result as string)
          window.location.reload()
        } catch {
          setImportError('Invalid file')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleReset = () => {
    if (confirm('Reset all progress? This cannot be undone.')) {
      repo.resetProgress()
      window.location.reload()
    }
  }

  return (
    <div className="flex flex-col gap-5 max-w-sm mx-auto px-4 py-8">
      {/* Back */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="text-muted hover:text-white font-mono text-sm">← Back</button>
        <h2 className="text-white font-mono font-bold text-lg">Settings</h2>
      </div>

      {/* Session length */}
      <Section label="Session length">
        <Row label={`${settings.sessionBlocks} blocks`}>
          <input
            type="range" min={1} max={20} value={settings.sessionBlocks}
            onChange={(e) => set('sessionBlocks', +e.target.value)}
            className="w-32 accent-accent"
          />
        </Row>
      </Section>

      {/* Speed */}
      <Section label="Trial speed">
        <div className="flex gap-2">
          {(['Slow', 'Normal', 'Fast'] as const).map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedChange(s)}
              className={`flex-1 py-2 rounded-lg border font-mono text-sm transition-colors
                ${speedLabel === s ? 'border-accent bg-accent/20 text-accent' : 'border-border text-muted hover:text-white'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </Section>

      {/* N control */}
      <Section label="N control">
        <Row label="Auto-adapt">
          <Toggle
            checked={!settings.nLock.enabled}
            onChange={() => set('nLock', { ...settings.nLock, enabled: false })}
          />
        </Row>
        <Row label="Lock N">
          <Toggle
            checked={settings.nLock.enabled}
            onChange={() => set('nLock', { ...settings.nLock, enabled: true })}
          />
        </Row>
        {settings.nLock.enabled && (
          <Row label={`N = ${settings.nLock.value}`}>
            <input
              type="range" min={1} max={10} value={settings.nLock.value}
              onChange={(e) => set('nLock', { ...settings.nLock, value: +e.target.value })}
              className="w-32 accent-accent"
            />
          </Row>
        )}
      </Section>

      {/* Per-trial feedback */}
      <Section label="Feedback">
        <Row label="Per-trial feedback">
          <Toggle
            checked={settings.perTrialFeedback}
            onChange={() => set('perTrialFeedback', !settings.perTrialFeedback)}
          />
        </Row>
      </Section>

      {/* Volume */}
      <Section label="Volume">
        <Row label={`${Math.round(settings.volume * 100)}%`}>
          <input
            type="range" min={0} max={1} step={0.05} value={settings.volume}
            onChange={(e) => set('volume', +e.target.value)}
            className="w-32 accent-accent"
          />
        </Row>
        <Row label="Mute">
          <Toggle checked={settings.volume === 0} onChange={() => set('volume', settings.volume === 0 ? 0.8 : 0)} />
        </Row>
      </Section>

      {/* Reduce motion */}
      <Section label="Accessibility">
        <Row label="Reduce motion">
          <Toggle
            checked={settings.reducedMotion}
            onChange={() => set('reducedMotion', !settings.reducedMotion)}
          />
        </Row>
      </Section>

      {/* Advanced */}
      <div>
        <button
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-muted hover:text-white font-mono text-xs uppercase tracking-widest"
        >
          {showAdvanced ? '▾' : '▸'} Advanced
        </button>
        {showAdvanced && (
          <div className="mt-3 flex flex-col gap-3 border border-border rounded-xl p-4">
            <NumericRow label="Base trials" value={settings.baseTrials} min={10} max={40}
              onChange={(v) => set('baseTrials', v)} />
            <NumericRow label="Position targets" value={settings.positionTargets} min={1} max={10}
              onChange={(v) => set('positionTargets', v)} />
            <NumericRow label="Audio targets" value={settings.audioTargets} min={1} max={10}
              onChange={(v) => set('audioTargets', v)} />
            <NumericRow label="Dual targets" value={settings.dualTargets} min={0} max={Math.min(settings.positionTargets, settings.audioTargets)}
              onChange={(v) => set('dualTargets', v)} />
          </div>
        )}
      </div>

      {/* Data */}
      <Section label="Data">
        <div className="flex flex-col gap-2">
          <button onClick={handleExport} className="w-full py-2 border border-border rounded-lg text-muted hover:text-white font-mono text-sm transition-colors">
            Export JSON
          </button>
          <button onClick={handleImport} className="w-full py-2 border border-border rounded-lg text-muted hover:text-white font-mono text-sm transition-colors">
            Import JSON
          </button>
          {importError && <p className="text-error text-xs font-mono">{importError}</p>}
          <button onClick={handleReset} className="w-full py-2 border border-error/40 rounded-lg text-error/70 hover:text-error font-mono text-sm transition-colors">
            Reset progress
          </button>
        </div>
      </Section>
    </div>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted text-xs font-mono uppercase tracking-widest">{label}</p>
      <div className="rounded-xl border border-border bg-panel p-3 flex flex-col gap-3">
        {children}
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between font-mono text-sm">
      <span className="text-white">{label}</span>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative w-10 h-6 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-border'}`}
    >
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-5' : 'left-1'}`} />
    </button>
  )
}

function NumericRow({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center justify-between font-mono text-sm">
      <span className="text-white">{label}</span>
      <div className="flex items-center gap-2">
        <button onClick={() => onChange(Math.max(min, value - 1))} className="w-6 h-6 rounded border border-border text-muted hover:text-white">−</button>
        <span className="w-6 text-center text-white">{value}</span>
        <button onClick={() => onChange(Math.min(max, value + 1))} className="w-6 h-6 rounded border border-border text-muted hover:text-white">+</button>
      </div>
    </div>
  )
}
