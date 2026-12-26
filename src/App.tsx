import { useCallback, useEffect, useRef, useState } from 'react'
import { BANDS, H, W } from './engine'
import { css, doseColor } from './colors'
import type { ColorBy, FromWorker, Stats, ToWorker } from './types'
import { Experiment } from './Experiment'
import { FamilyTree, Path } from './Lineages'
import { Legend } from './Legend'
import { Notes } from './Notes'

const DOSES = [0, 3, 30, 300, 3000]
const PRESETS = [
  { name: 'Staircase', bands: [0, 3, 30, 300, 3000, 300, 30, 3, 0], hint: 'Dose rises tenfold per band, as on the original plate.' },
  { name: 'No middle steps', bands: [0, 0, 0, 0, 3000, 0, 0, 0, 0], hint: 'Same peak dose, with nothing to climb on the way.' },
  { name: 'One middle step', bands: [0, 0, 30, 30, 3000, 30, 30, 0, 0], hint: 'A single stepping stone at 30 times the MIC.' },
  { name: 'Drug-free', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0], hint: 'An empty plate. Paint your own landscape.' },
]
type Tool = 'paint' | 'drop'
const times = (n: number) => `${n.toLocaleString('en-US')}×`

function verdict(s: Stats | null): string {
  if (!s) return 'Preparing the plate.'
  if (s.peak === 0) return 'No drug on the plate, so nothing selects for resistance. Paint some on.'
  const at = s.reached.find(([d]) => d === s.peak)
  if (at) return `Bacteria colonised the ${times(s.peak)} zone at step ${at[1].toLocaleString('en-US')}.`
  const top = Math.max(0, ...s.reached.map(([d]) => d))
  return top > 0 ? `Growing at ${times(top)} the wild-type MIC. The ${times(s.peak)} zone is still clear.` : `Growing on drug-free agar. The ${times(s.peak)} zone is still clear.`
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const worker = useRef<Worker | null>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const seed = useRef(7)
  const [bands, setBands] = useState(PRESETS[0].bands)
  const [preset, setPreset] = useState<number | null>(0)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [speed, setSpeed] = useState(2)
  const [colorBy, setColorBy] = useState<ColorBy>('mic')
  const [tool, setTool] = useState<Tool>('paint')
  const [dose, setDose] = useState(300)
  const [stats, setStats] = useState<Stats | null>(null)

  const send = useCallback((m: ToWorker) => worker.current?.postMessage(m), [])

  useEffect(() => {
    const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    const small = document.createElement('canvas')
    small.width = W
    small.height = H
    const sctx = small.getContext('2d')!
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data
      if (m.type === 'stats') setStats(m.stats)
      if (m.type !== 'frame' || !canvas.current) return
      sctx.putImageData(new ImageData(m.pixels, W, H), 0, 0)
      const ctx = canvas.current.getContext('2d')!
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(small, 0, 0, canvas.current.width, canvas.current.height)
    }
    w.postMessage({ type: 'reset', seed: seed.current, bands: PRESETS[0].bands } satisfies ToWorker)
    return () => w.terminate()
  }, [])

  useEffect(() => send({ type: 'play', on: playing }), [playing, send])
  useEffect(() => send({ type: 'speed', perFrame: speed }), [speed, send])
  useEffect(() => send({ type: 'color', by: colorBy }), [colorBy, send])

  function start(next?: number[]) {
    seed.current += 1
    send({ type: 'reset', seed: seed.current, bands: next })
    send({ type: 'play', on: true })
    setPlaying(true)
  }

  function choose(i: number) {
    setPreset(i)
    setBands(PRESETS[i].bands)
    start(PRESETS[i].bands)
  }

  function cycle(i: number) {
    const next = bands.slice()
    next[i] = DOSES[(DOSES.indexOf(next[i]) + 1) % DOSES.length]
    setBands(next)
    setPreset(null)
    send({ type: 'bands', bands: next })
  }

  function touch(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const to = { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
    if (tool === 'drop') return send({ type: 'drop', ...to })
    const from = last.current ?? to
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4))
    for (let k = 1; k <= n; k++) send({ type: 'paint', x: from.x + ((to.x - from.x) * k) / n, y: from.y + ((to.y - from.y) * k) / n, r: 7, dose })
    last.current = to
  }

  const message = verdict(stats)
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-20 sm:px-8">
      <header className="grid gap-x-12 gap-y-4 pt-8 pb-7 md:grid-cols-[1.25fr_1fr] md:items-end">
        <h1 className="text-[clamp(2.1rem,5vw,3.9rem)] leading-[.98]">Stairway to Resistance</h1>
        <p className="max-w-[56ch] leading-relaxed text-soft">
          Bacteria start at both ends of a giant agar plate and must cross an antibiotic to reach the middle. Shape the dose, then watch whether evolution finds a way up.
        </p>
      </header>

      <main>
        <section aria-label="Plate simulation">
          <div role="group" aria-label="Plate designs" className="mb-3 flex flex-wrap items-center gap-2">
            {PRESETS.map((p, i) => (
              <button key={p.name} className="btn" aria-pressed={preset === i} onClick={() => choose(i)}>{p.name}</button>
            ))}
            <span className="ml-1 text-sm text-soft">{preset === null ? 'Your own design.' : PRESETS[preset].hint}</span>
          </div>

          <div className="overflow-hidden rounded-md bg-[#0d1115]">
            <div role="group" aria-label="Dose in each band, as a multiple of the wild-type MIC" className="grid grid-cols-9">
              {Array.from({ length: BANDS }, (_, i) => (
                <button key={i} onClick={() => cycle(i)} aria-label={`Band ${i + 1}: ${bands[i]} times MIC. Press to change.`}
                  style={{ background: css(doseColor(bands[i])) }}
                  className="min-h-9 border-r border-white/15 text-[11px] font-semibold text-white last:border-0 hover:underline focus-visible:-outline-offset-4 focus-visible:outline-white sm:text-sm">
                  {bands[i] === 0 ? '0' : bands[i]}
                </button>
              ))}
            </div>
            <canvas ref={canvas} width={1280} height={640} role="img" aria-label={`Agar plate seen from above. ${message}`}
              className="block aspect-[2/1] w-full cursor-crosshair touch-none"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; touch(e) }}
              onPointerMove={(e) => { if (e.buttons && tool === 'paint') touch(e) }}
              onPointerUp={() => { last.current = null }} />
          </div>
          <p className="mt-2 text-sm text-soft">Numbers are doses in multiples of the MIC, the lowest dose that stops the starting strain. Press one to change that band, or draw on the plate.</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex gap-2">
              <button className="btn solid min-w-24" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
              <button className="btn" onClick={() => start()}>Restart</button>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">Speed
              <input type="range" min={1} max={12} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="w-28 accent-drug" />
            </label>
            <div role="group" aria-label="Drawing tool" className="flex flex-wrap items-center gap-2">
              <button className="btn" aria-pressed={tool === 'paint'} onClick={() => setTool('paint')}>Paint drug</button>
              <label className="text-sm font-semibold"><span className="sr-only">Dose to paint</span>
                <select value={dose} onChange={(e) => { setDose(+e.target.value); setTool('paint') }} className="rounded border border-ink bg-sheet px-2 py-2">
                  {DOSES.map((d) => <option key={d} value={d}>{d === 0 ? 'Drug-free' : times(d)}</option>)}
                </select>
              </label>
              <button className="btn" aria-pressed={tool === 'drop'} onClick={() => setTool('drop')}>Drop bacteria</button>
            </div>
            <div role="group" aria-label="Colour bacteria by" className="flex gap-2">
              <button className="btn" aria-pressed={colorBy === 'mic'} onClick={() => setColorBy('mic')}>Resistance</button>
              <button className="btn" aria-pressed={colorBy === 'family'} onClick={() => setColorBy('family')}>Family</button>
            </div>
          </div>
          <Legend by={colorBy} />
        </section>

        <section aria-labelledby="who" className="mt-12 border-t border-rule pt-8">
          <h2 id="who" className="text-2xl sm:text-3xl">Who got through, and how</h2>
          <p aria-live="polite" className="mt-3 max-w-[60ch] text-lg font-semibold text-drug">{message}</p>
          {stats && (
            <p className="mt-2 max-w-[72ch] leading-relaxed text-soft">
              Step {stats.step.toLocaleString('en-US')}: {Math.round(stats.covered * 100)}% of the plate covered, {stats.mutants} mutant lineages so far, highest MIC {times(Math.round(stats.maxMic))}.{' '}
              {stats.trapped > 0 && `${stats.trapped} of them tolerate at least ten times the dose they were born in but are walled in behind weaker neighbours.`}
            </p>
          )}
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <FamilyTree stats={stats} />
            <Path stats={stats} />
          </div>
        </section>

        <Experiment current={bands} />
        <Notes />
      </main>
    </div>
  )
}
