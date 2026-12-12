import { useEffect, useState } from 'react'
import { STAR_PATH } from '../parts/Glint'

let animTimer: ReturnType<typeof setTimeout> | undefined

/* Follows the phone setting until the person taps the sun or moon. Their choice is remembered on this device. */
export function useDark() {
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
  const toggle = () => {
    /* Fade text, buttons and panels into the new theme instead of snapping (skipped with reduced motion). */
    const root = document.documentElement
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('theme-anim'); clearTimeout(animTimer); animTimer = setTimeout(() => root.classList.remove('theme-anim'), 1200) }
    const n = dark ? 'light' : 'dark'; setPick(n); try { localStorage.setItem('aura-mode', n) } catch { /* private mode */ } }
  return [dark, toggle] as const
}
