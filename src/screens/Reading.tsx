import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import C from '../content.json'
import type { Aura } from '../lib/score'
import { colourLine, comboLines, moodLines } from '../lib/score'
import { renderCard, tint } from '../lib/canvas'
import Glint from '../parts/Glint'
import Celestial, { FLAVOR_KIND, KIND } from '../parts/Celestial'
import { Btn, Screen, copy, fill, joinWords, lowerFirst } from '../ui'

export function Result({ aura, photo, serial, name, onNext }: { name: string; serial: string; aura: Aura; photo: HTMLCanvasElement | null; onNext: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), [show, setShow] = useState(false)
  useEffect(() => {
    let live = true
    Promise.all([document.fonts.load('400 40px "Instrument Serif"'), document.fonts.load('400 22px "DM Mono"'), document.fonts.load('400 40px "DM Sans Variable"')]).catch(() => {}).then(() => {
      if (live && ref.current) renderCard(ref.current, photo, aura)
    })
    const t = setTimeout(() => setShow(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 3300)
    return () => { live = false; clearTimeout(t) }
  }, [serial])
  return (
    <Screen id="result" center={false}>
      <div className="relative mx-auto mt-3 w-[clamp(200px,min(100%,380px,calc((100dvh-420px)*0.8)),100%)] shadow-[0_24px_50px_-24px_rgba(20,20,30,0.45)]" role="img" aria-label={photo ? 'Your framed aura photo' : 'Your aura card'}>
        <canvas ref={ref} width={1080} height={1350} className="block h-auto w-full" />
        <motion.div className="pointer-events-none absolute bg-[#1b2420]" style={{ left: '5%', top: '4%', width: '90%', height: '80.4%' }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 3.2, delay: 0.3, ease: 'easeInOut' }} />
      </div>
      <motion.div className="mt-6 text-center" initial={{ opacity: 0, y: 8 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.4 }}>
        <h2 className="h2" tabIndex={-1}>{aura.first} <em>{aura.accent}</em></h2>
        <p className="mt-2 text-muted">{name ? `${name}’s aura. ` : ''}{aura.Q.tagline}.</p>
        <p className="mx-auto mt-3 max-w-[34ch] text-[17px]">{aura.A.reveal}</p>
        <Btn className="mt-6" onClick={onNext} disabled={!show}>{copy.resultButton}</Btn>
      </motion.div>
    </Screen>
  )
}

export function Details({ aura, name, onNext }: { aura: Aura; name: string; onNext: () => void }) {
  const { Q, Q2, F } = aura
  const quads = C.quads as Record<string, { corner: string }>
  const lvl = (C.intensity as Record<string, string>)[aura.level]
  const band = (n: number) => (n <= 11 ? 'low' : n <= 18 ? 'mid' : 'high')
  const trait = (k: 'E' | 'O', n: number) => fill((C.traits[k] as Record<string, string>)[band(n)], { score: n }) + (n >= 13 && n <= 17 ? ' ' + C.traits.near : '')
  const eText = trait('E', aura.eSum), oText = trait('O', aura.oSum)
  const notes = aura.top.map((t) => (C.wordNotes as Record<string, string>)[t.word]).filter(Boolean)
  const stagger = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: 0.1 + i * 0.08, ease: [0.23, 1, 0.32, 1] as const } })
  return (
    <Screen id="details" center={false}>
      <h2 className="h2" tabIndex={-1}>{aura.first} <em>{aura.accent}</em></h2>
      <p className="mt-3 text-[17px] text-muted">{name ? `${name}’s reading.` : 'Your reading.'}</p>
      <motion.div {...stagger(0)} className="sec panel mt-7">
        <h3 className="title flex items-center gap-3"><Celestial kind={KIND[aura.p]} h={22} />{copy.nowHeading}</h3>
        {aura.top.length > 0 && <p>{fill(C.nowLines.top, { words: joinWords(aura.top.map((t) => t.word)) })} {notes.join(' ')}</p>}
        <p>{Q.now}</p>
        {aura.mapQuad && <p>{aura.mapQuad === aura.p ? fill(C.mapLines.match, { corner: quads[aura.mapQuad].corner }) : fill(C.mapLines.differ, { corner: quads[aura.mapQuad].corner, name: quads[aura.p].corner })}</p>}
        <p>{lvl}{aura.s !== aura.p && <> {fill(C.nowLines.under, { undertone: Q2.undertone })}</>}</p>
        <h3>{copy.helpsHeading}</h3>
        <ul>{Q.helps.map((t) => <li key={t}>{t}</li>)}</ul>
        <h3>{copy.watchHeading}</h3>
        <ul>{Q.watch.map((t) => <li key={t}>{t}</li>)}</ul>
        {Q.care && <p className="small">{Q.care}</p>}
      </motion.div>
      <motion.div {...stagger(1)} className="sec panel mt-5">
        <h3 className="title flex items-center gap-3"><Celestial kind={FLAVOR_KIND[aura.fk]} h={22} />{copy.youHeading}</h3>
        <p>{F.you}</p>
        <p>{eText}</p>
        <p>{oText}</p>
        <h3>{copy.helpsHeading}</h3>
        <ul><li>{F.helps}</li></ul>
        <h3>{copy.watchHeading}</h3>
        <ul><li>{F.watch}</li></ul>
      </motion.div>
      <motion.div {...stagger(2)} className="sec panel mt-5">
        <h3 className="title flex items-center gap-3"><Glint h={22} />{copy.whyHeading}</h3>
        <p>{aura.A.why}</p>
        <p>{colourLine(aura)}</p>
        {[...moodLines(aura), ...comboLines(aura)].map((t) => <p key={t}>{t}</p>)}
        <h3>{copy.basisHeading}</h3>
        <p className="small">{C.basis.now}</p>
        <p className="small">{C.basis.you}</p>
        <p className="small">{C.basis.ours}</p>
      </motion.div>
      <Btn className="mt-8" onClick={onNext}>{copy.detailsButton}</Btn>
    </Screen>
  )
}

export function Angel({ aura, name, onNext }: { aura: Aura; name: string; onNext: () => void }) {
  const { A } = aura
  return (
    <Screen id="angel" center={false}>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="relative mx-auto mt-5 aspect-[4/5] bg-[#f6f4ec] text-[#1b1f1d] shadow-[0_24px_50px_-24px_rgba(20,20,30,0.45)]"
        style={{ width: 'clamp(190px, min(100%, 340px, calc((100dvh - 520px) * 0.8)), 100%)', containerType: 'inline-size' }} role="img" aria-label="Your angel number card">
        <div className="absolute" style={{ inset: '5cqw 5cqw 27cqw 5cqw', background: `radial-gradient(ellipse 70% 60% at 50% 78%, ${aura.pal1[2]} 0%, ${aura.pal1[0]} 24%, ${aura.pal1[1]} 46%, ${aura.pal2[0]} 68%, ${tint(aura.pal2[2], 0.5)} 100%)` }} />
        <div className="absolute flex items-end justify-between gap-[2cqw]" style={{ inset: 'auto 5cqw 4cqw 5cqw' }}><span className="font-display leading-none tracking-[-0.02em]" style={{ fontSize: '19cqw' }}>{A.num}</span><span className="font-display uppercase tracking-[0.04em]" style={{ fontSize: '5cqw', paddingBottom: '1.5cqw' }}>{A.meaning}</span></div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }} className="mt-6 text-center">
        <span className="label">{copy.angelLabel}</span>
        <p className="font-display mt-2 text-[clamp(26px,7vw,34px)] leading-[1.12]" tabIndex={-1}>{name ? `${name}, ${lowerFirst(A.msg)}` : A.msg}</p>
        <ul className="mx-auto mt-5 grid max-w-[34ch] gap-2.5 text-left text-[17px]">
          {[A.reflect, A.next].map((t) => <li key={t} className="grid grid-cols-[24px_1fr] items-baseline"><span aria-hidden className="translate-y-[2px]"><Glint h={13} /></span>{t}</li>)}
        </ul>
      </motion.div>
      <Btn className="mt-6" onClick={onNext}>{copy.angelButton}</Btn>
    </Screen>
  )
}
