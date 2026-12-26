import { css, micColor } from './colors'
import type { ColorBy } from './types'

export function Legend({ by }: { by: ColorBy }) {
  if (by === 'family') return <p className="mt-4 text-sm text-soft">Each colour is one lineage. Grey is the starting strain.</p>
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft" aria-label="Resistance colours">
      {[1, 10, 100, 1000, 10000].map((m) => (
        <li key={m} className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-full border-4 border-[#0d1115] outline outline-1 outline-ink" style={{ background: css(micColor(m)) }} />
          MIC {m.toLocaleString('en-US')}×{m === 1 && ' (starting strain)'}
        </li>
      ))}
    </ul>
  )
}
