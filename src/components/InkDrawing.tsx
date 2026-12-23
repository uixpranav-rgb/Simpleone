import { useEffect, useRef, useState } from 'react'
import strokes from './hero-strokes.json'

const W = 1549, H = 825 // the picture's own size, which the strokes are measured in
const FIGURE = 2600, PAUSE = 140, FLOURISH = 850 // ms

/** The strokes cut into short straight bits; `at` is how far the pen has travelled at the end of each. */
let total = 0
const bits = strokes.flatMap((s, n) => {
  const out: { x: number; y: number; dx: number; dy: number; w: number; len: number; at: number; last: boolean }[] = []
  for (let i = 3; i < s.length; i += 3) {
    const x = s[i - 3], y = s[i - 2], dx = s[i] - x, dy = s[i + 1] - y, len = Math.hypot(dx, dy) || 0.01
    out.push({ x, y, dx, dy, w: Math.max(s[i - 1], s[i + 2]), len, at: (total += len), last: n === strokes.length - 1 })
  }
  return out
})
const figure = bits.findLast((b) => !b.last)!.at // the ground line is drawn after this, as the flourish under a signature

/** The hero drawing, written onto the page like a signature when it opens: a pen follows the drawing's own lines and uncovers
 *  the picture under it, then the picture itself takes over. The strokes come from scripts/trace-hero.py. */
export default function InkDrawing({ onClick }: { onClick: () => void }) {
  const img = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const [drawn, setDrawn] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const view = canvas.current, out = view?.getContext('2d'), mask = document.createElement('canvas'), ctx = mask.getContext('2d')
    if (!view || !out || !ctx) return
    // at the size it is shown, so the lines look the same as the picture that replaces them
    mask.width = view.width = Math.round(view.clientWidth * Math.min(devicePixelRatio, 2))
    mask.height = view.height = Math.round(view.width * H / W)
    ctx.scale(view.width / W, view.height / H)
    ctx.lineCap = 'round'
    out.imageSmoothingQuality = 'high'
    let raf = 0, start = 0, next = 0, from = 0, stopped = false // next: the bit being drawn; from: how much of it is done
    const frame = (now: number) => {
      start ||= now
      const t = now - start, a = Math.min(1, t / FIGURE), b = Math.min(1, Math.max(0, (t - FIGURE - PAUSE) / FLOURISH))
      const pen = figure * (0.5 - Math.cos(a * Math.PI) / 2) + (total - figure) * (1 - (1 - b) ** 2.2)
      while (next < bits.length) {
        const s = bits[next], to = Math.min(1, 1 - (s.at - pen) / s.len)
        if (to <= from) break
        ctx.lineWidth = s.w
        ctx.beginPath()
        ctx.moveTo(s.x + s.dx * from, s.y + s.dy * from)
        ctx.lineTo(s.x + s.dx * to, s.y + s.dy * to)
        ctx.stroke()
        if (to < 1) { from = to; break }
        next++; from = 0
      }
      out.globalCompositeOperation = 'copy'
      out.drawImage(img.current!, 0, 0, view.width, view.height)
      out.globalCompositeOperation = 'destination-in' // keep only what the pen has passed over
      out.drawImage(mask, 0, 0)
      if (b < 1) raf = requestAnimationFrame(frame)
      else setDrawn(true)
    }
    img.current!.decode().then(() => {
      if (!stopped) raf = requestAnimationFrame(frame)
    }).catch(() => { if (!stopped) setDrawn(true) })
    return () => { stopped = true; cancelAnimationFrame(raf) }
  }, [])
  return (
    <div className="hero__ink" onClick={onClick}>
      <img ref={img} src="/hero/think.webp" alt="" width={W} height={H} fetchPriority="high" style={drawn ? undefined : { opacity: 0 }} />
      {!drawn && <canvas ref={canvas} aria-hidden="true" />}
    </div>
  )
}
