import C from '../content.json'
import { auraColours } from './color'

export type Item = { kind: 'mood' | 'you'; text: string; lead: string; scale: string[]; quad?: string; axis?: string; rev?: boolean }

export const QUIZ: Item[] = [
  ...C.moodItems.map((m) => ({ kind: 'mood' as const, text: m.word, lead: C.moodIntro, scale: C.moodScale, quad: m.quad })),
  ...C.youItems.map((y) => ({ kind: 'you' as const, text: y.q, lead: C.youIntro, scale: C.youScale, axis: y.axis, rev: y.rev })),
]

export type Aura = ReturnType<typeof computeAura>

// answers[i] is the index of the chosen scale option: 0 to 4
export function computeAura(answers: (number | undefined)[], mapQuad?: string) {
  const c: Record<string, number> = { HP: 0, HN: 0, LP: 0, LN: 0 }
  let eSum = 0, oSum = 0
  const rated: { word: string; quad: string; v: number }[] = []
  QUIZ.forEach((q, i) => {
    const v = answers[i] ?? 0
    if (q.kind === 'mood') { c[q.quad!] += v; rated.push({ word: q.text, quad: q.quad!, v }) }
    else { const s = (q.rev ? 4 - v : v) + 1; if (q.axis === 'E') eSum += s; else oSum += s }
  })
  const order = ['HP', 'LP', 'HN', 'LN']
  const ranked = order.slice().sort((x, y) => c[y] - c[x] || (+(y === mapQuad) - +(x === mapQuad)) || order.indexOf(x) - order.indexOf(y))
  const p = ranked[0], s = ranked[1]
  const e = eSum > 15 ? 'out' : 'in'
  const o = oSum > 15 ? 'img' : 'gnd'
  const quads = C.quads as Record<string, (typeof C.quads)['HP']>
  const flavors = C.flavors as Record<string, (typeof C.flavors)['out-img']>
  const auras = C.auras as Record<string, { num: string; meaning: string; msg: string }>
  const Q = quads[p], Q2 = quads[s], F = flavors[e + '-' + o], A = auras[`${p}-${e}-${o}`]
  const top = rated.filter((r) => r.quad === p && r.v > 0).sort((a, b) => b.v - a.v).slice(0, 2)
  const level = c[p] >= 9 ? 'high' : c[p] >= 5 ? 'mid' : 'low'
  const valence = (c.HP + c.LP - c.HN - c.LN) / 24, arousal = (c.HP + c.HN - c.LP - c.LN) / 24
  const { pal1, pal2 } = auraColours(valence, arousal, eSum, oSum)
  return {
    key: `${p}-${e}-${o}`, fk: `${e}-${o}`, p, s, mapQuad, counts: c, e, o, eSum, oSum, top, level, Q, Q2, F, A,
    name: `${Q.name} ${F.name}`,
    valence, arousal,
    intensity: 0.5 + 0.5 * (c[p] / 12),
    pal1, pal2,
  }
}

export const AURA_KEYS = Object.keys(C.auras)

/* A typical result for one aura key, e.g. "HP-out-img": that quadrant's words answered "Extremely", the rest "Not at all",
   and the two traits pushed fully one way. Used by the #preview page and the tests. */
export function sampleAura(key: string) {
  const [quad, e, o] = key.split('-')
  const E = e === 'out' ? 4 : 0, O = o === 'img' ? 4 : 0
  return computeAura(QUIZ.map((q) => {
    if (q.kind === 'mood') return q.quad === quad ? 4 : 0
    const v = q.axis === 'E' ? E : O
    return q.rev ? 4 - v : v
  }))
}
