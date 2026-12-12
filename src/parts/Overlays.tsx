import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import C from '../content.json'
import { AboutIcon, ContactIcon, SourcesIcon } from './Icons'
import { copy } from '../ui'

/* The contact link shows only once a real address is set (not empty, not a placeholder on .example). */
const CONTACT = String((C as { contactEmail?: string }).contactEmail ?? '')
const HAS_CONTACT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONTACT) && !/\.example$/i.test(CONTACT)

export function Dock({ show, onAbout, onSources }: { show: boolean; onAbout: () => void; onSources: () => void }) {
  const cls = 'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-ink transition-transform duration-150 active:scale-95'
  const live = { style: { pointerEvents: show ? 'auto' : 'none' } as const, tabIndex: show ? 0 : -1 }
  /* The strip itself ignores clicks, so it can never cover the light/dark button or anything else. */
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(6px,calc(env(safe-area-inset-bottom)-4px))] z-20 flex justify-center gap-1 transition-opacity duration-200" style={{ opacity: show ? 1 : 0 }}>
      <button type="button" className={cls} {...live} onClick={onAbout} aria-label={copy.dockAbout} title={copy.dockAbout}><AboutIcon /></button>
      <button type="button" className={cls} {...live} onClick={onSources} aria-label={copy.dockSources} title={copy.dockSources}><SourcesIcon /></button>
      {HAS_CONTACT && <a className={cls} {...live} href={`mailto:${CONTACT}`} aria-label={copy.dockContact} title={copy.dockContact}><ContactIcon /></a>}
    </div>
  )
}

/* About or Sources dialog. Focus moves in, Tab stays inside, Escape closes, and focus goes back to the opener. */
export function Sheet({ kind, onClose }: { kind: 'about' | 'sources'; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), close = useRef<HTMLButtonElement>(null), onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    close.current?.focus()
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onCloseRef.current(); return }
      if (e.key !== 'Tab' || !box.current) return
      const els = [...box.current.querySelectorAll<HTMLElement>('a[href], button')]
      const first = els[0], last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      else if (!box.current.contains(document.activeElement)) { e.preventDefault(); first.focus() }
    }
    addEventListener('keydown', f)
    return () => { removeEventListener('keydown', f); if (opener && document.contains(opener)) opener.focus({ preventScroll: true }) }
  }, [])
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-5" onClick={onClose}>
      <motion.div ref={box} role="dialog" aria-modal="true" aria-label={kind === 'about' ? copy.dockAbout : copy.dockSources} onClick={(e) => e.stopPropagation()}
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
