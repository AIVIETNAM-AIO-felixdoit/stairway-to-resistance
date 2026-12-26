// Headless replicates against the qualitative results of Baym et al. 2016. Run: npm run validate
import { replicate } from '../src/engine.ts'
const HORIZON = 3000
const N = Number(process.argv[2] ?? 40)
const designs: [string, number[]][] = [
  ['staircase 0-3-30-300-3000', [0, 3, 30, 300, 3000, 300, 30, 3, 0]],
  ['no intermediate steps 0-3000', [0, 0, 0, 0, 3000, 0, 0, 0, 0]],
  ['one middle step, 30', [0, 0, 30, 30, 3000, 30, 30, 0, 0]],
  ['one middle step, 300', [0, 0, 300, 300, 3000, 300, 300, 0, 0]],
]
console.log(`| Plate | Reached the peak dose | Median step |\n|---|---|---|`)
for (const [name, b] of designs) {
  const r = Array.from({ length: N }, (_, s) => replicate(b, s + 1, HORIZON)).filter((x) => x !== null).sort((a, b) => a - b)
  console.log(`| ${name} | ${r.length} / ${N} | ${r.length > N / 2 ? r[Math.floor(N / 2)] : 'not reached by half'} |`)
}
