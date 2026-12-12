import { useEffect, useRef, useState } from 'react'
import { STAR_PATH } from './Glint'

/* Remember whether the person last used the keyboard, so a question moved into focus only shows a focus ring for them. */
let lastInput: 'key' | 'pointer' = 'pointer'
if (typeof window !== 'undefined') {
  addEventListener('keydown', () => { lastInput = 'key' }, true)
  addEventListener('pointerdown', () => { lastInput = 'pointer' }, true)
}


/* A five-stop glow dial. Drag the orb or tap the track. Letting go saves the answer. */
export default function Dial({ value, scale, tone, hint, label, onCommit, autoFocus }: { value: number | null; scale: string[]; tone: string; hint: string; label: string; onCommit: (v: number) => void; autoFocus?: boolean }) {
  const track = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null)
  /* Each new question moves focus to its slider, whose label carries the question text. */
  useEffect(() => { if (autoFocus) knob.current?.focus({ preventScroll: true, focusVisible: lastInput === 'key' } as FocusOptions) }, [])
  const [w, setW] = useState(300)
  const [v, setV] = useState<number | null>(value)
  const drag = useRef(false)
  useEffect(() => { const el = track.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect() }, [])
  const at = (x: number) => { const r = track.current!.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 4) }
  const cur = v ?? 2, orb = 52, usable = w - orb
  const px = (n: number) => orb / 2 + (usable * n) / 4
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setV(Math.min(4, cur + 1)) }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setV(Math.max(0, cur - 1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCommit(cur) }
  }
  return (
    <div>
      <p className="font-display mt-3 min-h-[44px] text-center text-[34px] leading-[1.1]" aria-live="polite">{v === null ? <span className="block text-[20px] leading-[1.3] text-muted">{hint}</span> : scale[v]}</p>
      <div ref={track} className="relative mt-4 h-24 select-none" style={{ touchAction: 'none' }}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); setV(at(e.clientX)) }}
        onPointerMove={(e) => { if (drag.current) setV(at(e.clientX)) }}
        onPointerUp={(e) => { if (!drag.current) return; drag.current = false; const n = at(e.clientX); setV(n); onCommit(n) }}
        onPointerCancel={() => { drag.current = false }}>
        {/* the track stops at the handle's edges, so no line shows through the star */}
        <div className="absolute left-0 top-1/2 h-0.5 -translate-y-1/2 dial-part" style={{ width: Math.max(0, px(cur) - orb / 2) }} />
        <div className="absolute right-0 top-1/2 h-0.5 -translate-y-1/2 dial-part" style={{ left: px(cur) + orb / 2 }} />
        {[0, 1, 2, 3, 4].filter((i) => Math.abs(px(i) - px(cur)) > orb / 2 + 3).map((i) => <span key={i} aria-hidden className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 dial-part" style={{ left: px(i) }} />)}
        <div aria-hidden className="pointer-events-none absolute top-1/2 h-[300px] w-[300px] rounded-full"
          style={{ left: 0, marginTop: -150, background: `radial-gradient(circle, ${tone} 0%, transparent 62%)`, transform: `translateX(${px(cur) - 150}px) scale(${0.3 + cur * 0.22})`, opacity: v === null ? 0.35 : 0.5 + cur * 0.125, transition: 'transform 200ms cubic-bezier(0.23,1,0.32,1), opacity 220ms cubic-bezier(0.23,1,0.32,1)' }} />
        <div ref={knob} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={4} aria-valuenow={cur} aria-valuetext={v === null ? 'not chosen' : scale[cur]} onKeyDown={key}
          className="absolute top-1/2 rounded-full"
          style={{ width: orb, height: orb, left: 0, marginTop: -orb / 2, transform: `translateX(${px(cur) - orb / 2}px)`, transition: drag.current ? 'none' : 'transform 160ms cubic-bezier(0.23,1,0.32,1)', outlineOffset: 6 }}>
          {/* the star is a real hole in the handle, so whatever is behind it shows through */}
          <svg aria-hidden viewBox="0 0 52 52" width={orb} height={orb} className="dial-handle block">
            <mask id="aura-star-hole"><rect width="52" height="52" fill="#fff" /><path d={STAR_PATH} fill="#000" transform="translate(10 10) scale(1.4)" /></mask>
            <circle cx="26" cy="26" r="24.5" style={{ fill: 'var(--dial)' }} mask="url(#aura-star-hole)" />
            <circle cx="26" cy="26" r="25" fill="none" style={{ stroke: 'var(--dial)' }} strokeWidth="2" />
          </svg>
        </div>
      </div>
      <div className="relative z-10 mt-1 flex justify-between text-[12px] tracking-[0.18em] font-medium text-ink uppercase" aria-hidden><span>{scale[0]}</span><span>{scale[4]}</span></div>
    </div>
  )
}
