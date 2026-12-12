import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import C from './content.json'
import Background, { palette } from './Background'
import { QUIZ, computeAura, type Aura } from './lib/score'
import { ctxState, tint } from './lib/canvas'
import { useDark } from './lib/useDark'
import Glint from './parts/Glint'
import Celestial from './parts/Celestial'
import { BackIcon } from './parts/Icons'
import MoodMap, { quadAt, type MapPos } from './parts/MoodMap'
import { Dock, Sheet } from './parts/Overlays'
import { Btn, EdgeCtx, Screen, copy, em, fill, pad, personal, rgbHex, type Edges } from './ui'
import { Intro, Loading, NameStep } from './screens/Start'
import { Quiz } from './screens/Quiz'
import { PhotoStep } from './screens/Photo'
import { Angel, Details, Result } from './screens/Reading'
import { Return, Share } from './screens/Share'

/* The journey. Email is disabled for now; sharing uses the phone share sheet (see docs/BACKEND.md for a future email plan). */
type Step = 'loading' | 'welcome' | 'name' | 'explain' | 'introNow' | 'map' | 'quiz' | 'introYou' | 'photo' | 'result' | 'details' | 'angel' | 'share' | 'return'
/* The About / Sources / Contact icons stay hidden on the opening screens. */
const NO_DOCK: Step[] = ['loading', 'welcome', 'name', 'explain']
const PART2 = QUIZ.findIndex((q) => q.kind !== 'mood')
const COUNTER_URL = String((C as { counterUrl?: string }).counterUrl ?? '')

export default function App() {
  const [dark, toggleDark] = useDark()
  const [step, setStep] = useState<Step>('loading')
  const [bg, setBg] = useState(0)
  const [edges, setEdges] = useState<Edges>({ top: false, bottom: false, room: false })
  const [sheet, setSheet] = useState<null | 'about' | 'sources'>(null)
  const [name, setName] = useState('')
  const [auraCols, setAuraCols] = useState<string[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<(number | undefined)[]>([])
  const [mapPos, setMapPos] = useState<MapPos | null>(null)
  const [aura, setAura] = useState<Aura | null>(null)
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null)
  const [serial, setSerial] = useState('')
  const [total, setTotal] = useState('')
  /* One anonymous request per reading: it sends nothing and gets back the next number. */
  const takeNumber = useCallback(async () => {
    if (!COUNTER_URL) return
    try { const r = await fetch(COUNTER_URL, { method: 'POST', signal: AbortSignal.timeout(5000) }); const j = await r.json(); if (Number.isInteger(j.n)) setSerial(pad(j.n).padStart(4, '0')) } catch { /* no number this time */ }
  }, [])
  /* On load, show the current count (read only, adds nothing). The person's own number replaces it when they finish. */
  useEffect(() => {
    if (!COUNTER_URL) return
    fetch(COUNTER_URL, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).then((j) => { if (Number.isInteger(j.n)) setTotal(pad(j.n).padStart(4, '0')) }).catch(() => { /* keep the dashes */ })
  }, [])
  ctxState.serial = serial; ctxState.appName = C.appName; ctxState.photo = photo; ctxState.name = name
  const nm = (s: string) => (name ? s.replace(/([.?!])$/, `, ${name}$1`) : s)
  const ps = (s: string) => personal(s, name)

  const go = useCallback((s: Step) => { setBg((b) => b + 1); setStep(s) }, [])
  useEffect(() => { const t = setTimeout(() => go('welcome'), 1700); return () => clearTimeout(t) }, [go])

  /* Background colours: a new set per screen and question. After the photo step they come from the person's aura,
     lightened a little in light mode. Every change is blended by the Background, so there is no jump. */
  const colors = useMemo(() => {
    if (!auraCols) return palette(bg)
    const cs = auraCols.map((h) => (dark ? h : rgbHex(tint(h, 0.12))))
    const r = bg % cs.length
    return [...cs.slice(r), ...cs.slice(0, r)].slice(0, 4)
  }, [bg, auraCols, dark])

  /* Content scale for large windows: 1 on phones and laptops, up to 1.75 on big monitors, by width and height. */
  useEffect(() => {
    const set = () => document.documentElement.style.setProperty('--ui-scale', String(Math.min(1.75, Math.max(1, Math.min(innerWidth / 1100, innerHeight / 820)))))
    set(); addEventListener('resize', set); return () => removeEventListener('resize', set)
  }, [])

  const date = useMemo(() => { const n = new Date(); return `${pad(n.getDate())} · ${pad(n.getMonth() + 1)} · ${n.getFullYear()}` }, [])

  const start = () => { setIdx(0); setAnswers([]); setMapPos(null); setAura(null); setAuraCols(null); setSerial(''); go('introNow') }
  const toResult = (c: HTMLCanvasElement | null) => {
    if (!aura) return
    setPhoto(c); ctxState.photo = c
    setAuraCols([aura.pal1[0], aura.pal1[1], aura.pal2[0], aura.pal2[1]])
    go('result')
  }
  const pick = (v: number) => {
    const next = answers.slice(); next[idx] = v; setAnswers(next)
    setTimeout(() => {
      if (idx === PART2 - 1) { setIdx(idx + 1); go('introYou') }
      else if (idx < QUIZ.length - 1) { setBg((b) => b + 1); setIdx(idx + 1) }
      else { setAura(computeAura(next, mapPos ? quadAt(mapPos) : undefined)); ctxState.seed = Math.floor(Math.random() * 1e9); takeNumber(); go('photo') }
    }, 240)
  }

  return (
    <>
      <Background colors={colors} dark={dark} />
      <div aria-hidden className="edge-label pointer-events-none fixed inset-0 z-[1] text-ink" style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase' }}>
        <div className="absolute inset-x-4 top-[max(18px,env(safe-area-inset-top))] flex justify-between transition-opacity duration-200" style={{ opacity: edges.top ? 0 : 1 }}><span className="flex items-center gap-2"><Glint h={13} />{C.appName}</span><span>{date}</span></div>
        <div className="absolute inset-x-4 bottom-[max(14px,env(safe-area-inset-bottom))] flex items-end justify-between transition-opacity duration-200" style={{ opacity: edges.bottom ? 0 : 1 }}>{step !== 'quiz' && step !== 'loading' && <span className="counter-label"><span className="hidden min-[480px]:inline">Aura </span>no. {serial || total || '––––'}</span>}</div>
      </div>
      <EdgeCtx.Provider value={setEdges}>
      <main className="fixed inset-0 z-10">
        <AnimatePresence mode="wait">
          {step === 'loading' && <Loading key="loading" />}
          {step === 'welcome' && (
            <Screen id="welcome" key="welcome">
              <h1 className="h1" tabIndex={-1}>{em(copy.welcomeTitle)}</h1>
              <p className="mt-4 text-[19px]">{copy.welcomeText}</p>
              <Btn className="mt-7" onClick={() => go('name')}>{copy.welcomeButton}</Btn>
            </Screen>)}
          {step === 'name' && <NameStep key="name" name={name} onName={(n) => { setName(n); go('explain') }} />}
          {step === 'explain' && (
            <Screen id="explain" key="explain">
              <h2 className="h2" tabIndex={-1}>{name ? fill(copy.explainTitleNamed, { name }) : copy.explainTitle}</h2>
              <ul className="mt-7 grid gap-[18px]">
                {copy.explainSteps.map((t, i) => <li key={i} className="grid grid-cols-[28px_1fr] items-baseline text-[19px]"><span aria-hidden className="translate-y-[3px] text-ink"><Glint h={15} /></span>{t}</li>)}
              </ul>
              <p className="mt-6 text-[17px]">{ps(copy.readyText)}</p>
              <p className="mt-3 text-[13px] text-muted">{copy.explainNote}</p>
              <Btn className="mt-7" onClick={start}>{copy.readyButton}</Btn>
            </Screen>)}
          {step === 'introNow' && <Intro key="introNow" title={copy.introNowTitle} text={ps(copy.introNowText)} note={copy.introNowNote} button={copy.introButton} onNext={() => go('map')} />}
          {step === 'introYou' && <Intro key="introYou" title={copy.introYouTitle} text={ps(copy.introYouText)} note={copy.introYouNote} button={copy.introButton} onNext={() => go('quiz')} />}
          {step === 'map' && (
            <Screen id="map" key="map">
              <h2 className="h2" tabIndex={-1}>{em(copy.mapTitle)}</h2>
              <p className="mb-6 mt-3 text-muted">{copy.mapText}</p>
              <MoodMap pos={mapPos} onPos={setMapPos} />
              <Btn className="mt-7" disabled={!mapPos} onClick={() => go('quiz')}>{copy.mapButton}</Btn>
            </Screen>)}
          {step === 'quiz' && <Quiz key="quiz" name={name} idx={idx} answers={answers} tone={colors[1]} onPick={pick} />}
          {step === 'photo' && aura && <PhotoStep key="photo" title={nm(copy.photoTitle)} onPhoto={toResult} onSkip={() => toResult(null)} />}
          {step === 'result' && aura && <Result key="result" serial={serial} name={name} aura={aura} photo={photo} onNext={() => go('details')} />}
          {step === 'details' && aura && <Details key="details" aura={aura} name={name} tap={mapPos} onNext={() => go('angel')} />}
          {step === 'angel' && aura && <Angel key="angel" aura={aura} name={name} onNext={() => go('share')} />}
          {step === 'share' && aura && <Share key="share" aura={aura} photo={photo} dark={dark} onDone={() => go('return')} />}
          {step === 'return' && <Return key="return" text={copy.returnText} bye={ps(copy.returnBye)} onAgain={() => { setAura(null); setAuraCols(null); setPhoto(null); setSerial(''); setName(''); go('welcome') }} />}
        </AnimatePresence>
      </main>
      </EdgeCtx.Provider>
      {/* Back sits in the bottom-left corner, the same distance from the edge as the light/dark button on the right. */}
      {step === 'quiz' && idx > 0 && <button type="button" onClick={() => { setBg((b) => b + 1); setIdx((i) => Math.max(0, i - 1)) }} aria-label={copy.quizBack} title={copy.quizBack} className="fixed bottom-[max(6px,calc(env(safe-area-inset-bottom)-4px))] left-1 z-20 flex h-11 w-11 items-center justify-center rounded-full text-ink/80 transition-transform duration-150 active:scale-95"><BackIcon /></button>}
      <button type="button" onClick={toggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="fixed bottom-[max(6px,calc(env(safe-area-inset-bottom)-4px))] right-1 z-20 flex h-11 w-11 items-center rounded-full justify-center text-ink/80 transition-[opacity,transform] duration-150 active:scale-95"><Celestial kind={dark ? 'sun' : 'moon'} h={20} /></button>
      <Dock show={!NO_DOCK.includes(step) && !edges.bottom && !sheet} onAbout={() => setSheet('about')} onSources={() => setSheet('sources')} />
      {sheet && <Sheet kind={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}
