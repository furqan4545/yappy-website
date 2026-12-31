import { useEffect, useRef, useState } from 'react'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function useStill() {
  const [still, set] = useState(false)
  useEffect(() => { const q = matchMedia('(prefers-reduced-motion: reduce)'); const f = () => set(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return still
}

/* ---------- the toy says hi: one short wave, then it stands still ---------- */
export const HI = 2000
export type Pose = { ratio: number; frames: number; rest: number; arm: { x: number; y: number; w: number; h: number } }
/** One whole picture, and the waving arm in small ones. Everything is drawn on one canvas, so there are no seams. Calls `tick` while it moves. `turn`: every new number is one more wave, 0 is none. */
export function Waving({ name, pose, alt, turn, still, first, sizes, tick }: { name: string; pose: Pose; alt: string; turn: number; still: boolean; first?: boolean; sizes: string; tick?: (t: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), img = useRef<HTMLImageElement>(null), done = useRef(0), [drawn, setDrawn] = useState(false)
  useEffect(() => {
    if (!turn || still || done.current === turn) return
    let raf = 0, off = false; const small = innerWidth < 760 ? '-s' : '', whole = new Image(), arms = new Image()
    whole.src = `/toy/${name}${small}.webp`; arms.src = `/toy/${name}-arm${small}.webp`
    void Promise.all([whole.decode(), arms.decode()]).then(() => {
      if (off) return
      const c = canvas.current!, g = c.getContext('2d')!, W = (c.width = whole.naturalWidth), H = (c.height = whole.naturalHeight), w = arms.naturalWidth / pose.frames, h = arms.naturalHeight, x = Math.round(pose.arm.x * W), y = Math.round(pose.arm.y * H); let shown = -1
      const draw = (n: number) => { if (n === shown) return; shown = n; g.clearRect(x, y, w, h); g.drawImage(arms, n * w, 0, w, h, x, y, w, h) }
      g.drawImage(whole, 0, 0); draw(pose.rest); setDrawn(true)
      const start = performance.now() + 350, rest = pose.rest / (pose.frames - 1)
      const step = (now: number) => {
        const k = clamp((now - start) / HI); tick?.(now - start)
        // Three swings that grow out of the resting arm and settle back into it.
        const much = Math.sin(Math.PI * k) ** .6; draw(Math.round(clamp(rest + much * (.5 - rest + .5 * Math.sin(k * Math.PI * 6))) * (pose.frames - 1)))
        if (k < 1) raf = requestAnimationFrame(step); else done.current = turn
      }
      raf = requestAnimationFrame(step)
    }).catch(() => {})
    return () => { off = true; cancelAnimationFrame(raf) }
  }, [turn, still, name, pose, tick])
  return <>
    <img ref={img} src={`/toy/${name}.webp`} srcSet={`/toy/${name}-s.webp 860w, /toy/${name}.webp 1560w`} sizes={sizes} alt={alt} fetchPriority={first ? 'high' : undefined} loading={first ? undefined : 'lazy'} style={{ opacity: drawn ? 0 : 1 }} />
    <canvas ref={canvas} aria-hidden style={{ opacity: drawn ? 1 : 0 }} />
  </>
}

/** Rings of sound around the toy. They stand still until `level` says how loud somebody talks (0 to 1). */
export function Rings({ level, still }: { level?: () => number; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvas.current!, g = c.getContext('2d')!; let raf = 0, way = .02, loud = 0, last = performance.now()
    const paint = () => {
      const r = Math.min(devicePixelRatio, 2), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
      const x = w / 2, y = h * .44, far = Math.hypot(w, h) * .72; g.clearRect(0, 0, w, h)
      for (let i = 0; i < 9; i++) {
        const k = (way + i / 9) % 1, q0 = far * (.14 + k * .86), a = Math.sin(Math.PI * k); if (a < .02) continue
        g.beginPath(); for (let q = 0; q <= 120; q++) { const t = (q / 120) * Math.PI * 2, wob = (Math.sin(t * 9 + i * 1.7 + way * 12) + Math.sin(t * 14 - way * 9 + i)) * q0 * .012 * (.25 + loud); const px = x + Math.cos(t) * (q0 + wob), py = y + Math.sin(t) * (q0 + wob); if (q) g.lineTo(px, py); else g.moveTo(px, py) }
        g.lineWidth = (4 + 10 * (1 - k) + 14 * loud * (1 - k)) * r * .62; g.strokeStyle = `rgba(255,255,255,${(a * (.5 + .35 * loud)).toFixed(3)})`; g.stroke()
      }
    }
    const step = (now: number) => { const dt = Math.min(.05, (now - last) / 1000), l = level!(); last = now; loud += (l - loud) * (l > loud ? .35 : .08); if (!still) way += dt * loud * .55; paint(); raf = requestAnimationFrame(step) }
    paint(); const size = new ResizeObserver(paint); size.observe(c); if (level) raf = requestAnimationFrame(step)
    return () => { size.disconnect(); cancelAnimationFrame(raf) }
  }, [level, still])
  return <canvas ref={canvas} className="rings" aria-hidden />
}
