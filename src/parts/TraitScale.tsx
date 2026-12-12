/* A personality score as a scale instead of a sentence: low end on the left, high end on the right, a tick at the
   middle (15, where the result flips) and a marker at the person's score (5 to 25). The full sentence is kept for
   screen readers. */
export default function TraitScale({ low, high, score, text, note }: { low: string; high: string; score: number; text: string; note?: string }) {
  const at = ((score - 5) / 20) * 100
  return (
    <div className="mb-4">
      <p className="sr-only">{text}</p>
      <div aria-hidden>
        <div className="flex justify-between text-[14px]"><span>{low}</span><span>{high}</span></div>
        <div className="relative mt-2 h-4">
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink opacity-50" />
          <div className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-ink opacity-50" />
          <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: `${at}%` }} />
        </div>
        <p className="mt-1 text-right font-mono text-[12px] text-muted">{score} of 25</p>
      </div>
      {note && <p className="small mt-1">{note}</p>}
    </div>
  )
}
