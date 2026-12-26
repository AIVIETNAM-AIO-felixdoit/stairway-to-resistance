// Spatial evolution of bacteria on an agar plate with a user-defined drug landscape.
// One grid cell stands for a small patch of agar, not for a single bacterium.
// All concentrations and MICs are multiples of the wild-type MIC.

export const W = 320
export const H = 160
export const BANDS = 9
export const EMPTY = 0xffff

export const PARAMS = {
  /** chance that a colonising patch carries a new mutant */
  mutation: 0.0015,
  /** mean of the exponential distribution of log10(MIC) gains */
  meanLogGain: 0.4,
  /** share of mutations that compensate for cost rather than add resistance */
  compensatory: 0.3,
  /** largest growth cost per tenfold gain in MIC */
  maxCost: 0.35,
  /** ceiling on MIC: 20,000x is the highest dose used on the original plates (ciprofloxacin) */
  maxMic: 20000,
  /** steepness of the dose response */
  hill: 1.5,
  /** ratio of maximal kill rate to maximal growth rate (negative) */
  psiMin: -1,
}

/** Pharmacodynamic function (Regoes et al. 2004), scaled so drug-free growth is 1. Zero exactly at the MIC. */
export function netGrowth(conc: number, mic: number): number {
  if (conc <= 0) return 1
  const x = Math.pow(conc / mic, PARAMS.hill)
  return 1 - ((1 - PARAMS.psiMin) * x) / (x - PARAMS.psiMin)
}

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Lineage {
  id: number
  parent: number
  born: number
  mic: number
  growth: number
  kind: 'founder' | 'resistance' | 'compensatory'
  doseAtBirth: number
  cells: number
}

const DX = [-1, 0, 1, -1, 1, -1, 0, 1]
const DY = [-1, -1, -1, 0, 0, 1, 1, 1]

export class Plate {
  conc = new Float32Array(W * H)
  cell = new Uint16Array(W * H).fill(EMPTY)
  birth = new Int32Array(W * H)
  lineages: Lineage[] = []
  step = 0
  /** step at which each dose was first colonised */
  reached = new Map<number, number>()
  private front: number[] = []
  private inFront = new Uint8Array(W * H)
  private rand: () => number

  constructor(bands: number[], seed = 1) {
    this.rand = rng(seed)
    this.setBands(bands)
    this.lineages.push({ id: 0, parent: -1, born: 0, mic: 1, growth: 1, kind: 'founder', doseAtBirth: 0, cells: 0 })
  }

  setBands(bands: number[]) {
    for (let i = 0; i < W * H; i++) this.conc[i] = bands[Math.min(BANDS - 1, Math.floor(((i % W) * BANDS) / W))]
    this.kill()
  }

  inoculateEdges() {
    for (let y = 0; y < H; y++) {
      this.seed(0, y)
      this.seed(W - 1, y)
    }
  }

  drop(cx: number, cy: number, r = 3) {
    this.disc(cx, cy, r, (x, y) => this.seed(x, y))
  }

  paint(cx: number, cy: number, r: number, dose: number) {
    this.disc(cx, cy, r, (x, y) => (this.conc[y * W + x] = dose))
    this.kill()
  }

  private disc(cx: number, cy: number, r: number, f: (x: number, y: number) => void) {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) f(x, y)
  }

  private seed(x: number, y: number) {
    const i = y * W + x
    if (this.cell[i] === EMPTY && netGrowth(this.conc[i], 1) > 0) this.occupy(i, 0)
  }

  private occupy(i: number, g: number) {
    this.cell[i] = g
    this.birth[i] = this.step
    this.lineages[g].cells++
    const d = this.conc[i]
    if (!this.reached.has(d)) this.reached.set(d, this.step)
    this.addFront(i)
  }

  private addFront(i: number) {
    if (!this.inFront[i]) {
      this.inFront[i] = 1
      this.front.push(i)
    }
  }

  /** Patches sitting on more drug than they tolerate die; their neighbours may regrow. */
  private kill() {
    for (let i = 0; i < W * H; i++) {
      const g = this.cell[i]
      if (g === EMPTY || netGrowth(this.conc[i], this.lineages[g].mic) > 0) continue
      this.cell[i] = EMPTY
      this.lineages[g].cells--
    }
    for (let i = 0; i < W * H; i++) if (this.cell[i] !== EMPTY && this.hasSpace(i)) this.addFront(i)
  }

  private hasSpace(i: number) {
    const x = i % W
    const y = (i / W) | 0
    for (let k = 0; k < 8; k++) {
      const nx = x + DX[k]
      const ny = y + DY[k]
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && this.cell[ny * W + nx] === EMPTY) return true
    }
    return false
  }

  advance() {
    this.step++
    const { front, rand } = this
    const n = front.length
    for (let a = 0; a < n; a++) {
      const i = front[a]
      const g = this.cell[i]
      if (g === EMPTY) continue
      const k = (rand() * 8) | 0
      const x = (i % W) + DX[k]
      const y = ((i / W) | 0) + DY[k]
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      const j = y * W + x
      if (this.cell[j] !== EMPTY) continue
      this.colonise(j, this.lineages[g])
    }
    let w = 0
    for (let a = 0; a < front.length; a++) {
      const i = front[a]
      if (this.cell[i] !== EMPTY && this.hasSpace(i)) front[w++] = i
      else this.inFront[i] = 0
    }
    front.length = w
  }

  private colonise(j: number, parent: Lineage) {
    const { rand } = this
    const dose = this.conc[j]
    let { mic, growth } = parent
    let kind: Lineage['kind'] | null = null
    if (rand() < PARAMS.mutation) {
      if (rand() < PARAMS.compensatory) {
        if (growth < 0.98) {
          kind = 'compensatory'
          growth = growth + (1 - growth) * 0.6
        }
      } else {
        kind = 'resistance'
        const gain = -Math.log(1 - rand()) * PARAMS.meanLogGain
        mic = Math.min(PARAMS.maxMic, mic * 10 ** gain)
        growth = Math.max(0.25, growth * (1 - Math.min(0.6, rand() * PARAMS.maxCost * gain)))
      }
    }
    if (rand() >= netGrowth(dose, mic) * growth) return
    let id = parent.id
    if (kind && this.lineages.length < EMPTY - 1) {
      id = this.lineages.length
      this.lineages.push({ id, parent: parent.id, born: this.step, mic, growth, kind, doseAtBirth: dose, cells: 0 })
    }
    this.occupy(j, id)
  }

  frontSize() {
    return this.front.length
  }

  peakDose() {
    let m = 0
    for (const c of this.conc) if (c > m) m = c
    return m
  }

  /** Lineages that tolerate at least ten times the dose they were born in, but are walled in by neighbours. */
  trapped() {
    const free = new Set(this.front.map((i) => this.cell[i]))
    return this.lineages.filter((l) => l.kind === 'resistance' && l.doseAtBirth > 0 && l.cells > 0 && l.mic >= l.doseAtBirth * 10 && !free.has(l.id)).length
  }

  /** Mutational path to the lineage holding most of the highest dose colonised so far. */
  leader(): Lineage[] {
    let top = -1
    const count = new Map<number, number>()
    for (let i = 0; i < W * H; i++) {
      const g = this.cell[i]
      if (g === EMPTY || this.conc[i] < top) continue
      if (this.conc[i] > top) {
        top = this.conc[i]
        count.clear()
      }
      count.set(g, (count.get(g) ?? 0) + 1)
    }
    let best = -1
    let most = 0
    for (const [g, c] of count) if (c > most) [best, most] = [g, c]
    const path: Lineage[] = []
    while (best >= 0) {
      path.unshift(this.lineages[best])
      best = this.lineages[best].parent
    }
    return path
  }
}

/** Run one replicate without drawing. Returns the step the peak dose was colonised, or null. */
export function replicate(bands: number[], seed: number, horizon: number): number | null {
  const p = new Plate(bands, seed)
  p.inoculateEdges()
  const peak = p.peakDose()
  while (p.step < horizon) {
    p.advance()
    const r = p.reached.get(peak)
    if (r !== undefined) return r
  }
  return null
}
