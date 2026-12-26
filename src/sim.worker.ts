import { Plate, W, H, EMPTY, replicate } from './engine'
import { doseColor, familyColor, micColor } from './colors'
import type { Branch, ColorBy, FromWorker, ToWorker } from './types'

let plate: Plate | null = null
let playing = false
let perFrame = 3
let by: ColorBy = 'mic'
let timer: ReturnType<typeof setInterval> | undefined
let tick = 0
let palette: number[][] = []

const post = (m: FromWorker, t: Transferable[] = []) => self.postMessage(m, { transfer: t })

function frame() {
  if (!plate) return
  const px = new Uint8ClampedArray(W * H * 4)
  const { cell, conc, birth, lineages, step } = plate
  for (let g = palette.length; g < lineages.length; g++) palette[g] = by === 'mic' ? micColor(lineages[g].mic) : familyColor(g)
  const doses = new Map<number, number[]>()
  for (let i = 0; i < W * H; i++) {
    const g = cell[i]
    let c: number[]
    let k = 1
    if (g === EMPTY) {
      c = doses.get(conc[i]) ?? doseColor(conc[i])
      doses.set(conc[i], c)
    } else {
      c = palette[g]
      // the growing edge is brightest, the settled lawn behind it dims
      k = 0.62 + 0.38 * Math.exp(-(step - birth[i]) / 45)
    }
    const o = i * 4
    px[o] = c[0] * k
    px[o + 1] = c[1] * k
    px[o + 2] = c[2] * k
    px[o + 3] = 255
  }
  post({ type: 'frame', pixels: px, step }, [px.buffer])
}

function tree(p: Plate): Branch[] {
  const clade = p.lineages.map((l) => l.cells)
  for (let i = clade.length - 1; i > 0; i--) clade[p.lineages[i].parent] += clade[i]
  return p.lineages
    .map((l) => ({ id: l.id, parent: l.parent, born: l.born, mic: l.mic, clade: clade[l.id], compensatory: l.kind === 'compensatory' }))
    .filter((b) => b.clade > 0)
    .sort((a, b) => b.clade - a.clade || a.id - b.id)
    .slice(0, 26)
}

function stats() {
  if (!plate) return
  const p = plate
  let maxMic = 1
  let covered = 0
  for (const l of p.lineages) {
    covered += l.cells
    if (l.cells > 0 && l.mic > maxMic) maxMic = l.mic
  }
  post({
    type: 'stats',
    stats: {
      step: p.step,
      covered: covered / (W * H),
      mutants: p.lineages.length - 1,
      trapped: p.trapped(),
      maxMic,
      peak: p.peakDose(),
      reached: [...p.reached],
      tree: tree(p),
      path: p.leader().map((l) => ({ id: l.id, born: l.born, mic: l.mic, growth: l.growth, kind: l.kind, dose: l.doseAtBirth })),
      done: p.frontSize() === 0,
    },
  })
}

function loop() {
  if (!plate || !playing) return
  if (plate.frontSize() === 0) {
    playing = false
    stats()
    return
  }
  for (let i = 0; i < perFrame; i++) plate.advance()
  frame()
  if (++tick % 12 === 0) stats()
}

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data
  switch (m.type) {
    case 'reset': {
      const old = plate
      plate = new Plate(m.bands ?? new Array(9).fill(0), m.seed)
      if (!m.bands && old) plate.conc.set(old.conc)
      plate.inoculateEdges()
      palette = []
      timer ??= setInterval(loop, 33)
      break
    }
    case 'bands':
      plate?.setBands(m.bands)
      break
    case 'play':
      playing = m.on
      return
    case 'speed':
      perFrame = m.perFrame
      return
    case 'color':
      by = m.by
      palette = []
      break
    case 'paint':
      plate?.paint(m.x, m.y, m.r, m.dose)
      break
    case 'drop':
      plate?.drop(m.x, m.y)
      break
    case 'experiment':
      for (let s = 0; s < m.n; s++)
        m.designs.forEach((b, design) => post({ type: 'replicate', design, step: replicate(b, 1000 + s, m.horizon) }))
      post({ type: 'experimentDone' })
      return
  }
  frame()
  if (m.type !== 'paint') stats()
}
