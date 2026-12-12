import { AnimatePresence, motion } from 'motion/react'
import C from '../content.json'
import { QUIZ } from '../lib/score'
import Dial from '../parts/Dial'
import { Screen, copy } from '../ui'

export function Quiz({ name, idx, answers, tone, onPick }: { name: string; idx: number; answers: (number | undefined)[]; tone: string; onPick: (v: number) => void }) {
  const q = QUIZ[idx]
  const quads = C.quads as Record<string, { pal: string[] }>
  return (
    <Screen id="quiz">
      <div className="mt-9 flex items-baseline justify-between"><span className="sr-only" aria-live="polite">Question {idx + 1} of {QUIZ.length}</span><span aria-hidden className="font-display text-[30px] leading-none">{q.kind === 'mood' ? copy.partMood : copy.partYou}</span>{name && <span aria-hidden className="font-mono text-[13px] text-muted">{name}</span>}</div>
      <div className="mt-3.5 h-px bg-line"><motion.i className="block h-full origin-left bg-ink" animate={{ scaleX: (idx + 1) / QUIZ.length }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }} /></div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={idx} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <p className="label mt-9 !text-ink">{q.lead}</p>
          <h2 className={`h2 !mb-10 !mt-4 ${q.kind === 'you' ? 'min-h-[3em]' : ''}`}>{q.text}</h2>
          <Dial autoFocus value={answers[idx] ?? null} scale={q.scale} tone={q.quad ? quads[q.quad].pal[0] : tone} hint={copy.dialHint} label={`${q.lead} ${q.text}`} onCommit={onPick} />
        </motion.div>
      </AnimatePresence>
    </Screen>
  )
}
