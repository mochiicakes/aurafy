import C from '../content.json'
import { auraColours, hexHue } from './color'

export type Item = { kind: 'mood' | 'you'; text: string; lead: string; scale: string[]; quad?: string; axis?: string; rev?: boolean }

export const QUIZ: Item[] = [
  ...C.moodItems.map((m) => ({ kind: 'mood' as const, text: m.word, lead: C.moodIntro, scale: C.moodScale, quad: m.quad })),
  ...C.youItems.map((y) => ({ kind: 'you' as const, text: y.q, lead: C.youIntro, scale: C.youScale, axis: y.axis, rev: y.rev })),
]

export type Aura = ReturnType<typeof computeAura>
/* Per-aura writing: angel number, meaning and message, plus the reveal line, "why" text,
   a reflection question, a next step and the share caption. */
export type AuraText = { num: string; meaning: string; msg: string; reveal: string; why: string; reflect: string; next: string; share: string }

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
  const auras = C.auras as Record<string, AuraText>
  const Q = quads[p], Q2 = quads[s], F = flavors[e + '-' + o], A = auras[`${p}-${e}-${o}`]
  /* Display name: an optional per-aura name from content.json "auraNames" (first word + italic accent word),
     otherwise the mood group name + the style name, e.g. "Veiled Root". */
  const own = (C as { auraNames?: Record<string, { first: string; accent: string }> }).auraNames?.[`${p}-${e}-${o}`]
  const first = own?.first || Q.name, accent = own?.accent || F.name
  const top = rated.filter((r) => r.quad === p && r.v > 0).sort((a, b) => b.v - a.v).slice(0, 2)
  const level = c[p] >= 9 ? 'high' : c[p] >= 5 ? 'mid' : 'low'
  const valence = (c.HP + c.LP - c.HN - c.LN) / 24, arousal = (c.HP + c.HN - c.LP - c.LN) / 24
  const { pal1, pal2 } = auraColours(valence, arousal, eSum, oSum)
  return {
    key: `${p}-${e}-${o}`, fk: `${e}-${o}`, p, s, mapQuad, counts: c, e, o, eSum, oSum, top, level, Q, Q2, F, A,
    first, accent, name: `${first} ${accent}`,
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

/* Bridging lines between today's mood and the usual style, keyed by mood + outgoing/reserved, e.g. "LN-out". */
export const comboKey = (a: Pick<Aura, 'p' | 'e'>) => `${a.p}-${a.e}`

/* Plain word for a mood group or style part, e.g. HP -> "Upbeat" (content.json "resultWords"). */
export const word = (k: string) => (C.resultWords as Record<string, string>)[k] ?? k
const listWords = (ks: string[]) => { const w = ks.map(word); return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0] }

/* Lines explaining how the mood result was decided, so a tie or a close call is never hidden:
   - none: no feeling word rated above "Not at all";
   - tieMap / tie: two or more groups share the top score (the map tap, or else the fixed order, chose);
   - close: the top two groups are 1 point apart and the second scored above zero;
   - mixed (added to the above): at least two groups scored, and all four are within 2 points of each other. */
export function moodLines(a: Pick<Aura, 'p' | 's' | 'counts' | 'mapQuad'>): string[] {
  const L = C.moodLines as Record<string, string>, c = a.counts, top = c[a.p]
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
  const out: string[] = []
  const tied = ['HP', 'LP', 'HN', 'LN'].filter((q) => c[q] === top)
  if (top === 0) out.push(fill(L.none, { chosen: word(a.p) }))
  else if (tied.length > 1) out.push(fill(a.mapQuad && tied.includes(a.mapQuad) ? L.tieMap : L.tie, { tied: listWords(tied), score: top, chosen: word(a.p) }))
  else if (c[a.s] > 0 && top - c[a.s] === 1) out.push(fill(L.close, { chosen: word(a.p), score: top, second: word(a.s), score2: c[a.s] }))
  const vals = Object.values(c)
  if (vals.filter((v) => v > 0).length >= 2 && Math.max(...vals) - Math.min(...vals) <= 2) out.push(L.mixed)
  return out
}

/* Bridging lines for a reading: the mood + style bridge if one is written for this pair (e.g. "LN-out"),
   then "nearMiddleBoth" when both trait scores are 13 to 17, the band that adds "another day could differ". */
export function comboLines(a: Pick<Aura, 'p' | 'e' | 'eSum' | 'oSum'>): string[] {
  const combos = C.combos as Record<string, string>
  const out: string[] = []
  const bridge = combos[comboKey(a)]
  if (bridge) out.push(bridge)
  const near = (n: number) => n >= 13 && n <= 17
  if (near(a.eSum) && near(a.oSum) && combos.nearMiddleBoth) out.push(combos.nearMiddleBoth)
  return out
}

type ColourWord = { name: string; from: number; to: number; meaning: string }
/* The colour family a hue falls in, from content.json "colourWords" (red wraps round 0). */
export function colourFamily(hex: string): ColourWord {
  const h = hexHue(hex), words = Object.values(C.colourWords as Record<string, ColourWord>)
  return words.find((w) => (w.from > w.to ? h >= w.from || h < w.to : h >= w.from && h < w.to)) ?? words[0]
}

/* One line naming the colours actually on this person's card, so the words always match the picture:
   main = mood colour (pal1[0]), second = set moved by outgoing score (pal2[0]), accent = imagination accent (pal2[2]). */
export function colourLine(a: Pick<Aura, 'pal1' | 'pal2'>): string {
  const main = colourFamily(a.pal1[0]), second = colourFamily(a.pal2[0]), accent = colourFamily(a.pal2[2])
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)
  /* A colour name that opens a sentence is capitalised ("Teal reflects..."). */
  const fill = (s: string) => s.replace(/(^|[.!?]\s+)\{(second|accent)\}/g, (_, p, k) => p + cap(k === 'second' ? second.name : accent.name))
    .replace('{main}', main.name).replace('{second}', second.name).replace('{accent}', accent.name).replace('{meaning}', main.meaning)
  return second.name === main.name || second.name === accent.name ? fill(C.colourLineShort) : fill(C.colourLine)
}

