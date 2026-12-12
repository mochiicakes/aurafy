import { useEffect, useState } from 'react'

let animTimer: ReturnType<typeof setTimeout> | undefined

/* Follows the phone setting until the person taps the sun or moon. Their choice is remembered on this device. */
export function useDark() {
  const [sys, setSys] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [pick, setPick] = useState<'light' | 'dark' | null>(() => { try { const v = localStorage.getItem('aura-mode'); return v === 'light' || v === 'dark' ? v : null } catch { return null } })
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: dark)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  const dark = pick ? pick === 'dark' : sys
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  const toggle = () => {
    /* Fade text, buttons and panels into the new theme instead of snapping (skipped with reduced motion). */
    const root = document.documentElement
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('theme-anim'); clearTimeout(animTimer); animTimer = setTimeout(() => root.classList.remove('theme-anim'), 1200) }
    const n = dark ? 'light' : 'dark'; setPick(n); try { localStorage.setItem('aura-mode', n) } catch { /* private mode */ } }
  return [dark, toggle] as const
}
