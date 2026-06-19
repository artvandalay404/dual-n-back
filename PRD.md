# Dual N-Back Trainer — PRD & Implementation Plan

- **Status:** Draft for review (pre-implementation)
- **Date:** 2026-06-18
- **Owner:** Satwik
- **Type:** Personal, local-first, installable web app

---

## 1. Summary

A focused web app for the canonical **adaptive dual n-back** working-memory task: a square
appears in one of eight positions on a 3×3 grid *and* a consonant is spoken on each trial; the
user signals whenever the current position or letter matches the one from **N** trials ago. **N**
adapts up and down with performance. The app is private (all data in-browser), installable to a
phone home screen, works offline, and is built around a progress dashboard that makes the
N-over-time climb visible — the main motivator for sticking with the practice.

### Goals
- A faithful, low-friction dual n-back trainer good enough to use daily.
- Sustainable session length by default (~6–8 min), adjustable upward.
- Rich, motivating local progress tracking (N over time, accuracy, streak).
- Installable PWA, fully offline-capable, data stays on-device.

### Non-goals (v1)
- Accounts, auth, cloud sync, leaderboards, social.
- Modes beyond dual (single / triple / quad, color/image stimuli).
- Configurable-threshold "power user" adaptive tuning UI.
- Server-side anything.

---

## 2. Background: the task (self-contained spec)

Each **trial** presents two simultaneous stimuli:
- **Visual** — a filled square in one of **8 positions** of a 3×3 grid (the **center is reserved
  for a fixation cross**, never used as a position).
- **Audio** — one of **8 phonetically distinct consonants** spoken aloud: `C H K L Q R S T`.

Trials advance on a fixed clock (~3s each). The user uses **go/no-go** input: press only when a
match is detected, do nothing otherwise. There are two independent judgements per trial:
- **Position match** — current position equals the position from N trials ago → press `A`.
- **Audio match** — current letter equals the letter from N trials ago → press `L`.

A **block** is a run of trials at a single N. A **session** is a sequence of blocks. N adapts
block-to-block based on accuracy.

---

## 3. Core mechanics

### 3.1 Timing
| Param | Default | Notes |
|---|---|---|
| `stimulusOnMs` | 500 | Square visible + letter audio fires at onset |
| `interTrialMs` | 2500 | Blank gap (fixation cross only) |
| `trialMs` | 3000 | `stimulusOnMs + interTrialMs` |
| Speed presets | Slow 3.5s / **Normal 3.0s** / Fast 2.5s | Adjusts `interTrialMs`; `stimulusOnMs` fixed |

Timing must be **drift-free**: scheduling is anchored to `performance.now()` at block start;
trial *i* onset target = `t0 + i * trialMs`. A rAF/timeout loop fires onset/offset against absolute
targets rather than chaining `setInterval` (which accumulates drift and would desync audio/visual).

### 3.2 Block structure
- `baseTrials` = **20** (default). `trialsPerBlock = baseTrials + N`.
- The first **N** trials cannot be targets (nothing N-back exists yet) — this is the warmup the
  `+N` accounts for. Eligible target indices are `[N, trialsPerBlock-1]` (= `baseTrials` of them).

### 3.3 Stimuli & targets per block
Defaults (exposed in Advanced settings):
| Param | Default | Meaning |
|---|---|---|
| `positionTargets` | 4 | trials where position matches N-back |
| `audioTargets` | 4 | trials where letter matches N-back |
| `dualTargets` | 2 | of the above, this many coincide (both match same trial) |

→ ≈ 6 distinct target trials per 20-trial block; ~20% match rate per stream. Adjustable.

**Sequence generation algorithm** (`engine/sequence.ts`):
1. Choose distinct target indices in `[N, end]`: `positionTargets` for position, `audioTargets`
   for audio, forcing `dualTargets` of them to be shared indices.
2. Fill positions left→right:
   - At a position-target index *i*: `pos[i] = pos[i-N]`.
   - Otherwise (and `i ≥ N`): pick `pos[i] ≠ pos[i-N]` to **prevent accidental matches**.
   - For `i < N`: free random choice.
3. Fill letters independently with the same rule using `audioTargets`.
4. Validate: recomputed actual target counts must equal the configured counts and there must be no
   unintended matches. (Easy to satisfy with 8 options per stream.)

Seed the RNG per block so a block is reproducible for debugging/tests.

### 3.4 Scoring
Per stream, per eligible trial, classify the response (one registered press per stream per trial;
later presses in the same trial ignored; a press counts if made before the next stimulus onset):

| Is target? | Pressed? | Result | Counts as |
|---|---|---|---|
| yes | yes | hit | correct |
| yes | no | **miss** | error |
| no | yes | **false alarm** | error |
| no | no | correct rejection | correct |

- Per stream report: `hits / targets`, `falseAlarms`.
- **Block errors** = `posErrors + audErrors` (misses + false alarms, both streams). Feeds adaptation.

### 3.5 Adaptive rule (Jaeggi 2008)
After each block, using block error total `e`:
- `e < 3` → **N + 1**
- `e > 5` → **N − 1** (floor 1)
- `3 ≤ e ≤ 5` → **hold**

N adapts **block-to-block within a session**. New users start at **N = 2**; returning users resume
at the **ending N of their last session**. If **manual N-lock** is enabled, adaptation is skipped
and N is pinned to the chosen value for the whole session.

---

## 4. Input & feedback

- **Keyboard:** `A` = position match, `L` = audio match (Brain Workshop convention).
- **Touch:** two large on-screen buttons (POSITION / SOUND), always visible, equivalent to the keys.
- **Per-trial feedback** (toggle, default ON): on each response the relevant button flashes
  green/red **paired with a ✓ / ✗ glyph** (not color-only, for colorblind accessibility). Brief,
  non-disruptive.
- **Block summary** (always): per-stream accuracy + false alarms + the N change for the next block.

---

## 5. Screens & flow

```
Dashboard ──Start──▶ Lead-in (3·2·1) ──▶ Block running ──▶ Block summary
   ▲                                          ▲                  │
   │                                          └──Continue────────┤ (more blocks)
   └──────────────── Session summary ◀────────────────────────── (last block)
Settings  ◀── from Dashboard
```

- **Dashboard** — current N, best N, streak, N-over-time chart, recent sessions, totals; big Start
  button; link to Settings.
- **Lead-in** — 3·2·1 countdown so the user is ready before the first stimulus.
- **Session (gameplay)** — 3×3 grid with central fixation cross, the active square, the two match
  buttons, a minimal header (`N`, block x/total). Minimal focused dark aesthetic; the grid is the
  hero. Audio plays at each onset.
- **Block summary** — that block's accuracy/errors and the resulting N change; **tap Continue** to
  proceed (optional short rest). **No mid-block pause**; **Quit** allowed here (saves completed
  blocks).
- **Session summary** — blocks overview, avg/max N this session, accuracy; updates dashboard/streak.
- **Settings** — see §8.

---

## 6. Data model & persistence

`localStorage`, versioned keys, with a migration hook. Records are tiny (a year of daily 5-block
sessions is well under quota).

```ts
// dnb.v1.settings
{ sessionBlocks, baseTrials, stimulusOnMs, interTrialMs,
  positionTargets, audioTargets, dualTargets,
  perTrialFeedback, nLock: { enabled, value }, volume, reducedMotion }

// dnb.v1.progress
{ currentN, bestN, streak, lastSessionDate, totalSessions, totalTrials, totalTimeMs }

// dnb.v1.sessions  (array, newest last)
{ id, date, startN, endN, avgN,
  blocks: [ { n, posHits, posTargets, posFalseAlarms,
              audHits, audTargets, audFalseAlarms, errors } ] }
```

- **Streak**: consecutive calendar days with ≥1 completed session.
- **Export / Import**: one-click JSON export and import of all `dnb.*` keys — backup/restore for a
  local-first app so history isn't trapped in one browser. (Small feature, high value.)

---

## 7. Stats & charts

- **N-over-time** line chart (per-session ending N and/or daily avg N) — the canonical progress graph.
- **Accuracy trend** (per stream) over recent sessions.
- Headline tiles: current N, best N, streak, total sessions, total time.
- Charts are **hand-rolled lightweight SVG** (no heavy charting dependency) to keep the bundle small
  and match the minimal aesthetic.

---

## 8. Settings (v1)

- Session length (blocks) — default **5**.
- Trial speed — Slow / **Normal** / Fast.
- N control — **auto-resume** (default) or **lock N** to a chosen value.
- Per-trial feedback — **on** / off.
- Volume / mute.
- Reduce motion (also auto-detected from `prefers-reduced-motion`).
- **Advanced** (collapsible): `baseTrials`, `positionTargets`, `audioTargets`, `dualTargets`.
- Data: Export JSON / Import JSON / Reset progress.

---

## 9. Audio asset pipeline

Pre-generate 8 consonant clips on macOS, bundle them, decode to `AudioBuffer`s at load, play via
the **Web Audio API** for tight onset timing and per-clip gain.

1. Generate: `say -o C.aiff "C"` … for each of `C H K L Q R S T`.
2. Convert + trim leading/trailing silence for tight onsets; normalize loudness.
   (e.g. `afconvert C.aiff C.m4a -d aac` or `-d LEI16` for wav.)
3. Store in `src/assets/audio/`, precache in the service worker for offline.
4. Verify pronunciations are unambiguous letter names; re-pick voice/clip if any is muddy.

---

## 10. Tech stack & architecture

**Stack:** TypeScript · React · Vite · Tailwind · framer-motion · vite-plugin-pwa · Vitest.

```
src/
  engine/        # pure, framework-free, unit-tested
    types.ts
    sequence.ts  # block sequence + target placement
    scoring.ts   # responses → block result
    adaptive.ts  # Jaeggi N adjustment
  audio/
    AudioEngine.ts   # preload/decode/play letter buffers, gain
  game/
    useSession.ts    # state machine + drift-free scheduler
  storage/
    repository.ts    # versioned localStorage I/O + migrations
  stats/
    aggregate.ts     # progress/streak/series derivation
  ui/
    screens/ (Dashboard, Session, BlockSummary, SessionSummary, Settings, LeadIn)
    components/ (Grid, Cell, MatchButtons, Chart, StatTile, ...)
  App.tsx        # top-level view state machine (no router needed)
  main.tsx
```

**Session state machine:** `idle → leadIn → running → blockSummary → (running | sessionSummary)`.
The scheduler in `useSession` owns timing; the engine modules are pure and deterministic so they can
be unit-tested without the DOM.

---

## 11. PWA & deployment

- `vite-plugin-pwa` (Workbox): web manifest + service worker; **precache app shell + audio** for
  full offline use; `display: standalone`, dark `theme_color`; app icons; iOS home-screen meta tags.
- Deploy to **Vercel** (Vite preset, static `dist`). Data never leaves the device.

---

## 12. Accessibility

- Fully keyboard-operable; buttons have `aria-label`s and live-region for block results.
- Feedback is **glyph + color**, never color alone.
- Respect `prefers-reduced-motion` (and a manual toggle): minimize framer-motion.
- Dark theme meets WCAG AA contrast; visible focus states; audio mute available.

---

## 13. Key edge cases / decided behaviors

- Match is **exact N-back only** (not 1..N).
- One registered response per stream per trial; extra presses ignored (button shows registered).
- Response window = until next stimulus onset.
- First N trials: play normally but are never targets.
- Simultaneous (dual) targets: both buttons may be pressed in the same trial; scored independently.
- Quit mid-session: completed blocks are saved; session marked partial (still counts for streak if
  ≥1 block done — TBD, see open questions).

---

## 14. Implementation milestones

- **M0 — Scaffold:** Vite + TS + React + Tailwind, theme tokens, base layout.
- **M1 — Engine + tests:** `sequence`, `scoring`, `adaptive` with Vitest (exact target counts, no
  accidental matches, scoring truth table, adaptive transitions).
- **M2 — Audio:** generate/convert/trim clips; `AudioEngine`; verify playback.
- **M3 — Game loop:** drift-free scheduler + Session screen; one block fully playable (keyboard + touch).
- **M4 — Session flow:** lead-in, block summary, block-to-block adaptation, session summary.
- **M5 — Persistence + Dashboard:** repository, stats aggregation, N-over-time chart, streak.
- **M6 — Settings:** all v1 settings + export/import + feedback toggle.
- **M7 — PWA + a11y:** manifest, SW, offline, icons; reduced-motion + contrast pass.
- **M8 — Deploy:** Vercel; verify install + offline on a phone.

---

## 15. Open questions (flagged for review)

1. **Partial sessions & streak:** does a quit-after-1-block session count toward the daily streak?
   (Proposed: yes if ≥1 full block completed.)
2. **Target rate default:** 4/4/2 (~20% per stream) vs a higher 6/6/2. (Proposed: 4/4/2.)
3. **Speed presets** range — are Slow/Normal/Fast (3.5/3.0/2.5s) the right three?
4. **Voice** for the spoken letters — any preference, or I pick the clearest macOS voice?
5. **Letter set** — keep the 8-consonant `C H K L Q R S T`, or a different set?

---

## 16. Future (post-v1)

Single / triple / quad modes; color/image stimuli; cloud sync & accounts; CSV analytics export;
configurable adaptive thresholds UI; alternative themes; reaction-time analytics.
