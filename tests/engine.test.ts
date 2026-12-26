import { expect, test } from 'vitest'
import { netGrowth, Plate, replicate, H, W } from '../src/engine'

const stairs = [0, 3, 30, 300, 3000, 300, 30, 3, 0]
const cliff = [0, 0, 0, 0, 3000, 0, 0, 0, 0]
const hits = (b: number[]) => Array.from({ length: 12 }, (_, s) => replicate(b, s + 1, 2000)).filter((x) => x !== null).length

test('growth is 1 without drug, 0 at the MIC and negative above it', () => {
  expect(netGrowth(0, 1)).toBe(1)
  expect(netGrowth(30, 30)).toBeCloseTo(0)
  expect(netGrowth(31, 30)).toBeLessThan(0)
})
test('the same seed gives the same run', () => expect(replicate(stairs, 5, 2000)).toBe(replicate(stairs, 5, 2000)))
test('a staircase is climbed far more often than a cliff', () => {
  expect(hits(stairs)).toBeGreaterThanOrEqual(11)
  expect(hits(cliff)).toBeLessThanOrEqual(2)
})
test('no patch ever lives above its own MIC, and cell counts add up', () => {
  const p = new Plate(stairs, 3)
  p.inoculateEdges()
  for (let i = 0; i < 400; i++) p.advance()
  p.paint(20, 80, 15, 300)
  let alive = 0
  for (let i = 0; i < W * H; i++) if (p.cell[i] !== 0xffff) {
    alive++
    expect(p.conc[i]).toBeLessThan(p.lineages[p.cell[i]].mic)
  }
  expect(p.lineages.reduce((s, l) => s + l.cells, 0)).toBe(alive)
})
