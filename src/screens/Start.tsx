import { useState } from 'react'
import { motion } from 'motion/react'
import C from '../content.json'
import Glint from '../parts/Glint'
import { Btn, Screen, copy } from '../ui'

export function Loading() {
  return (
    <Screen id="loading" key="loading">
      <Glint h={40} />
      <div className="font-display mt-3 text-[clamp(56px,16vw,96px)] leading-[0.9]">{C.appName.split(' ')[0]} <em>{C.appName.split(' ').slice(1).join(' ')}</em></div>
      <div className="mt-7 h-px w-[120px] bg-line" role="progressbar" aria-label={copy.loadingLabel}><motion.i className="block h-full origin-left bg-ink" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.5, ease: [0.23, 1, 0.32, 1] }} /></div>
    </Screen>
  )
}

export function NameStep({ name, onName }: { name: string; onName: (n: string) => void }) {
  const [v, setV] = useState(name)
  const clean = v.replace(/\s+/g, ' ').trim().slice(0, 18)
  return (
    <Screen id="name">
      <h2 className="h2" tabIndex={-1}>{copy.nameTitle}</h2>
      <p className="mt-3 text-muted">{copy.nameText}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (clean) onName(clean) }} noValidate>
        <div className="field mt-7 grid gap-2"><label htmlFor="nick" className="sr-only">{copy.nameTitle}</label><input id="nick" type="text" maxLength={18} autoComplete="nickname" enterKeyHint="go" placeholder={copy.namePlaceholder} value={v} onChange={(e) => setV(e.target.value)} /></div>
        <div className="mt-7 grid gap-2.5"><Btn type="submit" disabled={!clean}>{copy.nameButton}</Btn><button type="button" className="link self-center" onClick={() => onName('')}>{copy.nameSkip}</button></div>
      </form>
    </Screen>
  )
}

export function Intro({ title, text, note, button, onNext }: { title: string; text: string; note: string; button: string; onNext: () => void }) {
  return (
    <Screen id={title}>
      <h2 className="font-display text-[clamp(64px,19vw,110px)] leading-[0.92] tracking-[-0.02em]" tabIndex={-1}>{title}</h2>
      <p className="mt-5 text-[19px]">{text}</p>
      <p className="mt-3 text-[14px] text-muted">{note}</p>
      <Btn className="mt-7" onClick={onNext}>{button}</Btn>
    </Screen>
  )
}
