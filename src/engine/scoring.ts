import type { Trial, Response, TrialResult, BlockResult } from './types'

export function scoreTrials(trials: Trial[], responses: Response[], n: number): BlockResult {
  let posHits = 0, posFalseAlarms = 0
  let audHits = 0, audFalseAlarms = 0
  const posTargets = trials.filter((t) => t.positionIsTarget).length
  const audTargets = trials.filter((t) => t.audioIsTarget).length

  for (let i = n; i < trials.length; i++) {
    const t = trials[i]
    const r = responses[i] ?? { positionPressed: false, audioPressed: false }

    if (t.positionIsTarget) {
      if (r.positionPressed) posHits++
    } else {
      if (r.positionPressed) posFalseAlarms++
    }

    if (t.audioIsTarget) {
      if (r.audioPressed) audHits++
    } else {
      if (r.audioPressed) audFalseAlarms++
    }
  }

  const posMisses = posTargets - posHits
  const audMisses = audTargets - audHits
  const errors = posMisses + posFalseAlarms + audMisses + audFalseAlarms

  return {
    n,
    posHits,
    posTargets,
    posFalseAlarms,
    audHits,
    audTargets,
    audFalseAlarms,
    errors,
  }
}

export function scoreOneTrial(trial: Trial, response: Response, eligible: boolean): TrialResult {
  const p = response.positionPressed
  const a = response.audioPressed
  return {
    posHit: eligible && trial.positionIsTarget && p,
    posMiss: eligible && trial.positionIsTarget && !p,
    posFalseAlarm: eligible && !trial.positionIsTarget && p,
    posCorrectReject: eligible && !trial.positionIsTarget && !p,
    audHit: eligible && trial.audioIsTarget && a,
    audMiss: eligible && trial.audioIsTarget && !a,
    audFalseAlarm: eligible && !trial.audioIsTarget && a,
    audCorrectReject: eligible && !trial.audioIsTarget && !a,
  }
}
