import { createContext, useContext, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { motion } from 'motion/react'
import C from './content.json'

export const copy = C.copy

/* "*word*" becomes an italic word. */
export const em = (s: string): ReactNode[] => s.split('*').map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))
/* "{, name}" becomes ", Moki" or nothing; "{name}" becomes the nickname. Every occurrence is replaced. */
export const personal = (s: string, name: string) => s.split('{, name}').join(name ? `, ${name}` : '').split('{name}').join(name)
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
export const joinWords = (w: string[]) => (w.length === 2 ? `${w[0]} and ${w[1]}` : w.join(', '))
export const pad = (n: number) => String(n).padStart(2, '0')
export const rgbHex = (s: string) => '#' + (s.match(/\d+/g) || []).slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('')

export type Edges = { top: boolean; bottom: boolean; room: boolean }
export const EdgeCtx = createContext<(e: Edges) => void>(() => {})

const FADE = 'linear-gradient(to bottom, transparent 0, #000 46px, #000 calc(100% - 46px), transparent 100%)'

export function Screen({ id, children, center = true }: { id: string; children: ReactNode; center?: boolean }) {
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
  /* A new screen takes focus at its heading (the element with tabIndex -1), so keyboard and screen-reader users
     start at the top of the new content. Skipped if something inside already took focus (the quiz slider). */
  useEffect(() => {
    const el = ref.current; if (!el || el.contains(document.activeElement)) return
    el.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
  }, [])
  return (
    <motion.section ref={ref} key={id} aria-label={id}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
      className="absolute inset-0 z-10 flex w-full flex-col overflow-y-auto overflow-x-hidden pt-[max(56px,calc(env(safe-area-inset-top)+30px))] pb-[max(56px,calc(env(safe-area-inset-bottom)+30px))]">
      {/* The scroll area spans the whole window so glows are never clipped; the content column stays 520 px wide
          and is scaled up on large screens (--ui-scale, set in App). */}
      <div className={`ui-zoom mx-auto w-full max-w-[520px] px-7 ${center ? 'my-auto' : ''}`}>{children}</div>
    </motion.section>
  )
}

export const Btn = (p: ButtonHTMLAttributes<HTMLButtonElement> & { line?: boolean }) => {
  const { line, className, ...r } = p
  return <button {...r} className={`btn ${line ? 'line' : ''} ${className ?? ''}`} />
}
