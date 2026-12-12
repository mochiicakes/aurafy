import { describe, expect, it } from 'vitest'
import C from '../content.json'
import { QUIZ, AURA_KEYS, colourFamily, computeAura, type Aura } from './score'
import { buildReading, nearMiddle, traitBand } from './reading'
import { QUIZ as Q2 } from './score'

/* Accuracy checks: the result follows the scoring rules for every possible mood total, and every line of
   the reading agrees with the person's own scores. */

const QUADS = ['HP', 'LP', 'HN', 'LN'] as const // also the fixed tie-break order
const moodIdx = (q: string) => QUIZ.map((x, i) => (x.quad === q ? i : -1)).filter((i) => i >= 0)
const youIdx = (axis: 'E' | 'O') => QUIZ.map((x, i) => (x.axis === axis ? i : -1)).filter((i) => i >= 0)

/* Spread a total of 0 to 12 over a group's three words (each 0 to 4). */
const spread = (t: number) => [Math.min(4, t), Math.min(4, Math.max(0, t - 4)), Math.max(0, t - 8)]

/* Answers that give a chosen trait sum (5 to 25): each item scores 1 to 5 after reversing. */
function traitAnswers(a: number[], axis: 'E' | 'O', sum: number) {
  let left = sum - 5
  for (const i of youIdx(axis)) { const s = Math.min(4, left); left -= s; a[i] = QUIZ[i].rev ? 4 - s : s }
}

/* A small seeded random generator so failures can be reproduced. */
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 } }

describe('scoring rules hold for every mood total', () => {
  it('picks the highest group, breaks ties by map tap then fixed order, and ranks the undertone second', () => {
    let checked = 0
    for (let hp = 0; hp <= 12; hp++) for (let lp = 0; lp <= 12; lp++) for (let hn = 0; hn <= 12; hn++) for (let ln = 0; ln <= 12; ln++) {
      const totals: Record<string, number> = { HP: hp, LP: lp, HN: hn, LN: ln }
      const a: number[] = QUIZ.map(() => 2)
      for (const q of QUADS) moodIdx(q).forEach((i, k) => { a[i] = spread(totals[q])[k] })
      for (const tap of [undefined, ...QUADS]) {
        const r = computeAura(a, tap)
        const max = Math.max(hp, lp, hn, ln)
        const tied = QUADS.filter((q) => totals[q] === max)
        const want = tap && tied.includes(tap) ? tap : tied[0]
        if (r.p !== want) throw new Error(`totals ${JSON.stringify(totals)} tap ${tap}: got ${r.p}, want ${want}`)
        const rest = QUADS.filter((q) => q !== r.p)
        const second = Math.max(...rest.map((q) => totals[q]))
        if (totals[r.s] !== second) throw new Error(`undertone ${r.s} is not a second-highest group for ${JSON.stringify(totals)}`)
        const lvl = max >= 9 ? 'high' : max >= 5 ? 'mid' : 'low'
        if (r.level !== lvl) throw new Error(`level ${r.level} for top ${max}`)
        checked++
      }
    }
    expect(checked).toBe(13 ** 4 * 5)
  })

  it('splits both traits at 15: 15 or less is reserved/practical, 16 or more is outgoing/imaginative', () => {
    for (let e = 5; e <= 25; e++) for (let o = 5; o <= 25; o++) {
      const a: number[] = QUIZ.map(() => 0); a[moodIdx('HP')[0]] = 4
      traitAnswers(a, 'E', e); traitAnswers(a, 'O', o)
      const r = computeAura(a)
      expect([r.eSum, r.oSum]).toEqual([e, o])
      expect(r.e).toBe(e >= 16 ? 'out' : 'in')
      expect(r.o).toBe(o >= 16 ? 'img' : 'gnd')
      expect(r.key).toBe(`HP-${r.e}-${r.o}`)
    }
  })
})

describe('every line of the reading matches the person', () => {
  const people: Aura[] = []
  const next = rng(20261213)
  for (let n = 0; n < 20000; n++) {
    // mix of fully random people and "mostly one group" people, so ties, close calls and clear leads all occur
    const lean = QUADS[Math.floor(next() * 4)], style = next()
    const a = QUIZ.map((q) => (q.kind === 'mood' && style < 0.5 ? (q.quad === lean ? 2 + Math.floor(next() * 3) : Math.floor(next() * 2)) : Math.floor(next() * 5)))
    people.push(computeAura(a, QUADS[Math.floor(next() * 4)]))
  }
  const all = people.map((p) => ({ p, r: buildReading(p) }))

  it('fills every placeholder (no {braces}, undefined or NaN)', () => {
    for (const { r } of all) for (const line of [r.top, r.now, r.map, r.level, r.under, r.e, r.o, ...r.why])
      expect(line).not.toMatch(/\{|\}|undefined|NaN/)
  })

  it('"You rated ... highest" lists only words from the leading group, rated above zero, highest first', () => {
    for (const { p } of all) {
      for (const t of p.top) { expect(t.quad).toBe(p.p); expect(t.v).toBeGreaterThan(0) }
      expect(p.top.map((t) => t.v)).toEqual([...p.top.map((t) => t.v)].sort((x, y) => y - x))
    }
  })

  it('mentions an undertone only when the second group scored above zero', () => {
    for (const { p, r } of all) expect(r.under === '').toBe(p.counts[p.s] === 0)
  })

  it('uses the trait band and "near the middle" note that match each score', () => {
    const T = C.traits as unknown as Record<'E' | 'O', Record<string, string>> & { near: string }
    for (const { p, r } of all) {
      expect(r.e.startsWith(T.E[traitBand(p.eSum)].split('{score}')[0])).toBe(true)
      expect(r.e).toContain(` ${p.eSum} out of 25`)
      expect(r.e.includes(T.near)).toBe(nearMiddle(p.eSum))
      expect(r.o).toContain(` ${p.oSum} out of 25`)
      expect(r.o.includes(T.near)).toBe(nearMiddle(p.oSum))
    }
  })

  it('names the colour actually used as the main colour on the card', () => {
    for (const { p, r } of all) expect(r.why.some((l) => l.includes(`Your main colour is ${colourFamily(p.pal1[0]).name}`))).toBe(true)
  })

  it('uses the map line that matches where the person tapped', () => {
    const quads = C.quads as Record<string, { corner: string }>
    for (const { p, r } of all) {
      if (p.mapQuad === p.p) expect(r.map.startsWith(C.mapLines.match.split('{')[0])).toBe(true)
      else expect(r.map).toContain(quads[p.mapQuad!].corner)
    }
  })

  it('only uses the strong mood text for a clear, high-intensity lead', () => {
    const quads = C.quads as Record<string, { now: string; nowSoft: string }>
    for (const { p, r } of all) {
      if (p.counts[p.p] === 0) expect(r.now).toBe(C.copy.nowNone)
      else if (r.now === quads[p.p].now) expect(p.level).toBe('high')
      else expect(r.now).toBe(quads[p.p].nowSoft)
    }
  })

  it('never shows an intensity line for a tie', () => {
    for (const { p, r } of all) if (p.counts[p.p] === p.counts[p.s]) expect(r.level).toBe('')
  })

  it('covers all 16 auras in the simulated group', () => {
    expect(new Set(people.map((p) => p.key)).size).toBe(16)
  })
})

describe('aura writing is consistent with each result', () => {
  const auras = C.auras as Record<string, Record<string, string>>
  it('each "why" line names its own angel number, and numbers are unique', () => {
    for (const k of AURA_KEYS) expect(auras[k].why, k).toContain(auras[k].num)
    expect(new Set(AURA_KEYS.map((k) => auras[k].num)).size).toBe(16)
  })
  it('gives an honest, neutral reading when no feeling was rated', () => {
    const r = buildReading(computeAura(Q2.map((q) => (q.kind === 'mood' ? 0 : 2)), 'LN'))
    expect(r.now).toBe(C.copy.nowNone)
    expect([r.level, r.under]).toEqual(['', ''])
    expect(r.why.join(' ')).not.toContain((C.auras as Record<string, { why: string }>)['LN-in-gnd'].why)
  })
})
