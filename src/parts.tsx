import { createContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import type { PlayIcon } from '@hugeicons/core-free-icons'
import { FILMS } from './facts'

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function useNarrow() {
  const [narrow, set] = useState(false)
  useEffect(() => { const q = matchMedia('(max-width: 760px)'); const f = () => set(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return narrow
}
/** Only for resting what nobody can see. Nothing on this page may start, stop or move because somebody scrolls. */
export function useSeen<T extends Element>(ref: RefObject<T | null>, margin = '0px') {
  const [seen, set] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin: margin }); if (ref.current) o.observe(ref.current); return () => o.disconnect() }, [ref, margin])
  return seen
}

/** Films rest while the big player is open. */
export const Stage = createContext({ moving: true, open: (_: string) => {} })

export function Film({ id, playing, muted = true, videoRef, className }: { id: string; playing: boolean; muted?: boolean; videoRef?: RefObject<HTMLVideoElement | null>; className?: string }) {
  const own = useRef<HTMLVideoElement>(null); const ref = videoRef ?? own; const near = useSeen(ref, '400px'); const [ready, setReady] = useState(false)
  useEffect(() => { if (near) setReady(true) }, [near])
  useEffect(() => { const v = ref.current; if (!v || !ready) return; if (playing) void v.play().catch(() => {}); else v.pause() }, [playing, ready, id, ref])
  useEffect(() => { if (ref.current) ref.current.muted = muted }, [muted, ref])
  return <video ref={ref} className={className} src={ready ? `/films/${id}-s.mp4` : undefined} poster={`/films/${id}.webp`} muted loop playsInline preload="metadata" aria-label={`${FILMS[id].look} video made from the voice note “${FILMS[id].said}”`} />
}

export function Phone({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`phone ${className}`} style={style}><div className="phone-screen">{children}</div></div>
}
export const Icon = ({ of }: { of: typeof PlayIcon }) => <HugeiconsIcon icon={of} strokeWidth={2} />
