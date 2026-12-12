import { useMemo, useState } from 'react'
import C from '../content.json'
import type { Aura } from '../lib/score'
import { ctxState, pageAngel, pageDainty, pageDesc, pageImage } from '../lib/canvas'
import Glint from '../parts/Glint'
import { Btn, Screen, copy, em } from '../ui'

export function Share({ aura, photo, dark, onDone }: { aura: Aura; photo: HTMLCanvasElement | null; dark: boolean; onDone: () => void }) {
  const [mode, setMode] = useState(1), [msg, setMsg] = useState(''), [shareDark, setShareDark] = useState(dark)
  const pages = useMemo<HTMLCanvasElement[]>(() => { ctxState.photo = photo; ctxState.dark = shareDark; return mode === 0 ? [pageImage(aura)] : mode === 1 ? [pageDainty(aura)] : [pageDainty(aura), pageDesc(aura), pageAngel(aura)] }, [mode, aura, photo, shareDark])
  const urls = useMemo(() => pages.map((c) => c.toDataURL('image/jpeg', 0.7)), [pages])
  const files = async () => Promise.all(pages.map(async (c, i) => new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'))], `aura-${aura.key}${pages.length > 1 ? '-' + (i + 1) : ''}.png`, { type: 'image/png' })))
  const download = async () => (await files()).forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }, i * 350))
  const share = async () => {
    const fs = await files(); setMsg('')
    if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs, title: C.appName }) } catch { /* cancelled */ } }
    else { setMsg(fs.length > 1 ? copy.shareNoSupportMany : copy.shareNoSupport); download() }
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
      <div className="mt-5 flex justify-center gap-2.5" aria-hidden>{urls.map((u) => <img key={u.slice(-40) + u.length} src={u} alt="" className="aspect-[9/16] w-[min(129px,calc((100%-20px)/3))] shadow-[0_14px_30px_-18px_rgba(20,20,30,0.5)]" />)}</div>
      <div role="alert" className="mt-2.5 min-h-5 text-sm text-muted">{msg}</div>
      <div className="mt-3 grid gap-2.5"><Btn onClick={share}>{copy.shareButton}</Btn><Btn line onClick={download}>{copy.downloadButton}</Btn><button className="link self-center" onClick={onDone}>{copy.shareFinish}</button></div>
    </Screen>
  )
}

export function Return({ text, bye, onAgain }: { text: string; bye: string; onAgain: () => void }) {
  const quote = useMemo(() => C.quotes[Math.floor(Math.random() * C.quotes.length)], [])
  return (
    <Screen id="return">
      <p className="font-display mt-5 text-[clamp(34px,9vw,50px)] leading-[1.04]" tabIndex={-1}>{quote}</p>
      <p className="mt-4 text-muted">{text}</p>
      <p className="font-display mt-5 text-[28px] leading-none">{bye}</p>
      <Btn className="mt-7" onClick={onAgain}>{copy.returnButton}</Btn>
      <details className="mt-5 text-sm text-muted"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-center underline underline-offset-4">{copy.sourcesLabel}</summary>
        <div className="panel mt-2 text-left text-ink"><ol className="grid list-decimal gap-3 pl-5">{C.sources.map((s) => <li key={s.url}><a className="text-ink underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.cite}</a><span className="block text-[13px]">{s.use}</span></li>)}</ol>
        <p className="mt-3 text-[13px]">{C.sourcesNote}</p></div></details>
    </Screen>
  )
}
