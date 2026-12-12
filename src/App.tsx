import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import C from './content.json'
import Background, { palette } from './Background'
import { QUIZ, computeAura, type Aura } from './lib/score'
import Dial from './parts/Dial'
import Glint, { STAR_PATH } from './parts/Glint'
import Celestial, { FLAVOR_KIND, KIND } from './parts/Celestial'
import { BackIcon, AboutIcon, SourcesIcon, ContactIcon } from './parts/Icons'
import MoodMap, { quadAt, type MapPos } from './parts/MoodMap'
import { ctxState, renderCard, pageImage, pageDainty, pageDesc, pageAngel, tint } from './lib/canvas'

type Step = 'loading' | 'welcome' | 'name' | 'explain' | 'ready' | 'introNow' | 'introYou' | 'map' | 'quiz' | 'photo' | 'result' | 'details' | 'angel' | 'email' | 'share' | 'return'
const copy = C.copy
const PART2 = QUIZ.findIndex((q) => q.kind !== 'mood')
const em = (s: string): ReactNode[] => s.split('*').map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))
/* "{, name}" becomes ", Moki" or nothing; "{name}" becomes the nickname. Every occurrence is replaced. */
const personal = (s: string, name: string) => s.split('{, name}').join(name ? `, ${name}` : '').split('{name}').join(name)
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const pad = (n: number) => String(n).padStart(2, '0')
/* Follows the phone setting until the person taps the sun or moon. Their choice is remembered on this device. */
const useDark = () => {
  const [sys, setSys] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [pick, setPick] = useState<'light' | 'dark' | null>(() => { try { const v = localStorage.getItem('aura-mode'); return v === 'light' || v === 'dark' ? v : null } catch { return null } })
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: dark)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  const dark = pick ? pick === 'dark' : sys
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    /* The tab icon is the brand star, drawn in the colour of the chosen mode. */
    const c = dark ? '%23eceadf' : '%231b2a22'
    const href = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='${c}' d='${STAR_PATH}'/%3E%3C/svg%3E`
    let l = document.querySelector<HTMLLinkElement>('link[rel=icon]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l) }
    l.type = 'image/svg+xml'; l.href = href
  }, [dark])
  const toggle = () => { const n = dark ? 'light' : 'dark'; setPick(n); try { localStorage.setItem('aura-mode', n) } catch { /* private mode */ } }
  return [dark, toggle] as const
}

type Edges = { top: boolean; bottom: boolean; room: boolean }
const EdgeCtx = createContext<(e: Edges) => void>(() => {})

function Screen({ id, children, center = true }: { id: string; children: ReactNode; center?: boolean }) {
  const setEdges = useContext(EdgeCtx)
  const ref = useRef<HTMLElement>(null)
  /* Header labels hide while content is scrolled under them. Footer labels hide while more content sits below. */
  useEffect(() => {
    const el = ref.current; if (!el) return
    const read = () => setEdges({ top: el.scrollTop > 6, bottom: el.scrollHeight - el.clientHeight - el.scrollTop > 6, room: !!el.firstElementChild && el.clientHeight - (el.firstElementChild as HTMLElement).offsetHeight >= 260 })
    read(); el.addEventListener('scroll', read, { passive: true })
    const ro = new ResizeObserver(read); ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => { el.removeEventListener('scroll', read); ro.disconnect(); setEdges({ top: false, bottom: false, room: false }) }
  }, [setEdges])
  return (
    <motion.section ref={ref} key={id} aria-label={id}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      style={{ maskImage: 'linear-gradient(to bottom, transparent 0, #000 46px, #000 calc(100% - 46px), transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, #000 46px, #000 calc(100% - 46px), transparent 100%)' }}
      className="absolute inset-0 z-10 mx-auto flex w-full max-w-[520px] flex-col overflow-y-auto px-7 pt-[max(56px,calc(env(safe-area-inset-top)+30px))] pb-[max(56px,calc(env(safe-area-inset-bottom)+30px))]">
      <div className={center ? 'my-auto' : ''}>{children}</div>
    </motion.section>
  )
}
const Btn = (p: React.ButtonHTMLAttributes<HTMLButtonElement> & { line?: boolean }) => { const { line, className, ...r } = p; return <button {...r} className={`btn ${line ? 'line' : ''} ${className ?? ''}`} /> }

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
  /* One anonymous request per reading: it sends nothing and gets back the next number. */
  const takeNumber = useCallback(async () => {
    const url = (C as any).counterUrl as string; if (!url) return
    try { const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000) }); const j = await r.json(); if (Number.isInteger(j.n)) setSerial(pad(j.n).padStart(4, '0')) } catch { /* no number this time */ }
  }, [])
  ctxState.serial = serial; ctxState.appName = C.appName; ctxState.photo = photo; ctxState.name = name
  const nm = (s: string) => (name ? s.replace(/([.?!])$/, `, ${name}$1`) : s)
  const ps = (s: string) => personal(s, name)

  const go = useCallback((s: Step) => { setBg((b) => b + 1); setStep(s) }, [])
  useEffect(() => { const t = setTimeout(() => go('welcome'), 1700); return () => clearTimeout(t) }, [go])

  const colors = useMemo(() => {
    if (auraCols) { const r = bg % auraCols.length; return [...auraCols.slice(r), ...auraCols.slice(0, r)].slice(0, 4) }
    return palette(bg)
  }, [bg, auraCols])

  const date = useMemo(() => { const n = new Date(); return `${pad(n.getDate())} · ${pad(n.getMonth() + 1)} · ${n.getFullYear()}` }, [])

  return (
    <>
      <Background colors={colors} dark={dark} />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[1] text-ink/80" style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase' }}>
        <div className="absolute inset-x-4 top-[max(18px,env(safe-area-inset-top))] flex justify-between transition-opacity duration-200" style={{ opacity: edges.top ? 0 : 1 }}><span>{C.appName}</span><span>{date}</span></div>
        <div className="absolute inset-x-4 bottom-[max(14px,env(safe-area-inset-bottom))] flex items-end justify-between transition-opacity duration-200" style={{ opacity: edges.bottom ? 0 : 1 }}><span>{serial ? `Aura no. ${serial}` : (C as any).counterUrl ? '' : copy.counterOff}</span></div>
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
              <h2 className="h2">{name ? fill(copy.explainTitleNamed, { name }) : copy.explainTitle}</h2>
              <ul className="mt-7 grid gap-[18px]">
                {copy.explainSteps.map((t, i) => <li key={i} className="grid grid-cols-[28px_1fr] items-baseline text-[19px]"><span aria-hidden className="translate-y-[3px] text-ink"><Glint h={15} /></span>{t}</li>)}
              </ul>
              <p className="mt-6 text-[13px] text-muted">{copy.explainNote}</p>
              <Btn className="mt-7" onClick={() => go('ready')}>{copy.explainButton}</Btn>
            </Screen>)}
          {step === 'ready' && (
            <Screen id="ready" key="ready">
              <p className="big font-display text-[clamp(88px,28vw,150px)] leading-[0.9] tracking-[-0.03em]">{em(copy.readyTitle)}</p>
              <p className="mt-4 text-[19px]">{ps(copy.readyText)}</p>
              <Btn className="mt-7" onClick={() => { setIdx(0); setAnswers([]); setMapPos(null); setAura(null); setAuraCols(null); setSerial(''); go('introNow') }}>{copy.readyButton}</Btn>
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
          {step === 'quiz' && (
            <Quiz key="quiz" name={name} idx={idx} answers={answers} tone={colors[1]}
              onBack={() => { setBg((b) => b + 1); setIdx((i) => Math.max(0, i - 1)) }}
              onPick={(v) => {
                const next = answers.slice(); next[idx] = v; setAnswers(next)
                setTimeout(() => {
                  if (idx === PART2 - 1) { setIdx(idx + 1); go('introYou') }
                  else if (idx < QUIZ.length - 1) { setBg((b) => b + 1); setIdx(idx + 1) }
                  else { setAura(computeAura(next, mapPos ? quadAt(mapPos) : undefined)); ctxState.seed = Math.floor(Math.random() * 1e9); takeNumber(); go('photo') }
                }, 240)
              }} />)}
          {step === 'photo' && aura && (
            <PhotoStep key="photo" title={nm(copy.photoTitle)} onPhoto={(c) => {
              setPhoto(c); ctxState.photo = c
              setAuraCols([aura.pal1[0], aura.pal1[1], aura.pal2[0], aura.pal2[1]].map((h) => dark ? h : rgbHex(tint(h, 0.12))))
              go('result')
            }} />)}
          {step === 'result' && aura && photo && <Result key="result" serial={serial} name={name} aura={aura} photo={photo} onNext={() => go('details')} />}
          {step === 'details' && aura && <Details key="details" aura={aura} name={name} onNext={() => go('angel')} />}
          {step === 'angel' && aura && <Angel key="angel" aura={aura} name={name} onNext={() => go('email')} />}
          {step === 'email' && aura && <Email key="email" aura={aura} onDone={() => go('share')} />}
          {step === 'share' && aura && photo && <Share key="share" aura={aura} photo={photo} dark={dark} onDone={() => go('return')} />}
          {step === 'return' && <Return key="return" text={copy.returnText} bye={ps(copy.returnBye)} onAgain={() => { setAura(null); setAuraCols(null); setPhoto(null); setSerial(''); go('welcome') }} />}
        </AnimatePresence>
      </main>
      </EdgeCtx.Provider>
      <button type="button" onClick={toggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="fixed bottom-[max(6px,calc(env(safe-area-inset-bottom)-4px))] right-1 z-20 flex h-11 w-11 items-center rounded-full justify-center text-ink/80 transition-[opacity,transform] duration-150 active:scale-95"><Celestial kind={dark ? 'sun' : 'moon'} h={20} /></button>
      <Dock show={edges.room && !sheet} onAbout={() => setSheet('about')} onSources={() => setSheet('sources')} />
      {sheet && <Sheet kind={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 20 * k).toString(16).padStart(2, '0')).join('')
const rgbHex = (s: string) => '#' + (s.match(/\d+/g) || []).slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('')

function Loading() {
  return (
    <Screen id="loading" key="loading">
      <Glint h={40} />
      <div className="font-display mt-3 text-[clamp(56px,16vw,96px)] leading-[0.9]">{C.appName.split(' ')[0]} <em>{C.appName.split(' ').slice(1).join(' ')}</em></div>
      <div className="mt-7 h-px w-[120px] bg-line" role="progressbar" aria-label={copy.loadingLabel}><motion.i className="block h-full origin-left bg-ink" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.5, ease: [0.23, 1, 0.32, 1] }} /></div>
    </Screen>
  )
}

function Quiz({ name, idx, answers, tone, onPick, onBack }: { name: string; idx: number; answers: (number | undefined)[]; tone: string; onPick: (v: number) => void; onBack: () => void }) {
  const q = QUIZ[idx]
  return (
    <Screen id="quiz" center={false}>
      <div className="mt-9 flex items-baseline justify-between"><span className="sr-only" aria-live="polite">Question {idx + 1} of {QUIZ.length}</span><span aria-hidden className="font-display text-[30px] leading-none">{q.kind === 'mood' ? copy.partMood : copy.partYou}</span>{name && <span aria-hidden className="font-mono text-[13px] text-muted">{name}</span>}</div>
      <div className="mt-3.5 h-px bg-line"><motion.i className="block h-full origin-left bg-ink" animate={{ scaleX: (idx + 1) / QUIZ.length }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }} /></div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={idx} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <p className="label mt-9 !text-ink">{q.lead}</p>
          <h2 className="h2 !mb-10 !mt-4 min-h-[2em]" tabIndex={-1}>{q.text}</h2>
          <Dial value={answers[idx] ?? null} scale={q.scale} tone={q.quad ? (C.quads as any)[q.quad].pal[0] : tone} hint={copy.dialHint} label={`${q.lead} ${q.text}`} onCommit={onPick} />
        </motion.div>
      </AnimatePresence>
      <button type="button" className="icon-btn mt-5 self-start" onClick={onBack} aria-label={copy.quizBack} title={copy.quizBack} style={{ visibility: idx === 0 ? 'hidden' : 'visible' }}><BackIcon /></button>
    </Screen>
  )
}

function PhotoStep({ onPhoto, title }: { onPhoto: (c: HTMLCanvasElement) => void; title: string }) {
  const video = useRef<HTMLVideoElement>(null), file = useRef<HTMLInputElement>(null), stream = useRef<MediaStream | null>(null)
  const [live, setLive] = useState(false), [err, setErr] = useState('')
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  useEffect(() => stop, [])
  const open = async () => {
    setErr('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false })
      stream.current = s; setLive(true)
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; video.current.play() } })
    } catch { setErr(copy.photoDenied) }
  }
  const shoot = () => {
    const v = video.current!; const w = v.videoWidth, h = v.videoHeight
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d')!; x.translate(w, 0); x.scale(-1, 1); x.drawImage(v, 0, 0, w, h)
    stop(); onPhoto(c)
  }
  const upload = async (f?: File) => {
    if (!f) return
    try {
      const bmp = await createImageBitmap(f); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); onPhoto(c)
    } catch { setErr('That file could not be read. Try a JPG or PNG.') }
  }
  return (
    <Screen id="photo">
      <h2 className="h2" tabIndex={-1}>{em(title)}</h2>
      <p className="mt-3.5 text-muted">{copy.photoText}</p>
      {live && <div className="relative mt-5 aspect-[4/5] overflow-hidden bg-[#0d0f0e]"><video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" /><div className="pointer-events-none absolute inset-[12%_18%_18%] rounded-[50%_50%_46%_46%] border border-dashed border-white/70" /></div>}
      <div role="alert" className="mt-2.5 min-h-5 text-sm text-[#b3361f] dark:text-[#ff9e8a]">{err}</div>
      <div className="mt-4 grid gap-2.5">
        {!live ? <Btn onClick={open}>{copy.photoCamera}</Btn> : <Btn onClick={shoot}>{copy.photoCapture}</Btn>}
        <button className="link self-center" onClick={() => file.current?.click()}>{copy.photoUpload}</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} />
      </div>
    </Screen>
  )
}

function Result({ aura, photo, serial, name, onNext }: { name: string; serial: string; aura: Aura; photo: HTMLCanvasElement; onNext: () => void }) {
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
      <div className="relative mx-auto mt-3 w-[min(100%,380px)] shadow-[0_24px_50px_-24px_rgba(20,20,30,0.45)]" role="img" aria-label="Your framed aura photo">
        <canvas ref={ref} width={1080} height={1350} className="block h-auto w-full" />
        <motion.div className="pointer-events-none absolute bg-[#1b2420]" style={{ left: '5%', top: '4%', width: '90%', height: '80.4%' }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 3.2, delay: 0.3, ease: 'easeInOut' }} />
      </div>
      <motion.div className="mt-6 text-center" initial={{ opacity: 0, y: 8 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.4 }}>
        <h2 className="h2" tabIndex={-1}>{aura.Q.name} <em>{aura.F.name}</em></h2>
        <p className="mt-2 text-muted">{name ? `${name}’s aura. ` : ''}{aura.Q.tagline}.</p>
        <Btn className="mt-6" onClick={onNext} disabled={!show}>{copy.resultButton}</Btn>
      </motion.div>
    </Screen>
  )
}

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const joinWords = (w: string[]) => (w.length === 2 ? `${w[0]} and ${w[1]}` : w.join(', '))

function Details({ aura, name, onNext }: { aura: Aura; name: string; onNext: () => void }) {
  const { Q, Q2, F } = aura
  const lvl = (C.intensity as Record<string, string>)[aura.level]
  const band = (n: number) => (n <= 11 ? 'low' : n <= 18 ? 'mid' : 'high')
  const trait = (k: 'E' | 'O', n: number) => fill((C.traits[k] as Record<string, string>)[band(n)], { score: n }) + (n >= 13 && n <= 17 ? ' ' + C.traits.near : '')
  const eText = trait('E', aura.eSum), oText = trait('O', aura.oSum)
  const notes = aura.top.map((t) => (C.wordNotes as Record<string, string>)[t.word]).filter(Boolean)
  const stagger = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: 0.1 + i * 0.08, ease: [0.23, 1, 0.32, 1] as const } })
  return (
    <Screen id="details" center={false}>
      <h2 className="h2" tabIndex={-1}>{aura.Q.name} <em>{aura.F.name}</em></h2>
      <p className="mt-3 text-[17px] text-muted">{name ? `${name}’s reading.` : 'Your reading.'}</p>
      <motion.div {...stagger(0)} className="sec panel mt-7">
        <h3 className="title flex items-center gap-3"><Celestial kind={KIND[aura.p]} h={22} />{copy.nowHeading}</h3>
        {aura.top.length > 0 && <p>{fill(C.nowLines.top, { words: joinWords(aura.top.map((t) => t.word)) })} {notes.join(' ')}</p>}
        <p>{Q.now}</p>
        {aura.mapQuad && <p>{aura.mapQuad === aura.p ? fill(C.mapLines.match, { corner: (C.quads as any)[aura.mapQuad].corner }) : fill(C.mapLines.differ, { corner: (C.quads as any)[aura.mapQuad].corner, name: Q.name })}</p>}
        <p>{lvl}{aura.s !== aura.p && <> {fill(C.nowLines.under, { undertone: Q2.undertone })}</>}</p>
        <h3>{copy.helpsHeading}</h3>
        <ul>{Q.helps.map((t) => <li key={t}>{t}</li>)}</ul>
        <h3>{copy.watchHeading}</h3>
        <ul>{Q.watch.map((t) => <li key={t}>{t}</li>)}</ul>
        {Q.care && <p className="small">{Q.care}</p>}
        <p className="small">{C.basis.now}</p>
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
        <p className="small">{C.basis.you}</p>
        <p className="small">{C.basis.ours}</p>
      </motion.div>
      <Btn className="mt-8" onClick={onNext}>{copy.detailsButton}</Btn>
    </Screen>
  )
}

function Angel({ aura, name, onNext }: { aura: Aura; name: string; onNext: () => void }) {
  const { A } = aura
  return (
    <Screen id="angel" center={false}>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="relative mx-auto mt-5 aspect-[4/5] bg-[#f6f4ec] text-[#1b1f1d] shadow-[0_24px_50px_-24px_rgba(20,20,30,0.45)]"
        style={{ width: 'clamp(230px, min(100%, 340px, calc((100dvh - 330px) * 0.8)), 100%)', containerType: 'inline-size' }} role="img" aria-label="Your angel number card">
        <div className="absolute" style={{ inset: '5cqw 5cqw 27cqw 5cqw', background: `radial-gradient(ellipse 70% 60% at 50% 78%, ${aura.pal1[2]} 0%, ${aura.pal1[0]} 24%, ${aura.pal1[1]} 46%, ${aura.pal2[0]} 68%, ${tint(aura.pal2[2], 0.5)} 100%)` }} />
        <div className="absolute flex items-end justify-between gap-[2cqw]" style={{ inset: 'auto 5cqw 4cqw 5cqw' }}><span className="font-display leading-none tracking-[-0.02em]" style={{ fontSize: '19cqw' }}>{A.num}</span><span className="font-display uppercase tracking-[0.04em]" style={{ fontSize: '5cqw', paddingBottom: '1.5cqw' }}>{A.meaning}</span></div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }} className="mt-6 text-center">
        <span className="label">{name ? `${copy.angelLabel} · ${name}` : copy.angelLabel}</span>
        <p className="font-display mt-2 text-[clamp(26px,7vw,34px)] leading-[1.12]" tabIndex={-1}>{name ? `${name}, ${lowerFirst(A.msg)}` : A.msg}</p>
      </motion.div>
      <Btn className="mt-6" onClick={onNext}>{copy.angelButton}</Btn>
    </Screen>
  )
}

function Email({ aura, onDone }: { aura: Aura; onDone: () => void }) {
  const [email, setEmail] = useState(''), [ok, setOk] = useState(false), [err, setErr] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErr(copy.emailBad)
    if (!ok) return setErr(copy.emailNoConsent)
    setErr(''); await sendReading(email.trim(), { aura: aura.name, number: aura.A.num, message: aura.A.msg }); onDone()
  }
  return (
    <Screen id="email">
      <h2 className="h2" tabIndex={-1}>{em(copy.emailTitle)}</h2>
      <form onSubmit={submit} noValidate>
        <div className="field mt-7 grid gap-2"><label htmlFor="email" className="label">{copy.emailLabel}</label><input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <label className="mt-4 grid grid-cols-[22px_1fr] items-start gap-3 text-sm text-muted"><input type="checkbox" className="mt-0.5 h-[22px] w-[22px]" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{copy.emailConsent}</span></label>
        <div role="alert" className="mt-2.5 min-h-5 text-sm text-[#b3361f] dark:text-[#ff9e8a]">{err}</div>
        <p className="mt-2 text-[13px] text-muted">{copy.emailNote}</p>
        <div className="mt-6 grid gap-2.5"><Btn type="submit">{copy.emailButton}</Btn><button type="button" className="link self-center" onClick={onDone}>{copy.emailSkip}</button></div>
      </form>
    </Screen>
  )
}
// TODO: send to your email provider through one small server function. Do not put a provider key in this file.
async function sendReading(_email: string, _payload: object) { return { ok: true } }

function Share({ aura, photo, dark, onDone }: { aura: Aura; photo: HTMLCanvasElement; dark: boolean; onDone: () => void }) {
  const [mode, setMode] = useState(1), [msg, setMsg] = useState(''), [shareDark, setShareDark] = useState(dark)
  const pages = useMemo<HTMLCanvasElement[]>(() => { ctxState.photo = photo; ctxState.dark = shareDark; return (mode === 0 ? [pageImage(aura)] : mode === 1 ? [pageDainty(aura)] : [pageDainty(aura), pageDesc(aura), pageAngel(aura)]) as any }, [mode, aura, photo, shareDark])
  const urls = useMemo(() => pages.map((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.7)), [pages])
  const files = async () => Promise.all(pages.map(async (c: HTMLCanvasElement, i: number) => new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'))], `aura-${aura.key}${pages.length > 1 ? '-' + (i + 1) : ''}.png`, { type: 'image/png' })))
  const download = async () => (await files()).forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }, i * 350))
  const share = async () => {
    const fs = await files(); setMsg('')
    if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs, title: C.appName }) } catch { /* cancelled */ } }
    else { setMsg(copy.shareNoSupport); download() }
  }
  return (
    <Screen id="share" center={false}>
      <h2 className="h2" tabIndex={-1}>{em(copy.shareTitle)}</h2>
      <div role="radiogroup" className="mt-5">
        {copy.shareModes.map((m, i) => <button key={m} type="button" role="radio" aria-checked={mode === i} className="row" onClick={() => setMode(i)}><span className="k">{'ABC'[i]}</span><span>{m}</span><span className="m" aria-hidden><Glint h={16} /></span></button>)}
      </div>
      <div role="radiogroup" aria-label={copy.shareBgLabel} className="mt-5 grid grid-cols-2 gap-2.5">
        {[false, true].map((d) => <button key={String(d)} type="button" role="radio" aria-checked={shareDark === d} onClick={() => setShareDark(d)} className={`btn !min-h-[46px] ${shareDark === d ? '' : 'line'}`}>{d ? copy.shareDark : copy.shareLight}</button>)}
      </div>
      <div className="mt-5 flex justify-center gap-2.5" aria-hidden>{urls.map((u: string) => <img key={u.slice(-40) + u.length} src={u} alt="" className="aspect-[9/16] w-[min(129px,calc((100%-20px)/3))] shadow-[0_14px_30px_-18px_rgba(20,20,30,0.5)]" />)}</div>
      <div role="alert" className="mt-2.5 min-h-5 text-sm text-muted">{msg}</div>
      <div className="mt-3 grid gap-2.5"><Btn onClick={share}>{copy.shareButton}</Btn><Btn line onClick={download}>{copy.downloadButton}</Btn><button className="link self-center" onClick={onDone}>{copy.shareFinish}</button></div>
    </Screen>
  )
}

function Return({ text, bye, onAgain }: { text: string; bye: string; onAgain: () => void }) {
  const quote = useMemo(() => C.quotes[Math.floor(Math.random() * C.quotes.length)], [])
  return (
    <Screen id="return">
      <p className="font-display mt-5 text-[clamp(34px,9vw,50px)] leading-[1.04]" tabIndex={-1}>{quote}</p>
      <p className="mt-4 text-muted">{text}</p>
      <p className="font-display mt-5 text-[28px] leading-none">{bye}</p>
      <Btn className="mt-7" onClick={onAgain}>{copy.returnButton}</Btn>
      <details className="mt-5 text-sm text-muted"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-center underline underline-offset-4">{copy.sourcesLabel}</summary>
        <ol className="mt-2 grid list-decimal gap-3 pl-5">{C.sources.map((s) => <li key={s.url}><a className="text-ink underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.cite}</a><span className="block text-[13px]">{s.use}</span></li>)}</ol>
        <p className="mt-3 text-[13px]">{C.sourcesNote}</p></details>
    </Screen>
  )
}

function NameStep({ name, onName }: { name: string; onName: (n: string) => void }) {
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

function Intro({ title, text, note, button, onNext }: { title: string; text: string; note: string; button: string; onNext: () => void }) {
  return (
    <Screen id={title}>
      <h2 className="font-display text-[clamp(64px,19vw,110px)] leading-[0.92] tracking-[-0.02em]" tabIndex={-1}>{title}</h2>
      <p className="mt-5 text-[19px]">{text}</p>
      <p className="mt-3 text-[14px] text-muted">{note}</p>
      <Btn className="mt-7" onClick={onNext}>{button}</Btn>
    </Screen>
  )
}

function Dock({ show, onAbout, onSources }: { show: boolean; onAbout: () => void; onSources: () => void }) {
  const cls = 'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-ink transition-transform duration-150 active:scale-95'
  /* The strip itself ignores clicks, so it can never cover the light/dark button or anything else. */
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(6px,calc(env(safe-area-inset-bottom)-4px))] z-20 flex justify-center gap-3 transition-opacity duration-200" style={{ opacity: show ? 1 : 0 }}>
      <button type="button" className={cls} style={{ pointerEvents: show ? 'auto' : 'none' }} onClick={onAbout} aria-label={copy.dockAbout} title={copy.dockAbout} tabIndex={show ? 0 : -1}><AboutIcon /></button>
      <button type="button" className={cls} style={{ pointerEvents: show ? 'auto' : 'none' }} onClick={onSources} aria-label={copy.dockSources} title={copy.dockSources} tabIndex={show ? 0 : -1}><SourcesIcon /></button>
      <a className={cls} style={{ pointerEvents: show ? 'auto' : 'none' }} href={`mailto:${(C as any).contactEmail}`} aria-label={copy.dockContact} title={copy.dockContact} tabIndex={show ? 0 : -1}><ContactIcon /></a>
    </div>
  )
}

function Sheet({ kind, onClose }: { kind: 'about' | 'sources'; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => { close.current?.focus(); const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-5" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={kind === 'about' ? copy.dockAbout : copy.dockSources} onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        className="max-h-full w-full max-w-[480px] overflow-y-auto border-[1.5px] border-white/90 bg-bg p-6 text-ink">
        {kind === 'about' ? (
          <><h2 className="font-display text-[34px] leading-none">{C.appName}</h2>{copy.aboutText.map((t) => <p key={t} className="mt-3.5">{t}</p>)}</>
        ) : (
          <><h2 className="font-display text-[34px] leading-none">{copy.sourcesLabel}</h2>
            <ol className="mt-4 grid list-decimal gap-3 pl-5 text-sm">{C.sources.map((x) => <li key={x.url}><a className="underline" href={x.url} target="_blank" rel="noopener noreferrer">{x.cite}</a><span className="block text-[13px] text-muted">{x.use}</span></li>)}</ol>
            <p className="mt-3 text-[13px] text-muted">{C.sourcesNote}</p></>
        )}
        <button ref={close} type="button" className="btn line mt-6" onClick={onClose}>{copy.close}</button>
      </motion.div>
    </div>
  )
}
