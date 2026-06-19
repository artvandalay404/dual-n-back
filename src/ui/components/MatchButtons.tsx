import type { FeedbackState } from '../../game/useSession'

interface MatchButtonsProps {
  onPosition: () => void
  onAudio: () => void
  posPressed: boolean
  audPressed: boolean
  feedback: FeedbackState
  disabled?: boolean
}

const flashClass: Record<NonNullable<FeedbackState['posFlash']>, string> = {
  hit: 'border-hit text-hit',
  miss: 'border-error text-error',
  fa: 'border-error text-error',
}

const flashGlyph: Record<NonNullable<FeedbackState['posFlash']>, string> = {
  hit: '✓',
  miss: '✗',
  fa: '✗',
}

export function MatchButtons({ onPosition, onAudio, posPressed, audPressed, feedback, disabled }: MatchButtonsProps) {
  return (
    <div className="flex gap-6 mt-6">
      <MatchButton
        label="POSITION"
        sublabel="A"
        onClick={onPosition}
        pressed={posPressed}
        flash={feedback.posFlash}
        disabled={disabled}
      />
      <MatchButton
        label="SOUND"
        sublabel="L"
        onClick={onAudio}
        pressed={audPressed}
        flash={feedback.audFlash}
        disabled={disabled}
      />
    </div>
  )
}

interface MatchButtonProps {
  label: string
  sublabel: string
  onClick: () => void
  pressed: boolean
  flash: FeedbackState['posFlash']
  disabled?: boolean
}

function MatchButton({ label, sublabel, onClick, pressed, flash, disabled }: MatchButtonProps) {
  const base = 'relative w-32 h-20 md:w-36 md:h-24 rounded-xl border-2 font-mono text-sm font-semibold uppercase tracking-wider transition-all select-none active:scale-95 flex flex-col items-center justify-center gap-1'
  const idle = 'border-border bg-panel text-muted'
  const active = 'border-accent bg-accent/20 text-accent'
  const flashStyle = flash ? flashClass[flash] + ' bg-panel' : ''

  return (
    <button
      className={[base, flash ? flashStyle : pressed ? active : idle].join(' ')}
      onClick={onClick}
      disabled={disabled}
      aria-label={`${label} match`}
      aria-pressed={pressed}
    >
      <span>{label}</span>
      <span className="text-xs opacity-60">[{sublabel}]</span>
      {flash && (
        <span className="absolute top-1 right-2 text-base font-bold" aria-hidden>
          {flashGlyph[flash]}
        </span>
      )}
    </button>
  )
}
