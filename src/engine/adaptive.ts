/** Jaeggi 2008 adaptive rule */
export function nextN(currentN: number, errors: number, locked: boolean): number {
  if (locked) return currentN
  if (errors < 3) return currentN + 1
  if (errors > 5) return Math.max(1, currentN - 1)
  return currentN
}

export function nChangeLabel(prevN: number, nextNVal: number): string {
  if (nextNVal > prevN) return `↑ N ${prevN} → ${nextNVal}`
  if (nextNVal < prevN) return `↓ N ${prevN} → ${nextNVal}`
  return `= N ${prevN} (hold)`
}
