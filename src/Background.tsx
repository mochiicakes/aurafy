import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion/react'
import GrainientRaw from './parts/Grainient'
import { hslHex, stepPalette } from './lib/color'
const Grainient = GrainientRaw as any

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/* Background colours for a screen. Vivid, and different every visit (see lib/color.ts). */
export const palette = (step: number) => stepPalette(step)

const mix = (a: string, b: string, k = 0.5) => toHex(toRgb(a).map((v, i) => v + (toRgb(b)[i] - v) * k))
/* Light: a smooth ramp through the four colours.
   Dark: mostly true black, with one glowing band of two neighbouring colours (they sit about 50 degrees apart on the
   wheel). Blending colours from opposite sides of the wheel is what turned grey and muddy, so dark mode never does it. */
const hueOf = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  if (!d) return 0
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}
/* The dark tone a colour fades into. Cool colours keep their own hue; warm ones (orange, yellow, lime) would turn
   brown or olive, so they fade into deep navy instead, like amber light on a night sky. */
const shadow = (hex: string) => { const h = hueOf(hex); return h > 15 && h < 95 ? '#0b1634' : hslHex(h, 78, 13) }
const ramp = (c: string[], dark: boolean) => dark
  ? ['#000000', '#000000', '#000000', shadow(c[0]), c[0], mix(c[1], '#ffffff', 0.22), shadow(c[1]), '#000000']
  : [c[0], mix(c[0], c[1]), c[1], mix(c[1], c[2]), c[2], mix(c[2], c[3]), c[3], mix(c[3], c[0])]

/* Every visit gets its own random layout: two overlapping layers with their own angle, scale, seed and colour order. */
const rnd = (a: number, z: number) => a + Math.random() * (z - a)
const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
const makeLayer = () => ({ angle: rnd(0, 360), scale: rnd(0.32, 0.55), variation: rnd(1, 40), flow: rnd(2.5, 3), speed: rnd(0.25, 0.5), order: shuffle([0, 1, 2, 3]) })

function Layer({ colors, dark, reduce, cfg, style, flip }: any) {
  /* Dark mode uses the first two (neighbouring) colours only; the second layer takes them in the other order. */
  const target: string[] = dark ? ramp(flip ? [colors[1], colors[0]] : [colors[0], colors[1]], true) : ramp(cfg.order.map((i: number) => colors[i]), false)
  /* The tween writes into a ref that the shader reads every frame, so React does not re-render 60 times a second. */
  const live = useRef<string[]>(target)
  if (reduce) live.current = target
  useEffect(() => {
    if (reduce) return
    const from = live.current.map(toRgb), to = target.map(toRgb)
    const ctl = animate(0, 1, { duration: 2.2, ease: 'easeInOut', onUpdate: (t) => { live.current = to.map((c, i) => toHex(c.map((v, j) => from[i][j] + (v - from[i][j]) * t))) } })
    return () => ctl.stop()
  }, [colors.join(''), dark])
  return (
    <div className="absolute inset-0" style={style}>
      <Grainient colors={live.current} colorSource={live} type="linear" angle={cfg.angle} bands={1} speed={reduce ? 0 : cfg.speed} flow={cfg.flow} scale={cfg.scale} softness={1} silk={0}
        variation={cfg.variation} grainAmount={0} dpr={0.5} interactive={false} clickSwirl={false} intro={false} saturation={1.35} />
    </div>
  )
}

/* Fine film grain, made once at runtime and laid over everything. */
function useGrain() {
  const [url] = useState(() => {
    const c = document.createElement('canvas'); c.width = c.height = 160
    const x = c.getContext('2d')!, d = x.createImageData(160, 160)
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png')
  })
  return url
}

export default function Background({ colors, dark }: { colors: string[]; dark: boolean }) {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [a] = useState(makeLayer), [b] = useState(makeLayer)
  const grain = useGrain()
  /* The second layer's blend mode cannot animate, so on a theme switch it fades out, swaps, then fades back in. */
  const [blend, setBlend] = useState<'screen' | 'soft-light'>(dark ? 'screen' : 'soft-light')
  useEffect(() => { const want = dark ? 'screen' : 'soft-light'; if (want === blend) return; const t = setTimeout(() => setBlend(want), reduce ? 0 : 800); return () => clearTimeout(t) }, [dark])
  return (
    <div aria-hidden className="bg-root fixed inset-0 z-0 overflow-hidden" style={{ background: '#000' }}>
      {/* the two layers are softened with a blur and scaled up a little so the blurred edge never shows */}
      <div className="absolute inset-0" style={{ filter: 'blur(22px)', transform: 'scale(1.18)' }}>
        <Layer colors={colors} dark={dark} reduce={reduce} cfg={a} style={{ background: dark ? '#000' : colors[0], transition: 'background-color 1.6s ease-in-out' }} />
        <Layer colors={colors} dark={dark} reduce={reduce} cfg={b} flip style={{ opacity: blend === (dark ? 'screen' : 'soft-light') ? (dark ? 0.32 : 0.6) : 0, mixBlendMode: blend, transition: 'opacity 0.7s ease-in' }} />
      </div>
      {/* a soft veil behind the reading area keeps text readable while the edges stay vivid */}
      {/* both veils stay mounted and cross-fade, so switching light/dark is gradual */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.44), rgba(255,255,255,0.52) 22%, rgba(255,255,255,0.52) 78%, rgba(255,255,255,0.44))', opacity: dark ? 0 : 1, transition: 'opacity 1.6s ease-in-out' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.52), rgba(0,0,0,0.6) 22%, rgba(0,0,0,0.6) 78%, rgba(0,0,0,0.52))', opacity: dark ? 1 : 0, transition: 'opacity 1.6s ease-in-out' }} />
      <div className="absolute inset-0" style={{ backgroundImage: `url(${grain})`, backgroundSize: '160px', mixBlendMode: dark ? 'soft-light' : 'overlay', opacity: dark ? 0.1 : 0.16 }} />
    </div>
  )
}
