import { css, micColor } from './colors'
import type { Branch, Stats } from './types'

const VW = 720
const ROW = 14

export function FamilyTree({ stats }: { stats: Stats | null }) {
  const all = stats?.tree ?? []
  const kids = new Map<number, Branch[]>()
  for (const b of all) kids.set(b.parent, [...(kids.get(b.parent) ?? []), b])
  const row = new Map<number, number>()
  const walk = (b: Branch) => {
    row.set(b.id, row.size)
    for (const k of (kids.get(b.id) ?? []).sort((x, y) => y.born - x.born)) walk(k)
  }
  for (const b of all.filter((x) => x.parent === -1)) walk(b)
  const end = Math.max(1, stats?.step ?? 1)
  const x = (s: number) => 16 + (s / end) * (VW - 40)
  const y = (id: number) => 16 + (row.get(id) ?? 0) * ROW
  const h = 26 * ROW + 40
  const onPath = new Set(stats?.path.map((p) => p.id))
  return (
    <figure>
      <svg viewBox={`0 0 ${VW} ${h}`} className="w-full rounded-md bg-[#0d1115]" role="img"
        aria-label={`Family tree of the ${all.length} largest lineages. Time runs left to right.`}>
        {all.map((b) => {
          const c = css(micColor(b.mic))
          const w = onPath.has(b.id) ? 3.5 : 1.5
          return (
            <g key={b.id} stroke={c} strokeWidth={w} fill="none" opacity={onPath.has(b.id) ? 1 : 0.65}>
              {b.parent >= 0 && <line x1={x(b.born)} x2={x(b.born)} y1={y(b.parent)} y2={y(b.id)} />}
              <line x1={x(b.born)} x2={x(end)} y1={y(b.id)} y2={y(b.id)} />
              {b.parent >= 0 && <circle cx={x(b.born)} cy={y(b.id)} r={4} fill={b.compensatory ? '#0d1115' : c} />}
            </g>
          )
        })}
        <text x={16} y={h - 8} fill="#c5d0d4" fontSize="13">step 0</text>
        <text x={VW - 24} y={h - 8} fill="#c5d0d4" fontSize="13" textAnchor="end">step {end.toLocaleString('en-US')}</text>
      </svg>
      <figcaption className="mt-2 text-sm text-soft">Family tree of the largest lineages. Filled dots add resistance, open dots repair growth. The thick line leads to the strain holding the highest dose so far.</figcaption>
    </figure>
  )
}

export function Path({ stats }: { stats: Stats | null }) {
  const path = stats?.path ?? []
  return (
    <div>
      <h3 className="text-lg font-bold">The leading strain, mutation by mutation</h3>
      {path.length < 2 ? (
        <p className="mt-2 text-soft">No mutations yet. The starting strain is in front.</p>
      ) : (
        <ol className="mt-2 divide-y divide-rule">
          {path.slice(1).map((p) => (
            <li key={p.id} className="grid grid-cols-[1rem_1fr] items-baseline gap-3 py-2 text-[.95rem]">
              <span aria-hidden="true" className="size-3.5 self-center rounded-full outline outline-1 outline-ink" style={{ background: css(micColor(p.mic)) }} />
              <span>
                <strong>{p.kind === 'compensatory' ? 'Growth repaired' : `MIC up to ${p.mic < 10 ? p.mic.toFixed(1) : Math.round(p.mic).toLocaleString('en-US')}×`}</strong>
                <span className="block text-soft">Step {p.born.toLocaleString('en-US')}, at dose {p.dose}×, growing at {Math.round(p.growth * 100)}% of normal</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
