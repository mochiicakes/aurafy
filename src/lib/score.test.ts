import { describe, expect, it } from 'vitest'
import C from '../content.json'
import { AURA_KEYS, QUIZ, colourFamily, colourLine, comboKey, comboLines, computeAura, moodLines, sampleAura } from './score'
import { auraColours, hslHex, moodHue } from './color'
import { personal } from '../ui'

/* Build an answer list: mood words by quadrant, personality items by axis (answer as given, before reverse scoring). */
function answers(mood: Partial<Record<'HP' | 'HN' | 'LP' | 'LN', number>>, you: { E?: number; O?: number } = {}) {
  return QUIZ.map((q) => (q.kind === 'mood' ? mood[q.quad as 'HP'] ?? 0 : you[q.axis as 'E'] ?? 2))
}
const HEX = /^#[0-9a-f]{6}$/

describe('computeAura', () => {
  it('has 22 questions: 12 mood words, then 10 statements', () => {
    expect(QUIZ).toHaveLength(22)
    expect(QUIZ.slice(0, 12).every((q) => q.kind === 'mood')).toBe(true)
    expect(QUIZ.slice(12).every((q) => q.kind === 'you')).toBe(true)
  })

  it('picks the quadrant with the highest total as the main one', () => {
    for (const quad of ['HP', 'HN', 'LP', 'LN'] as const) expect(computeAura(answers({ [quad]: 4 })).p).toBe(quad)
  })

  it('uses the second highest as the undertone', () => {
    const a = computeAura(answers({ LN: 4, HN: 2, HP: 1 }))
    expect([a.p, a.s]).toEqual(['LN', 'HN'])
  })

  it('breaks ties with the mood-map tap, then in the order HP, LP, HN, LN', () => {
    const tie = answers({ HP: 3, LN: 3 })
    expect(computeAura(tie, 'LN').p).toBe('LN')
    expect(computeAura(tie).p).toBe('HP')
    expect(computeAura(answers({})).p).toBe('HP')
    expect(computeAura(answers({ LP: 2, HN: 2 })).p).toBe('LP')
  })

  it('reverse-scores the reversed statements', () => {
    // "Very accurate" (4) on everything: 3 straight E items score 5 each, 2 reversed score 1 each.
    expect(computeAura(answers({}, { E: 4, O: 4 })).eSum).toBe(3 * 5 + 2 * 1)
    expect(computeAura(answers({}, { E: 0, O: 0 })).eSum).toBe(3 * 1 + 2 * 5)
    expect(computeAura(answers({}, { E: 2, O: 2 })).eSum).toBe(15)
  })

  it('splits at 15: exactly 15 is "in"/"gnd", 16 is "out"/"img"', () => {
    const mid = computeAura(answers({}, { E: 2, O: 2 }))
    expect([mid.e, mid.o]).toEqual(['in', 'gnd'])
    const q = answers({}, { E: 2, O: 2 })
    const firstE = QUIZ.findIndex((x) => x.axis === 'E' && !x.rev), firstO = QUIZ.findIndex((x) => x.axis === 'O' && !x.rev)
    q[firstE] = 3; q[firstO] = 3
    const up = computeAura(q)
    expect([up.eSum, up.oSum, up.e, up.o]).toEqual([16, 16, 'out', 'img'])
  })

  it('reaches all 16 auras, each with its own text, number and message', () => {
    const keys = new Set<string>()
    for (const quad of ['HP', 'HN', 'LP', 'LN'] as const)
      for (const E of [0, 4]) for (const O of [0, 4]) {
        // Straight items carry the score, so answer the reversed ones the opposite way.
        const a = QUIZ.map((q) => (q.kind === 'mood' ? (q.quad === quad ? 4 : 0) : q.rev ? 4 - (q.axis === 'E' ? E : O) : q.axis === 'E' ? E : O))
        const r = computeAura(a)
        keys.add(r.key)
        expect(r.A.num).toBeTruthy(); expect(r.A.msg).toBeTruthy(); expect(r.Q.name).toBeTruthy(); expect(r.F.name).toBeTruthy()
      }
    expect(keys.size).toBe(16)
    expect([...keys].sort()).toEqual(Object.keys(C.auras).sort())
  })

  it('sets level and intensity from the main quadrant total', () => {
    expect(computeAura(answers({ HP: 4 })).level).toBe('high')   // 12
    expect(computeAura(answers({ HP: 2 })).level).toBe('mid')    // 6
    expect(computeAura(answers({ HP: 1 })).level).toBe('low')    // 3
    expect(computeAura(answers({ HP: 4 })).intensity).toBe(1)
    expect(computeAura(answers({})).intensity).toBe(0.5)
  })

  it('lists the top two rated words of the main quadrant', () => {
    const a = answers({ HN: 1 })
    a[QUIZ.findIndex((q) => q.text === 'Anxious')] = 4
    a[QUIZ.findIndex((q) => q.text === 'Guilty')] = 3
    expect(computeAura(a).top.map((t) => t.word)).toEqual(['Anxious', 'Guilty'])
  })

  it('treats unanswered items as 0', () => {
    expect(() => computeAura([])).not.toThrow()
    expect(computeAura([]).key).toBe('HP-in-gnd')
  })
})

describe('sampleAura', () => {
  it('gives back the aura it was asked for, for all 16 keys', () => {
    for (const k of AURA_KEYS) expect(sampleAura(k).key).toBe(k)
  })
})

describe('combo lines', () => {
  const combos = C.combos as Record<string, string>
  it('builds the key from mood group and outgoing/reserved', () => {
    expect(comboKey(computeAura(answers({ LN: 4 }, { E: 4 })))).toBe('LN-out')
  })
  it('adds the bridge line when one is written for the pair', () => {
    const a = computeAura(QUIZ.map((q) => (q.kind === 'mood' ? (q.quad === 'LN' ? 4 : 0) : q.axis === 'E' ? (q.rev ? 0 : 4) : 2)))
    expect(comboLines(a)).toContain(combos['LN-out'])
  })
  it('explains ties, close calls, mixed moods and empty ratings', () => {
    const L = C.moodLines as Record<string, string>
    const w = C.resultWords as Record<string, string>
    const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
    // tie decided by the map tap
    expect(moodLines(computeAura(answers({ HP: 2, LN: 2 }), 'LN'))[0]).toBe(fill(L.tieMap, { tied: `${w.HP} and ${w.LN}`, score: 6, chosen: w.LN }))
    // tie decided by the fixed order (tap elsewhere): HP comes first
    expect(moodLines(computeAura(answers({ HP: 2, LN: 2 }), 'HN'))[0]).toBe(fill(L.tie, { tied: `${w.HP} and ${w.LN}`, score: 6, chosen: w.HP }))
    // close call: one point apart
    const a = answers({ HP: 2, LN: 2 }); a[QUIZ.findIndex((q) => q.quad === 'HP')] = 3
    expect(moodLines(computeAura(a))[0]).toBe(fill(L.close, { chosen: w.HP, score: 7, second: w.LN, score2: 6 }))
    // clear lead: nothing to explain
    expect(moodLines(computeAura(answers({ HP: 4, LN: 1 })))).toEqual([])
    // nothing rated
    expect(moodLines(computeAura(answers({})))[0]).toBe(fill(L.none, { chosen: w.HP }))
    // mixed: all groups within 2 points
    expect(moodLines(computeAura(answers({ HP: 1, HN: 1, LP: 1, LN: 1 }), 'HP'))).toContain(L.mixed)
  })

  it('adds the near-middle line only when both traits are 13 to 17', () => {
    expect(comboLines(computeAura(answers({ HP: 3 }, { E: 2, O: 2 })))).toContain(combos.nearMiddleBoth)
    // Fully outgoing (reversed items answered the other way): E = 25, O = 15.
    const outgoing = QUIZ.map((q) => (q.kind === 'mood' ? (q.quad === 'HP' ? 3 : 0) : q.axis === 'E' ? (q.rev ? 0 : 4) : 2))
    expect(computeAura(outgoing).eSum).toBe(25)
    expect(comboLines(computeAura(outgoing))).not.toContain(combos.nearMiddleBoth)
  })
  it('every aura has all its writing filled in', () => {
    for (const k of AURA_KEYS) for (const f of ['num', 'meaning', 'msg', 'reveal', 'why', 'reflect', 'next', 'share'])
      expect((C.auras as Record<string, Record<string, string>>)[k][f], `${k}.${f}`).toBeTruthy()
  })
})

describe('aura names', () => {
  it('falls back to mood group + style name when no per-aura name is set', () => {
    const a = sampleAura('LN-in-gnd')
    const own = (C as { auraNames?: Record<string, { first: string; accent: string }> }).auraNames?.['LN-in-gnd']
    expect(a.name).toBe(own ? `${own.first} ${own.accent}` : `${a.Q.name} ${a.F.name}`)
  })
})

describe('colour line', () => {
  it('names the colour family of the main colour actually on the card', () => {
    for (const k of AURA_KEYS) {
      const a = sampleAura(k)
      expect(colourLine(a)).toContain(`Your main colour, ${colourFamily(a.pal1[0]).name},`)
      expect(colourLine(a).toLowerCase()).toContain(colourFamily(a.pal2[2]).name)
    }
  })
  it('covers the whole colour wheel with no gaps', () => {
    for (let h = 0; h < 360; h++) expect(colourFamily('#' + [0, 0, 0].join('')).name).toBeTruthy()
    const names = new Set<string>()
    for (let h = 0; h < 360; h += 1) names.add(colourFamily(hslHex(h, 90, 55)).name)
    expect(names.size).toBe(10)
  })
})

describe('colours', () => {
  it('gives six valid hex colours for any mood', () => {
    for (let v = -1; v <= 1; v += 0.25) for (let a = -1; a <= 1; a += 0.25) {
      const { pal1, pal2 } = auraColours(v, a, 15, 15)
      for (const c of [...pal1, ...pal2]) expect(c).toMatch(HEX)
    }
  })
  it('changes hue smoothly around the mood circle (no jumps)', () => {
    let prev = moodHue(1, 0)
    for (let deg = 1; deg <= 360; deg++) {
      const h = moodHue(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180))
      const step = Math.min(Math.abs(h - prev), 360 - Math.abs(h - prev))
      expect(step).toBeLessThan(5)
      prev = h
    }
  })
})

describe('nickname tokens', () => {
  it('replaces every occurrence', () => {
    expect(personal('Hi{, name}. {name}, again{, name}.', 'Moki')).toBe('Hi, Moki. Moki, again, Moki.')
    expect(personal('Hi{, name}.', '')).toBe('Hi.')
  })
})
