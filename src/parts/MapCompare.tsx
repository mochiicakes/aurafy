import C from '../content.json'
import type { Aura } from '../lib/score'
import type { MapPos } from './MoodMap'
import { STAR_PATH } from './Glint'

/* The "aha" moment: where the person tapped at the start (their gut) next to where their 12 words landed overall.
   Map space is 0 to 100: left = unpleasant, right = pleasant, top = energised, bottom = calm. */
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const quadOf = (x: number, y: number) => (x >= 50 ? (y < 50 ? 'HP' : 'LP') : y < 50 ? 'HN' : 'LN')

/* Words point: the overall mood of all 12 words (the same direction the main colour comes from), scaled so typical
   answers spread across the map. If a close call puts it outside the leading group's corner, it is nudged just
   inside that corner, so the picture never contradicts the written result. */
export function wordsPoint(a: Pick<Aura, 'valence' | 'arousal' | 'p'>) {
  let x = 50 + 50 * clamp(a.valence * 1.6, -0.9, 0.9), y = 50 - 50 * clamp(a.arousal * 1.6, -0.9, 0.9)
  const wantRight = a.p === 'HP' || a.p === 'LP', wantTop = a.p === 'HP' || a.p === 'HN'
  if (wantRight !== x >= 50) x = wantRight ? 56 : 44
  if (wantTop !== y < 50) y = wantTop ? 44 : 56
  return { x, y }
}

export default function MapCompare({ aura, tap }: { aura: Aura; tap: MapPos | null }) {
  const q = C.quads as Record<string, { pal: string[]; corner: string }>, cp = C.copy as unknown as Record<string, string>
  const w = wordsPoint(aura)
  const t = tap ? { x: tap.x * 100, y: tap.y * 100 } : null
  const tint = (k: string) => `color-mix(in srgb, ${q[k].pal[0]} 55%, transparent)`
  const label = t
    ? `${cp.compareTap}: ${q[quadOf(t.x, t.y)].corner}. ${cp.compareWords}: ${q[quadOf(w.x, w.y)].corner}.`
    : `${cp.compareWords}: ${q[quadOf(w.x, w.y)].corner}.`
  return (
    <figure className="mb-4 mt-1">
      <div className="mx-auto w-[min(100%,260px)]">
        <p className="label mb-1.5 text-center !text-ink" aria-hidden>{C.copy.mapTop}</p>
        <div className="flex items-stretch gap-1.5">
          <span aria-hidden className="label self-center !text-ink [writing-mode:vertical-rl] rotate-180">{C.copy.mapLeft}</span>
          <svg viewBox="0 0 100 100" role="img" aria-label={label} className="block aspect-square flex-1 overflow-visible">
            <rect x="0" y="0" width="50" height="50" style={{ fill: tint('HN') }} />
            <rect x="50" y="0" width="50" height="50" style={{ fill: tint('HP') }} />
            <rect x="0" y="50" width="50" height="50" style={{ fill: tint('LN') }} />
            <rect x="50" y="50" width="50" height="50" style={{ fill: tint('LP') }} />
            <rect x="0.5" y="0.5" width="99" height="99" fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth="1" />
            <path d="M50 0V100M0 50H100" style={{ stroke: 'var(--ink)' }} strokeWidth="0.6" opacity="0.6" />
            {t && Math.hypot(t.x - w.x, t.y - w.y) > 6 && <path d={`M${t.x} ${t.y}L${w.x} ${w.y}`} style={{ stroke: 'var(--ink)' }} strokeWidth="0.9" strokeDasharray="2.5 2" />}
            <circle cx={w.x} cy={w.y} r="4.6" style={{ fill: aura.pal1[0], stroke: 'var(--ink)' }} strokeWidth="1.1" />
            {t && <path d={STAR_PATH} transform={`translate(${t.x - 6} ${t.y - 6}) scale(0.5)`} style={{ fill: 'var(--ink)' }} />}
          </svg>
          <span aria-hidden className="label self-center !text-ink [writing-mode:vertical-rl]">{C.copy.mapRight}</span>
        </div>
        <p className="label mt-1.5 text-center !text-ink" aria-hidden>{C.copy.mapBottom}</p>
      </div>
      <figcaption className="mt-3 flex justify-center gap-5 text-[14px]" aria-hidden>
        {t && <span className="inline-flex items-center gap-1.5"><svg viewBox="0 0 24 24" width="13" height="13"><path d={STAR_PATH} style={{ fill: 'var(--ink)' }} /></svg>{cp.compareTap}</span>}
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full border border-ink" style={{ background: aura.pal1[0] }} />{cp.compareWords}</span>
      </figcaption>
    </figure>
  )
}
