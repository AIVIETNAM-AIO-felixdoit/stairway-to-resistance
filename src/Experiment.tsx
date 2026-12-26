import { useEffect, useRef, useState } from 'react'
import type { FromWorker, ToWorker } from './types'

const N = 20
const HORIZON = 3000
const FIXED = [
  { name: 'Staircase', detail: '3, 30, 300, 3000', bands: [0, 3, 30, 300, 3000, 300, 30, 3, 0] },
  { name: 'No middle steps', detail: '3000 only', bands: [0, 0, 0, 0, 3000, 0, 0, 0, 0] },
  { name: 'One middle step, low', detail: '30, 3000', bands: [0, 0, 30, 30, 3000, 30, 30, 0, 0] },
  { name: 'One middle step, high', detail: '300, 3000', bands: [0, 0, 300, 300, 3000, 300, 300, 0, 0] },
]

export function Experiment({ current }: { current: number[] }) {
  const [rows, setRows] = useState<(number | null)[][]>([])
  const [running, setRunning] = useState(false)
  const [mine, setMine] = useState<number[] | null>(null)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])

  function run() {
    const own = Math.max(...current) > 0 && !FIXED.some((f) => f.bands.join() === current.join()) ? current : null
    const designs = [...FIXED.map((f) => f.bands), ...(own ? [own] : [])]
    setMine(own)
    setRows(designs.map(() => []))
    setRunning(true)
    worker.current?.terminate()
    const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data
      if (m.type === 'replicate') setRows((r) => r.map((x, i) => (i === m.design ? [...x, m.step] : x)))
      if (m.type === 'experimentDone') setRunning(false)
    }
    w.postMessage({ type: 'experiment', designs, n: N, horizon: HORIZON } satisfies ToWorker)
  }

  const names = [...FIXED, ...(mine ? [{ name: 'Your bands', detail: mine.join(', ') }] : [])]
  return (
    <section aria-labelledby="exp" className="mt-14 border-t border-rule pt-8">
      <h2 id="exp" className="text-2xl sm:text-3xl">One run is luck. Try twenty.</h2>
      <p className="mt-3 max-w-[68ch] leading-relaxed text-soft">
        These four plates share the same peak dose. Only the steps on the way differ. Each dot is one independent run, placed at the moment bacteria first colonised the peak, with {HORIZON.toLocaleString('en-US')} steps allowed. Change the bands above to add your own design as a fifth row, judged against its own peak.
      </p>
      <button className="btn solid mt-4" onClick={run} disabled={running}>{running ? 'Running' : `Run ${N} replicates of each plate`}</button>
      {rows.length > 0 && (
        <table className="mt-6 w-full border-collapse text-left text-[.95rem]">
          <caption className="sr-only">Replicates that reached the peak dose, by plate design</caption>
          <thead>
            <tr className="border-b border-ink">
              <th scope="col" className="py-2 pr-3">Plate</th>
              <th scope="col" className="hidden w-1/2 py-2 sm:table-cell">Arrival, step 0 to {HORIZON.toLocaleString('en-US')}</th>
              <th scope="col" className="py-2 pl-3 text-right">Reached the peak</th>
            </tr>
          </thead>
          <tbody>
            {names.map((d, i) => {
              const r = rows[i] ?? []
              const hit = r.filter((s): s is number => s !== null)
              return (
                <tr key={d.name} className="border-b border-rule">
                  <th scope="row" className="py-3 pr-3 font-semibold">{d.name}<span className="block text-sm font-normal text-soft">{d.detail}</span></th>
                  <td className="hidden sm:table-cell">
                    <svg viewBox="0 0 600 36" className="w-full" aria-hidden="true">
                      <line x1="6" x2="594" y1="18" y2="18" stroke="#bccace" />
                      {hit.map((s, k) => <circle key={k} cx={6 + (s / HORIZON) * 588} cy={18} r={6} fill="#2c3ea8" fillOpacity=".55" stroke="#2c3ea8" />)}
                    </svg>
                  </td>
                  <td className="py-3 pl-3 text-right text-lg font-bold">{hit.length} of {r.length}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
