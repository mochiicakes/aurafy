/* Small celestial marks: star, sun, moon, planet, comet. They all draw in the current text colour. */
export type Kind = 'star' | 'sun' | 'moon' | 'planet' | 'comet'
export const KIND: Record<string, Kind> = { HP: 'sun', HN: 'comet', LP: 'moon', LN: 'planet' }
export const FLAVOR_KIND: Record<string, Kind> = { 'out-img': 'star', 'out-gnd': 'sun', 'in-img': 'moon', 'in-gnd': 'planet' }
export const CYCLE: Kind[] = ['star', 'moon', 'sun', 'planet', 'comet']
import { STAR_PATH } from './Glint'

export default function Celestial({ kind = 'star', h = 18, className = '' }: { kind?: Kind; h?: number; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const }
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={h} height={h} className={className}>
      {kind === 'star' && <path fill="currentColor" d={STAR_PATH} />}
      {kind === 'sun' && <><circle cx="12" cy="12" r="4.4" fill="currentColor" />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4, r2 = i % 2 ? 9.6 : 11.4; return <line key={i} x1={12 + Math.cos(a) * 7.4} y1={12 + Math.sin(a) * 7.4} x2={12 + Math.cos(a) * r2} y2={12 + Math.sin(a) * r2} {...p} strokeWidth="1.6" /> })}</>}
      {kind === 'moon' && <path fill="currentColor" d="M20.5 14.6A9 9 0 1 1 9.4 3.5 7.2 7.2 0 0 0 20.5 14.6Z" />}
      {kind === 'planet' && <><circle cx="12" cy="12" r="5.6" fill="currentColor" /><ellipse cx="12" cy="12" rx="11" ry="3.6" transform="rotate(-22 12 12)" {...p} strokeWidth="1.5" /></>}
      {kind === 'comet' && <><circle cx="16.6" cy="7.4" r="3.8" fill="currentColor" /><line x1="13.8" y1="10.2" x2="2.5" y2="21.5" {...p} strokeWidth="1.8" /><line x1="15.2" y1="12" x2="6.5" y2="20.7" {...p} strokeWidth="1.2" /><line x1="11.8" y1="8.6" x2="3.4" y2="17" {...p} strokeWidth="1.2" /></>}
    </svg>
  )
}
