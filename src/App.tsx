import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon, PlayIcon } from '@hugeicons/core-free-icons'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassAccordion, GlassAccordionClose, GlassAccordionContent, GlassAccordionItem, GlassAccordionList, GlassAccordionTrigger } from '@/components/liquid-glass/glass-accordion'
import { CREDITS, FILMS, QUESTIONS, ROW } from './facts'
import TOY from './toy.json'

/* ---------- small helpers ---------- */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k) }
/** 0 before a, 1 from b on. */
const ramp = (v: number, a: number, b: number) => ease((v - a) / (b - a))
const pct = (v: number) => `${(v * 100).toFixed(3)}%`

function useStill() {
  const [still, set] = useState(false)
  useEffect(() => { const q = matchMedia('(prefers-reduced-motion: reduce)'); const f = () => set(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return still
}
function useNarrow() {
  const [narrow, set] = useState(false)
  useEffect(() => { const q = matchMedia('(max-width: 760px)'); const f = () => set(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return narrow
}
function useSeen<T extends Element>(ref: RefObject<T | null>, margin = '0px') {
  const [seen, set] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin: margin }); if (ref.current) o.observe(ref.current); return () => o.disconnect() }, [ref, margin])
  return seen
}

/** Films rest while the big player is open. */
const Stage = createContext({ moving: true, open: (_: string) => {} })

function Film({ id, playing, muted = true, videoRef, className }: { id: string; playing: boolean; muted?: boolean; videoRef?: RefObject<HTMLVideoElement | null>; className?: string }) {
  const own = useRef<HTMLVideoElement>(null); const ref = videoRef ?? own; const near = useSeen(ref, '400px'); const [ready, setReady] = useState(false)
  useEffect(() => { if (near) setReady(true) }, [near])
  useEffect(() => { const v = ref.current; if (!v || !ready) return; if (playing) void v.play().catch(() => {}); else v.pause() }, [playing, ready, id, ref])
  useEffect(() => { if (ref.current) ref.current.muted = muted }, [muted, ref])
  return <video ref={ref} className={className} src={ready ? `/films/${id}-s.mp4` : undefined} poster={`/films/${id}.webp`} muted loop playsInline preload="metadata" aria-label={`${FILMS[id].look} video made from the voice note “${FILMS[id].said}”`} />
}

function Phone({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`phone ${className}`} style={style}><div className="phone-screen">{children}</div></div>
}
const Icon = ({ of }: { of: typeof PlayIcon }) => <HugeiconsIcon icon={of} strokeWidth={2} />

/* ---------- the toy says hi: one short wave, then it stands still ---------- */
const HI = 2000
type Pose = { ratio: number; frames: number; rest: number; arm: { x: number; y: number; w: number; h: number } }
/** One whole picture, and the waving arm in small ones. Everything is drawn on one canvas, so there are no seams. Calls `tick` while it moves. */
function Waving({ name, pose, alt, when, still, first, sizes, tick }: { name: string; pose: Pose; alt: string; when: boolean; still: boolean; first?: boolean; sizes: string; tick?: (t: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), img = useRef<HTMLImageElement>(null), done = useRef(false), [drawn, setDrawn] = useState(false)
  useEffect(() => {
    if (!when || still || done.current) return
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
        if (k < 1) raf = requestAnimationFrame(step); else done.current = true
      }
      raf = requestAnimationFrame(step)
    }).catch(() => {})
    return () => { off = true; cancelAnimationFrame(raf) }
  }, [when, still, name, pose, tick])
  return <>
    <img ref={img} src={`/toy/${name}.webp`} srcSet={`/toy/${name}-s.webp 860w, /toy/${name}.webp 1560w`} sizes={sizes} alt={alt} fetchPriority={first ? 'high' : undefined} loading={first ? undefined : 'lazy'} style={{ opacity: drawn ? 0 : 1 }} />
    <canvas ref={canvas} aria-hidden style={{ opacity: drawn ? 1 : 0 }} />
  </>
}

/* ---------- 1. first screen ---------- */
function Hero() {
  const { moving, open } = useContext(Stage); const still = useStill(); const box = useRef<HTMLDivElement>(null), rings = useRef<HTMLCanvasElement>(null); const seen = useSeen(box)
  // The hi leaves the mouth in soft rings. They come to rest with the arm.
  const paint = useCallback((ms: number) => {
    const c = rings.current; if (!c) return; const r = Math.min(devicePixelRatio, 2), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    const g = c.getContext('2d')!, k0 = clamp(ms / HI), way = HI * (k0 - k0 * k0 / 2) / 5200, loud = Math.sin(Math.PI * k0), x = w / 2, y = h / 2, far = Math.hypot(w, h) * .5; g.clearRect(0, 0, w, h)
    for (let i = 0; i < 13; i++) {
      const k = (way + i / 13) % 1, q0 = far * (.2 + k * .8), a = Math.sin(Math.PI * k); if (a < .02) continue
      g.beginPath(); for (let q = 0; q <= 120; q++) { const t = q / 120 * Math.PI * 2, wob = (Math.sin(t * 9 + i * 1.7 + way * 12) + Math.sin(t * 14 - way * 9 + i)) * q0 * .012 * (.25 + loud); const px = x + Math.cos(t) * (q0 + wob), py = y + Math.sin(t) * (q0 + wob); q ? g.lineTo(px, py) : g.moveTo(px, py) }
      g.lineWidth = (3 + 9 * (1 - k)) * (w / 1700 + .3); g.strokeStyle = `rgba(255,255,255,${(a * .62).toFixed(3)})`; g.stroke()
    }
  }, [])
  const at = useRef(0); const tick = useCallback((ms: number) => { at.current = Math.max(0, ms); paint(at.current) }, [paint])
  useEffect(() => { const f = () => paint(at.current); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [paint])
  const s = TOY.hi.screen
  return (
    <section className="hero" aria-labelledby="h1" ref={box}>
      <canvas ref={rings} className="hero-rings" aria-hidden />
      <div className="hero-toy" style={{ aspectRatio: TOY.hi.ratio }}>
        <div className="hero-screen" style={{ left: pct(s.left), top: pct(s.top), width: pct(s.width), height: pct(s.height) }}><Film id="hotdog" playing={moving && seen && !still} /></div>
        <Waving name="hi" pose={TOY.hi} first when={seen} still={still} tick={tick} sizes="(max-width: 760px) 120vw, 980px" alt="Yappy, a blue fluffy toy, waves and holds a phone that plays a finished video" />
      </div>
      <div className="hero-words wrap">
        <div>
          <p className="kicker">The voice note to video app</p>
          <h1 id="h1">Yap at your phone. Get&nbsp;a&nbsp;video back.</h1>
        </div>
        <div className="hero-act">
          <p>Coming soon to iPhone and Android</p>
          <GlassButton size="xl" material="tinted" className="main" icon={<Icon of={PlayIcon} />} iconPosition="start" onClick={() => open('hotdog')}>Watch a video</GlassButton>
        </div>
      </div>
    </section>
  )
}

/* ---------- 2. real films, with what was said ---------- */
function Films() {
  const { moving, open } = useContext(Stage); const still = useStill(); const row = useRef<HTMLUListElement>(null); const [at, setAt] = useState(0); const seen = useSeen(row, '-15% 0px')
  const cards = () => [...row.current!.children] as HTMLElement[]
  const go = (d: number) => { const r = row.current!, c = cards(), step = c[1].offsetLeft - c[0].offsetLeft; r.scrollTo({ left: (Math.round(r.scrollLeft / step) + d) * step, behavior: still ? 'auto' : 'smooth' }) }
  const scrolled = useCallback(() => { const r = row.current!, c = cards(), x = r.scrollLeft + c[0].offsetLeft; const end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4; let b = 0; c.forEach((e, i) => { if (Math.abs(e.offsetLeft - x) < Math.abs(c[b].offsetLeft - x)) b = i }); setAt(end ? c.length - 1 : b) }, [])
  return (
    <section className="films" id="videos" aria-labelledby="videos-h">
      <div className="wrap head"><h2 id="videos-h">From voice note to&nbsp;this.</h2></div>
      <ul className="row" ref={row} onScroll={scrolled} tabIndex={0} aria-label="Videos made from voice notes">
        {ROW.map((id, i) => (
          <li key={id}>
            <p className="said">“{FILMS[id].said.replace(/“|”/g, (q) => (q === '“' ? '‘' : '’'))}”</p>
            <button className="card" onClick={() => open(id)} aria-label={`Play the ${FILMS[id].look} video, ${FILMS[id].seconds} seconds, with sound`}>
              <Film id={id} playing={seen && moving && !still && i >= at && i < at + 2} />
              <span className="tag">{FILMS[id].look}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="wrap row-tools">
        <GlassButton size="xl" className="round" aria-label="Earlier videos" focusableWhenDisabled disabled={at === 0} icon={<Icon of={ArrowLeft01Icon} />} onClick={() => go(-1)} />
        <GlassButton size="xl" className="round" aria-label="More videos" focusableWhenDisabled disabled={at === ROW.length - 1} icon={<Icon of={ArrowRight01Icon} />} onClick={() => go(1)} />
      </div>
    </section>
  )
}

/* ---------- 3. the scene that stays: talk, edit, done ---------- */
const TURNS = 25
const WORDS = ['why', 'the', 'hot dog', 'still costs', '$1.50']
const STEPS = [
  { b: 'You talk.', t: 'About anything, for up to ten minutes. Say “um”. Lose your thread. Start again.' },
  { b: 'It edits.', t: 'The ums and long pauses go. Your best words become captions, and pictures, music and sounds land right on them.' },
  { b: 'You post.', t: 'A finished vertical video comes back to your phone. Watch it, save it, share it.' },
]
function Story() {
  const { moving } = useContext(Stage); const still = useStill(); const box = useRef<HTMLDivElement>(null), toy = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null)
  const near = useSeen(box, '900px'), seen = useSeen(box); const [step, setStep] = useState(0)
  useEffect(() => {
    if (!near) return
    const small = innerWidth < 760, g = toy.current!.getContext('2d')!, pics: HTMLImageElement[] = []; let frame = -1, want = 0, raf = 0, eased = -1
    const draw = () => { const n = Math.round(want), p = pics[n]; if (!p?.complete || !p.naturalWidth || n === frame) return; frame = n; const c = toy.current!; if (c.width !== p.naturalWidth) { c.width = p.naturalWidth; c.height = p.naturalHeight } g.clearRect(0, 0, c.width, c.height); g.drawImage(p, 0, 0) }
    for (let i = 0; i < TURNS; i++) { const p = new Image(); p.onload = draw; p.src = `/toy/turn${i}${small ? '-s' : ''}.webp`; pics.push(p) }
    const look = () => {
      const r = box.current!.getBoundingClientRect(), k = clamp(-r.top / Math.max(1, r.height - innerHeight))
      eased = eased < 0 || still ? k : eased + (k - eased) * .2
      const p = eased, st = stage.current!.style
      // Faces what is happening: right, then left, then right again.
      want = p < .5 ? 2 + 20 * ramp(p, .2, .42) : 22 - 20 * ramp(p, .58, .78)
      draw()
      st.setProperty('--wave', String(ramp(p, -.02, .05) * (1 - ramp(p, .26, .38)))); st.setProperty('--burst', String(ramp(p, .28, .44))); st.setProperty('--join', String(ramp(p, .6, .76))); st.setProperty('--done', String(ramp(p, .7, .82)))
      setStep(p < .3 ? 0 : p < .66 ? 1 : 2)
      raf = Math.abs(k - eased) > .0005 ? requestAnimationFrame(look) : 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(look) }
    kick(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); return () => { cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick) }
  }, [near, still])
  return (
    <section className="story" id="how" aria-labelledby="how-h" ref={box}>
      <div className="story-stage" ref={stage} data-step={step}>
        <h2 id="how-h" className="story-h">Talking is the whole job.</h2>
        <canvas ref={toy} className="story-toy" width={900} height={900} role="img" aria-label="Yappy turning to follow what happens to the voice note" />
        <div className="wave" aria-hidden>{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ '--h': .2 + .8 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .43 + 1)), '--i': i } as CSSProperties} />)}</div>
        <div className="bits" aria-hidden>
          {WORDS.map((w, i) => <b key={w} style={{ '--n': i } as CSSProperties}>{w}</b>)}
          {['hot-dog', 'thinking-face', 'musical-notes', 'scissors', 'camera'].map((w, i) => <img key={w} src={`/icons/${w}.png`} alt="" loading="lazy" style={{ '--n': i } as CSSProperties} />)}
        </div>
        <Phone className="story-phone"><Film id="hotdog" playing={seen && moving && !still && step === 2} /></Phone>
        <ol className="steps">{STEPS.map((s, i) => <li key={s.b} data-on={step === i}><p><strong>{s.b}</strong> {s.t}</p></li>)}</ol>
      </div>
    </section>
  )
}

/* ---------- 4. closer look ---------- */
const PARTS = [
  { id: 'voice', film: 'clips', title: 'Your voice', text: 'Pauses and “ums” are cut out. On your own Mac, your words can also be spoken again in your own voice, clean like in a studio. That needs one extra voice program, and only happens if you say yes.' },
  { id: 'captions', film: 'pencil', title: 'Captions', text: 'Every word on the screen, exactly when you say it.' },
  { id: 'pictures', film: 'hotdog', title: 'Pictures', text: 'Real pages, logos and clips of the things you talk about. Or drawings and little 3D worlds made for your words.' },
  { id: 'music', film: 'lake', title: 'Music and sounds', text: 'It listens to how you feel and picks music for that mood. Every sound is free to use, for business too.' },
  { id: 'photos', film: 'cartoon', title: 'Your own photos', text: 'Add photos and videos from your phone, and they are cut in where they fit.' },
]
function Closer() {
  const { moving, open } = useContext(Stage); const still = useStill(); const box = useRef<HTMLElement>(null); const seen = useSeen(box, '-10% 0px'); const [on, setOn] = useState<string[]>([]); const [film, setFilm] = useState('lake')
  return (
    <section className="closer" aria-labelledby="closer-h" ref={box}>
      <div className="wrap head"><h2 id="closer-h">What goes into a&nbsp;video.</h2></div>
      <div className="closer-stage">
        <div className="wrap closer-in">
          <GlassAccordion keepMounted className="parts" value={on} onValueChange={(v: string[]) => { setOn(v); const p = PARTS.find((q) => q.id === v[0]); if (p) setFilm(p.film) }}>
            <GlassAccordionList aria-label="What is in a video">
              {PARTS.map((p) => <GlassAccordionItem key={p.id} value={p.id}><GlassAccordionTrigger>{p.title}</GlassAccordionTrigger><GlassAccordionContent><p><strong>{p.title}.</strong> {p.text}</p></GlassAccordionContent></GlassAccordionItem>)}
            </GlassAccordionList>
            <GlassAccordionClose aria-label="Close" className="absolute end-0 top-0" />
          </GlassAccordion>
          <div className="closer-phone">
            <img className="peek" src="/toy/peek.webp" alt="Yappy looking over the top of the phone" loading="lazy" />
            <Phone><button className="fill" onClick={() => open(film)} aria-label={`Play the ${FILMS[film].look} video with sound`}><Film key={film} id={film} playing={seen && moving && !still} /></button></Phone>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 5. same words, different looks ---------- */
const LOOKS = [{ value: 'clips', label: 'Real clips' }, { value: 'pencil', label: 'Pencil' }, { value: 'cartoon', label: 'Cartoon' }, { value: 'coffee', label: '3D' }]
function Looks() {
  const { moving, open } = useContext(Stage); const still = useStill(); const box = useRef<HTMLElement>(null); const seen = useSeen(box, '-10% 0px'); const [look, setLook] = useState('clips'); const video = useRef<HTMLVideoElement>(null); const time = useRef(0); const narrow = useNarrow()
  const same = (a: string, b: string) => FILMS[a].said === FILMS[b].said
  // The same note in another look goes on from the same word.
  const pick = (v: string) => { time.current = same(v, look) ? video.current?.currentTime ?? 0 : 0; setLook(v) }
  useEffect(() => { const v = video.current; if (!v || !time.current) return; const f = () => { v.currentTime = Math.min(time.current, v.duration - .5) }; v.addEventListener('loadedmetadata', f, { once: true }); return () => v.removeEventListener('loadedmetadata', f) }, [look])
  return (
    <section className="looks" aria-labelledby="looks-h" ref={box}>
      <div className="wrap">
        <div className="head"><h2 id="looks-h">Pick the look you&nbsp;like.</h2></div>
        <div className="panel">
          <p className="quote" key={FILMS[look].said}>{FILMS[look].said}</p>
          <img className="panel-toy" src="/toy/turn3.webp" alt="" loading="lazy" />
          <Phone><button className="fill" onClick={() => open(look)} aria-label={`Play the ${FILMS[look].look} video with sound`}><Film key={look} id={look} videoRef={video} playing={seen && moving && !still} /></button></Phone>
          <div className="switch"><GlassTabs aria-label="Look of the video" size="lg" highlightClassName="bg-white" value={look} onValueChange={pick} options={narrow ? LOOKS.map((l) => ({ ...l, label: l.label.replace('Real c', 'C') })) : LOOKS} /></div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 6. night ---------- */
const Night = () => (
  <section className="night" aria-labelledby="night-h">
    <picture><source media="(max-width: 760px)" srcSet="/toy/sleep-s.webp" /><img src="/toy/sleep.webp" alt="Yappy asleep on a yellow pillow while the phone next to it makes the video" loading="lazy" /></picture>
    <div className="wrap">
      <h2 id="night-h">Now go do something&nbsp;else.</h2>
      <ul>
        <li><strong>Send it and leave.</strong> You can close the app. The work goes on without you.</li>
        <li><strong>Give it a while.</strong> Real clips take a few minutes, drawn videos about 15, big explainers about half an hour.</li>
        <li><strong>Get a ping.</strong> Your phone tells you when the video is ready.</li>
      </ul>
    </div>
  </section>
)

/* ---------- 7. price and privacy ---------- */
const Plain = () => (
  <section className="plain" aria-labelledby="plain-h">
    <div className="wrap">
      <div className="head"><h2 id="plain-h">Free if you have a&nbsp;Mac and Claude.</h2></div>
      <ul className="three">
        <li><h3>$0 on your own Mac</h3><p>Your Mac makes the videos with your own Claude plan. No account, and nothing to pay us.</p></li>
        <li><h3>$1 if we make it</h3><p>No Mac? Our studio will make the video for a dollar. You pay per video, with no subscription. 3D and the studio voice only work on your own Mac.</p></li>
        <li><h3>Your voice stays yours</h3><p>When your own Mac makes the video, we never get your recording, your words or your video. Claude reads your words and sees the photos you add, under your own Claude plan. It never gets the recording.</p></li>
      </ul>
    </div>
  </section>
)

/* ---------- 8. questions ---------- */
const Asked = () => (
  <section className="asked" id="questions" aria-labelledby="asked-h">
    <div className="wrap asked-in">
      <h2 id="asked-h">Good questions.</h2>
      <GlassAccordion keepMounted variant="tiles" className="tiles">
        {QUESTIONS.map((x) => <GlassAccordionItem key={x.id} value={x.id}><GlassAccordionTrigger>{x.q}</GlassAccordionTrigger><GlassAccordionContent><p>{x.a}</p></GlassAccordionContent></GlassAccordionItem>)}
      </GlassAccordion>
      <noscript><dl>{QUESTIONS.map((x) => <div key={x.id}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}</dl></noscript>
    </div>
  </section>
)

/* ---------- 9. goodbye ---------- */
function Bye() {
  const { open } = useContext(Stage); const still = useStill(); const toy = useRef<HTMLDivElement>(null); const seen = useSeen(toy, '0px 0px -45% 0px')
  return (
    <section className="bye" aria-labelledby="bye-h">
      <div className="wrap">
        <h2 id="bye-h">Say&nbsp;something.</h2>
        <p>Yappy.mov is coming soon to iPhone and Android.</p>
        <GlassButton size="xl" material="tinted" className="main" icon={<Icon of={PlayIcon} />} iconPosition="start" onClick={() => open('cartoon')}>Watch one more</GlassButton>
      </div>
      <div className="bye-toy" ref={toy}><Waving name="ciao" pose={TOY.ciao} when={seen} still={still} sizes="(max-width: 760px) 92vw, 600px" alt="Yappy waving goodbye" /></div>
    </section>
  )
}

/* ---------- the big player ---------- */
function Player({ id, close }: { id: string | null; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = box.current!; if (id && !d.open) d.showModal(); if (!id && d.open) d.close() }, [id])
  return (
    <dialog ref={box} className="player" onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close() }} aria-label="Video">
      {id && <><video src={`/films/${id}.mp4`} poster={`/films/${id}.webp`} controls autoPlay playsInline aria-label={`${FILMS[id].look} video made from the voice note “${FILMS[id].said}”`} /><GlassButton size="lg" className="round close" aria-label="Close the video" icon={<Icon of={Cancel01Icon} />} onClick={close} /></>}
    </dialog>
  )
}

export function App() {
  const [film, setFilm] = useState<string | null>(null)
  const stage = useMemo(() => ({ moving: !film, open: setFilm }), [film])
  return (
    <Stage.Provider value={stage}>
      <a className="skip" href="#main">Skip to the content</a>
      <header className="bar">
        <a className="brand" href="#top" aria-label="Yappy.mov, back to the top"><img src="/icon-96.webp" width={36} height={36} alt="" /><span>Yappy.mov</span></a>
        <nav aria-label="Page"><a href="#videos">Videos</a><a href="#how">How it works</a><a href="#questions">Questions</a></nav>
      </header>
      <main id="main"><span id="top" /><Hero /><Films /><Story /><Closer /><Looks /><Night /><Plain /><Asked /><Bye /></main>
      <footer><div className="wrap"><p>© 2026 Epoxlab, LLC. Videos are made with Claude, by Anthropic.</p><nav className="legal" aria-label="Help and legal"><a href="/support">Support</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav><details><summary>Credits</summary><ul>{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul></details></div></footer>
      <Player id={film} close={() => setFilm(null)} />
    </Stage.Provider>
  )
}
