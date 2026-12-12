import { useRef, useState } from 'react'
import C from '../content.json'
import Glint from './Glint'

export type MapPos = { x: number; y: number }
export const quadAt = (p: MapPos) => (p.x >= 0.5 ? (p.y < 0.5 ? 'HP' : 'LP') : p.y < 0.5 ? 'HN' : 'LN')

/* Tap one spot on the map of pleasant to unpleasant (across) and energised to calm (up and down). */
export default function MoodMap({ pos, onPos }: { pos: MapPos | null; onPos: (p: MapPos) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState(false)
  const set = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); onPos({ x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }) }
  const key = (e: React.KeyboardEvent) => {
    const p = pos ?? { x: 0.5, y: 0.5 }, s = 0.1
    const d: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }
    if (d[e.key]) { e.preventDefault(); onPos({ x: Math.max(0, Math.min(1, p.x + d[e.key][0])), y: Math.max(0, Math.min(1, p.y + d[e.key][1])) }) }
  }
  const q = C.quads as any, cp = C.copy
  /* Spoken position for screen readers, e.g. "Pleasant and energised". Stronger near the edges. */
  const said = pos && `${Math.abs(pos.x - 0.5) > 0.3 || Math.abs(pos.y - 0.5) > 0.3 ? 'Very ' : ''}${(pos.x >= 0.5 ? cp.mapRight : cp.mapLeft).toLowerCase()} and ${(pos.y < 0.5 ? cp.mapTop : cp.mapBottom).toLowerCase()}`
  const tint = (k: string) => `color-mix(in srgb, ${q[k].pal[0]} 62%, transparent)`
  return (
    <div className="mx-auto w-[max(200px,min(100%,340px,calc(100dvh_-_400px)))]">
      <p className="label mb-2 text-center !text-ink">{cp.mapTop}</p>
      <div className="flex items-stretch gap-2">
        <span className="label self-center !text-ink [writing-mode:vertical-rl] rotate-180">{cp.mapLeft}</span>
        <div ref={box} role="application" tabIndex={0} aria-label={`${cp.mapTitle.replace(/\*/g, '')} Use the arrow keys to move.`} onKeyDown={key}
          className="relative aspect-square flex-1 touch-none select-none border-2 border-ink"
          onPointerDown={(e) => { setDrag(true); e.currentTarget.setPointerCapture(e.pointerId); set(e) }} onPointerMove={(e) => drag && set(e)} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}>
          <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2" aria-hidden>
            <div style={{ background: tint('HN') }} /><div style={{ background: tint('HP') }} /><div style={{ background: tint('LN') }} /><div style={{ background: tint('LP') }} />
          </div>
          <div className="pointer-events-none absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-ink" aria-hidden /><div className="pointer-events-none absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 bg-ink" aria-hidden />
          {pos && <span aria-hidden className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%` }}><Glint h={40} /></span>}
        </div>
        <span className="label self-center !text-ink [writing-mode:vertical-rl]">{cp.mapRight}</span>
      </div>
      <p className="label mt-2 text-center !text-ink">{cp.mapBottom}</p>
      <span className="sr-only" aria-live="polite">{said ? said.charAt(0).toUpperCase() + said.slice(1) : ''}</span>
    </div>
  )
}
