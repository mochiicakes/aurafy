/* Colour helpers. Aura colours come from the person's answers and can land anywhere on the colour wheel. */

export function hslHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}

const wrap = (h: number) => ((h % 360) + 360) % 360

/* Where each mood corner sits on the hue wheel. Angle is measured on the mood map: pleasant = right, energised = up.
   Between two corners the hue is blended along the shortest way round, so every mood in between gets its own colour. */
const STOPS: ReadonlyArray<readonly [angle: number, hue: number]> = [[45, 48], [135, 345], [225, 255], [315, 170]]

export function moodHue(valence: number, arousal: number): number {
  const a = wrap((Math.atan2(arousal, valence) * 180) / Math.PI)
  for (let i = 0; i < STOPS.length; i++) {
    const [a0, h0] = STOPS[i], [a1, h1] = STOPS[(i + 1) % STOPS.length]
    const span = wrap(a1 - a0), into = wrap(a - a0)
    if (into <= span) {
      const dh = ((h1 - h0 + 540) % 360) - 180
      return wrap(h0 + dh * (into / span))
    }
  }
  return STOPS[0][1]
}

/* Two sets of three vivid colours. The first follows the mood, the second is moved by extraversion, the accent by openness. */
export function auraColours(valence: number, arousal: number, eSum: number, oSum: number): { pal1: string[]; pal2: string[] } {
  const strength = Math.min(1, Math.hypot(valence, arousal))
  const S = 84 + 14 * strength
  const h1 = moodHue(valence, arousal)
  const h2 = h1 + 40 + (eSum - 15) * 5
  const accent = h1 + 180 + (oSum - 15) * 6
  return {
    pal1: [hslHex(h1, S, 54), hslHex(h1 + 26, S, 58), hslHex(h1 - 30, S, 64)],
    pal2: [hslHex(h2, S, 56), hslHex(h2 + 32, S, 52), hslHex(accent, S, 60)],
  }
}

/* Background colours for each screen: a new base hue every visit, then a golden-angle step per screen,
   so a session passes through the whole colour wheel. */
const BASE_HUE = Math.random() * 360
export function stepPalette(step: number): string[] {
  const h = BASE_HUE + step * 137.508
  return [hslHex(h, 96, 54), hslHex(h + 52, 96, 56), hslHex(h + 150, 94, 56), hslHex(h + 215, 96, 54)]
}

/* Hue (0 to 360) of a #rrggbb colour. */
export function hexHue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  if (!d) return 0
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}

