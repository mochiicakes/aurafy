import C from '../content.json'
import type { Aura } from './score'
import { colourLine, comboLines, moodLines } from './score'

/* Every line of a reading, built from one result. The Details screen renders exactly these strings,
   and the tests check them, so what is tested is what people see. */

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const joinWords = (w: string[]) => (w.length === 2 ? `${w[0]} and ${w[1]}` : w.join(', '))

/* Trait text band: 5 to 11 low, 12 to 18 middle, 19 to 25 high. Scores 13 to 17 also get the "near the middle" line. */
export const traitBand = (n: number) => (n <= 11 ? 'low' : n <= 18 ? 'mid' : 'high')
export const nearMiddle = (n: number) => n >= 13 && n <= 17

/* Situations that change what the reading may honestly say. */
export const isNone = (a: Pick<Aura, 'p' | 'counts'>) => a.counts[a.p] === 0
export const isTied = (a: Pick<Aura, 'p' | 's' | 'counts'>) => a.counts[a.p] === a.counts[a.s]
export const isMixed = (a: Pick<Aura, 'p' | 'counts'>) => { const v = Object.values(a.counts); return v.filter((x) => x > 0).length >= 2 && Math.max(...v) - Math.min(...v) <= 2 }

/* The part of an aura's "why" that explains its number ("In numerology, 444 stands for..."), or the whole text if it has none. */
export const numberLine = (why: string) => { const i = why.indexOf('In numerology'); return i >= 0 ? why.slice(i) : why }

export function buildReading(a: Aura) {
  const quads = C.quads as Record<string, { corner: string; undertone: string; now: string; nowSoft: string }>
  const none = isNone(a), tied = isTied(a)
  const traits = C.traits as unknown as Record<'E' | 'O', Record<string, string>> & { near: string }
  const notes = a.top.map((t) => (C.wordNotes as Record<string, string>)[t.word]).filter(Boolean)
  const trait = (k: 'E' | 'O', n: number) => fill(traits[k][traitBand(n)], { score: n }) + (nearMiddle(n) ? ' ' + traits.near : '')
  return {
    /* "You rated X and Y highest." plus a note for each word; only words rated above "Not at all". */
    top: a.top.length ? `${fill(C.nowLines.top, { words: joinWords(a.top.map((t) => t.word)) })} ${notes.join(' ')}`.trim() : '',
    /* Strong mood text only for a clear, high-intensity lead; a softer version otherwise; neutral if nothing was rated. */
    now: none ? C.copy.nowNone : a.level === 'high' && !isMixed(a) ? quads[a.p].now : quads[a.p].nowSoft,
    map: a.mapQuad ? (a.mapQuad === a.p ? fill(C.mapLines.match, { corner: quads[a.mapQuad].corner }) : fill(C.mapLines.differ, { corner: quads[a.mapQuad].corner, name: quads[a.p].corner })) : '',
    /* No intensity line for a tie or an empty rating: the tie line in "What this entails" explains it instead. */
    level: none || tied ? '' : (C.intensity as Record<string, string>)[a.level],
    /* The undertone line only when the second group actually scored something. */
    under: !none && a.counts[a.s] > 0 ? fill(C.nowLines.under, { undertone: quads[a.s].undertone }) : '',
    e: trait('E', a.eSum),
    o: trait('O', a.oSum),
    /* The aura's "why" describes a mood, so it is left out when no feeling was rated. */
    /* "What this entails" ties things together: how the result was decided, where the colours came from and what the
       number means. The aura's "why" opens by repeating the mood and style shown above, so only its numerology
       sentence is used here. */
    why: [...moodLines(a), colourLine(a), ...(none ? [] : [numberLine(a.A.why)]), ...comboLines(a)],
  }
}
