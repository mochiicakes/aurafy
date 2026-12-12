import { useEffect, useMemo, useState } from 'react'
import C from '../content.json'
import { AURA_KEYS, colourLine, sampleAura, word } from '../lib/score'
import { AURA_PATTERNS, ctxState, renderCard } from '../lib/canvas'
import { useDark } from '../lib/useDark'
import Celestial from '../parts/Celestial'
import Glint from '../parts/Glint'
import { em } from '../ui'

/* All 16 auras on one page: the aura card (no photo), name, tagline, short description, angel number, meaning and message.
   Open it with #preview at the end of the address. Not linked from the app. Each card uses a typical answer set,
   so the colours are the strongest version of that aura; real readings vary around them. */
export default function Preview() {
  const [dark, toggleDark] = useDark()
  const auras = useMemo(() => AURA_KEYS.map(sampleAura), [])
  const [pattern, setPattern] = useState<number | 'mixed'>('mixed')
  const [cards, setCards] = useState<Record<string, string>>({})

  useEffect(() => {
    let live = true
    const fonts = [document.fonts.load('400 40px "Instrument Serif"'), document.fonts.load('400 22px "DM Mono"'), document.fonts.load('400 40px "DM Sans Variable"')]
    Promise.all(fonts).catch(() => {}).then(() => {
      /* One canvas reused for all 16, saved as JPEG, to keep memory low. Fixed seeds so the page looks the same on reload. */
      const c = document.createElement('canvas'), out: Record<string, string> = {}
      const before = { ...ctxState }
      ctxState.name = ''; ctxState.serial = ''
      auras.forEach((a, i) => {
        ctxState.seed = 1000 + i
        ctxState.pattern = pattern === 'mixed' ? i % AURA_PATTERNS.length : pattern
        renderCard(c, null, a); out[a.key] = c.toDataURL('image/jpeg', 0.82)
      })
      Object.assign(ctxState, before); delete ctxState.pattern
      if (live) setCards(out)
    })
    return () => { live = false }
  }, [auras, pattern])

  return (
    <div className="fixed inset-0 overflow-y-auto bg-bg text-ink">
      <div className="mx-auto max-w-[1180px] px-5 pb-16 pt-10 sm:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">{C.appName} · preview</p>
            <h1 className="h1">All 16 <em>auras</em></h1>
            <p className="mt-3 max-w-[60ch] text-muted">Each aura with its card, angel number and message. Cards show the strongest version of each aura with no photo; real readings vary around these colours.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="label !text-ink" htmlFor="pattern">Pattern</label>
            <select id="pattern" className="min-h-11 border border-ink bg-transparent px-3 text-[15px]" value={String(pattern)} onChange={(e) => setPattern(e.target.value === 'mixed' ? 'mixed' : +e.target.value)}>
              <option value="mixed">Mixed (one each)</option>
              {AURA_PATTERNS.map((p, i) => <option key={p.id} value={i}>{p.id}</option>)}
            </select>
            <button type="button" onClick={toggleDark} className="flex h-11 w-11 items-center justify-center" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}><Celestial kind={dark ? 'sun' : 'moon'} h={20} /></button>
          </div>
        </header>

        {(['HP', 'HN', 'LP', 'LN'] as const).map((quad) => {
          const Q = (C.quads as Record<string, { name: string; corner: string; tagline: string; short: string }>)[quad]
          return (
            <section key={quad} className="mt-12" aria-labelledby={`q-${quad}`}>
              <h2 id={`q-${quad}`} className="h2">{word(quad)} <span className="text-muted text-[0.5em]">{Q.corner}</span></h2>
              <p className="mt-2 max-w-[70ch] text-muted">{Q.short}</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {auras.filter((a) => a.p === quad).map((a) => (
                  <article key={a.key} className="panel flex flex-col">
                    {cards[a.key]
                      ? <img src={cards[a.key]} alt={`${a.name} aura card`} className="block aspect-[4/5] w-full shadow-[0_18px_40px_-22px_rgba(20,20,30,0.5)]" />
                      : <div className="aspect-[4/5] w-full animate-pulse bg-line/30" aria-label="Drawing" />}
                    <h3 className="font-display mt-4 text-[30px] leading-none">{em(`${a.first} *${a.accent}*`)}</h3>
                    <p className="label mt-2 !text-ink">{[a.p, a.e, a.o].map(word).join(' · ')}</p>
                    <p className="mt-2 text-[15px]">{a.Q.tagline}. {a.F.short}</p>
                    <p className="mt-2 text-[15px]">{a.A.reveal}</p>
                    <p className="mt-2 text-[14px] text-muted">{colourLine(a)}</p>
                    <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
                      <span className="font-display text-[44px] leading-none">{a.A.num}</span>
                      <span className="label !text-ink">{a.A.meaning}</span>
                    </div>
                    <p className="font-display mt-3 text-[20px] leading-[1.2]">{a.A.msg}</p>
                    <ul className="mt-3 grid gap-1.5 text-[14px]">{[a.A.reflect, a.A.next].map((t) => <li key={t} className="grid grid-cols-[18px_1fr] items-baseline"><span aria-hidden><Glint h={10} /></span>{t}</li>)}</ul>
                    <p className="mt-3 text-[14px] text-muted">Share caption: “{a.A.share}”</p>
                    <div className="mt-4 flex gap-1.5" aria-hidden>{[...a.pal1, ...a.pal2].map((c, i) => <span key={i} className="h-3 flex-1" style={{ background: c }} />)}</div>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
