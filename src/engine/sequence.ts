import type { Trial, BlockConfig, Position, Letter } from './types'

const LETTERS: Letter[] = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T']
// Grid positions 0-7 skipping center (4), mapped to actual grid indices
export const GRID_POSITIONS: number[] = [0, 1, 2, 3, 5, 6, 7, 8]

/** Seeded LCG random number generator for reproducible blocks */
function makePrng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 0x100000000
  }
}

function pickDifferent<T>(pool: T[], exclude: T, rng: () => number): T {
  const candidates = pool.filter((x) => x !== exclude)
  return candidates[Math.floor(rng() * candidates.length)]
}

function pickDistinctIndices(count: number, min: number, max: number, rng: () => number): number[] {
  const pool: number[] = []
  for (let i = min; i <= max; i++) pool.push(i)
  // Fisher-Yates partial shuffle
  for (let i = pool.length - 1; i > 0 && pool.length - i <= count; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(pool.length - count)
}

export function generateBlock(config: BlockConfig): Trial[] {
  const { n, baseTrials, positionTargets, audioTargets, dualTargets, seed } = config
  const rng = makePrng(seed)
  const total = baseTrials + n

  // Choose target indices in [n, total-1]
  const eligibleCount = total - n // = baseTrials
  if (dualTargets > positionTargets || dualTargets > audioTargets) {
    throw new Error('dualTargets cannot exceed positionTargets or audioTargets')
  }
  if (positionTargets > eligibleCount || audioTargets > eligibleCount) {
    throw new Error('too many targets for block size')
  }

  const allPosTargets = pickDistinctIndices(positionTargets, n, total - 1, rng)
  const posTargetSet = new Set(allPosTargets)

  // Force dualTargets of the audio targets to coincide with position targets
  const sharedAudio = allPosTargets.slice(0, dualTargets)
  const remainingAudio = pickDistinctIndices(
    audioTargets - dualTargets,
    n,
    total - 1,
    rng,
  ).filter((i) => !posTargetSet.has(i)).slice(0, audioTargets - dualTargets)

  // If we didn't get enough non-overlapping, fill from pos targets excluding shared
  const extraPool = allPosTargets.filter((i) => !sharedAudio.includes(i))
  const audTargetSet = new Set([
    ...sharedAudio,
    ...remainingAudio,
    ...extraPool.slice(0, Math.max(0, audioTargets - dualTargets - remainingAudio.length)),
  ])

  // Fill positions
  const positions: Position[] = new Array(total)
  for (let i = 0; i < n; i++) {
    positions[i] = Math.floor(rng() * 8) as Position
  }
  for (let i = n; i < total; i++) {
    if (posTargetSet.has(i)) {
      positions[i] = positions[i - n]
    } else {
      positions[i] = pickDifferent(
        [0, 1, 2, 3, 4, 5, 6, 7] as Position[],
        positions[i - n],
        rng,
      )
    }
  }

  // Fill letters
  const letters: Letter[] = new Array(total)
  for (let i = 0; i < n; i++) {
    letters[i] = LETTERS[Math.floor(rng() * 8)]
  }
  for (let i = n; i < total; i++) {
    if (audTargetSet.has(i)) {
      letters[i] = letters[i - n]
    } else {
      letters[i] = pickDifferent(LETTERS, letters[i - n], rng)
    }
  }

  return Array.from({ length: total }, (_, i) => ({
    position: positions[i],
    letter: letters[i],
    positionIsTarget: i >= n && posTargetSet.has(i),
    audioIsTarget: i >= n && audTargetSet.has(i),
  }))
}
