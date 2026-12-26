export type ColorBy = 'mic' | 'family'

export type ToWorker =
  | { type: 'reset'; seed: number; bands?: number[] }
  | { type: 'bands'; bands: number[] }
  | { type: 'play'; on: boolean }
  | { type: 'speed'; perFrame: number }
  | { type: 'color'; by: ColorBy }
  | { type: 'paint'; x: number; y: number; r: number; dose: number }
  | { type: 'drop'; x: number; y: number }
  | { type: 'experiment'; designs: number[][]; n: number; horizon: number }

export interface Branch { id: number; parent: number; born: number; mic: number; clade: number; compensatory: boolean }
export interface PathStep { id: number; born: number; mic: number; growth: number; kind: string; dose: number }
export interface Stats {
  step: number
  covered: number
  mutants: number
  trapped: number
  maxMic: number
  peak: number
  reached: [number, number][]
  tree: Branch[]
  path: PathStep[]
  done: boolean
}

export type FromWorker =
  | { type: 'frame'; pixels: Uint8ClampedArray<ArrayBuffer>; step: number }
  | { type: 'stats'; stats: Stats }
  | { type: 'replicate'; design: number; step: number | null }
  | { type: 'experimentDone' }
