// Contact sheet for the eight aura patterns. Run through the dev server, see PLAN.md "How the pattern sheet is made".
import { renderCard, ctxState, AURA_PATTERNS } from '../src/lib/canvas'
import { computeAura, QUIZ } from '../src/lib/score'
import '../src/index.css'

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const photo = document.createElement('canvas'); photo.width = 900; photo.height = 1200
{ const x = photo.getContext('2d')!; x.fillStyle = '#6b6560'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#e1b496'; x.beginPath(); x.ellipse(450, 430, 150, 190, 0, 0, 7); x.fill(); x.fillStyle = '#3c466e'; x.fillRect(240, 640, 420, 560) }
ctxState.photo = photo; ctxState.name = 'Moki'
const grid = document.getElementById('g')!
const out: any[] = []
await document.fonts.ready
for (let row = 0; row < 2; row++) {
  AURA_PATTERNS.forEach((p, i) => {
    const r = rng(1000 * row + 17 * i + 3)
    const answers = QUIZ.map(() => Math.floor(r() * 5))
    const A = computeAura(answers)
    ctxState.pattern = i; ctxState.seed = 5000 + row * 100 + i
    const c = document.createElement('canvas'); renderCard(c, photo, A)
    const f = document.createElement('figure'); f.appendChild(c); const cap = document.createElement('figcaption'); cap.textContent = `${p.id} · ${A.name} · ${A.pal1[0]} ${A.pal2[0]}`; f.appendChild(cap); grid.appendChild(f)
    out.push({ pattern: p.id, aura: A.name, colours: [...A.pal1, ...A.pal2] })
  })
}
;(window as any).__done = out
