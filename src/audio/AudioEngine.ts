import type { Letter } from '../engine/types'

const LETTERS: Letter[] = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T']

export class AudioEngine {
  private ctx: AudioContext | null = null
  private buffers = new Map<Letter, AudioBuffer>()
  private gain = 1.0
  private ready = false

  /** Call once after a user gesture to unlock AudioContext */
  async init(volume: number): Promise<void> {
    if (this.ready) return
    this.gain = volume
    this.ctx = new AudioContext()
    await Promise.all(LETTERS.map((l) => this.loadLetter(l)))
    this.ready = true
  }

  private async loadLetter(letter: Letter): Promise<void> {
    if (!this.ctx) return
    try {
      const res = await fetch(`/audio/${letter}.wav`)
      const buf = await res.arrayBuffer()
      const decoded = await this.ctx.decodeAudioData(buf)
      this.buffers.set(letter, decoded)
    } catch {
      // Fallback: synthesize a brief tone if file missing
      this.buffers.set(letter, this.synthFallback(letter))
    }
  }

  private synthFallback(letter: Letter): AudioBuffer {
    const ctx = this.ctx!
    const sr = ctx.sampleRate
    const dur = 0.3
    const buf = ctx.createBuffer(1, sr * dur, sr)
    const data = buf.getChannelData(0)
    const freq = 300 + LETTERS.indexOf(letter) * 50
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.sin((2 * Math.PI * freq * i) / sr) * Math.exp(-i / (sr * 0.15))
    }
    return buf
  }

  play(letter: Letter): void {
    if (!this.ctx || !this.ready) return
    const buf = this.buffers.get(letter)
    if (!buf) return
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const gainNode = this.ctx.createGain()
    gainNode.gain.value = this.gain
    src.connect(gainNode)
    gainNode.connect(this.ctx.destination)
    src.start()
  }

  setVolume(v: number): void {
    this.gain = v
  }

  isReady(): boolean {
    return this.ready
  }
}

export const audioEngine = new AudioEngine()
