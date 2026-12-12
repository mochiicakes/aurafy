import { useEffect, useRef, useState } from 'react'
import { Btn, Screen, copy, em } from '../ui'

/* Camera or upload. The photo only fills the portrait; the reading is already decided, so it can be skipped. */
export function PhotoStep({ onPhoto, onSkip, title }: { onPhoto: (c: HTMLCanvasElement) => void; onSkip: () => void; title: string }) {
  const video = useRef<HTMLVideoElement>(null), file = useRef<HTMLInputElement>(null), stream = useRef<MediaStream | null>(null)
  const [live, setLive] = useState(false), [err, setErr] = useState('')
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  useEffect(() => stop, [])
  const open = async () => {
    setErr('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false })
      stream.current = s; setLive(true)
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; video.current.play() } })
    } catch { setErr(copy.photoDenied) }
  }
  const shoot = () => {
    const v = video.current!; const w = v.videoWidth, h = v.videoHeight
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d')!; x.translate(w, 0); x.scale(-1, 1); x.drawImage(v, 0, 0, w, h)
    stop(); onPhoto(c)
  }
  const upload = async (f?: File) => {
    if (!f) return
    try {
      const bmp = await createImageBitmap(f); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); onPhoto(c)
    } catch { setErr('That file could not be read. Try a JPG or PNG.') }
  }
  return (
    <Screen id="photo">
      <h2 className="h2" tabIndex={-1}>{em(title)}</h2>
      <p className="mt-3.5 text-muted">{copy.photoText}</p>
      {live && <div className="relative mt-5 aspect-[4/5] overflow-hidden bg-[#0d0f0e]"><video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" /><div className="pointer-events-none absolute inset-[12%_18%_18%] rounded-[50%_50%_46%_46%] border border-dashed border-white/70" /></div>}
      <div role="alert" className="mt-2.5 min-h-5 text-sm text-[#b3361f] dark:text-[#ff9e8a]">{err}</div>
      <div className="mt-4 grid gap-2.5">
        {!live ? <Btn onClick={open}>{copy.photoCamera}</Btn> : <Btn onClick={shoot}>{copy.photoCapture}</Btn>}
        <button type="button" className="link self-center" onClick={() => file.current?.click()}>{copy.photoUpload}</button>
        <button type="button" className="link self-center" onClick={() => { stop(); onSkip() }}>{copy.photoSkip}</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} />
      </div>
    </Screen>
  )
}
