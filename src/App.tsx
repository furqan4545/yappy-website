import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft01Icon, ArrowRight01Icon, Clock01Icon, Download04Icon, PlayIcon } from '@hugeicons/core-free-icons'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassAccordion, GlassAccordionClose, GlassAccordionContent, GlassAccordionItem, GlassAccordionList, GlassAccordionTrigger } from '@/components/liquid-glass/glass-accordion'
import { CODE, CREDITS, FILMS, IPHONE, QUESTIONS, ROW } from './facts'
import { Film, Icon, Phone, Stage, clamp, useNarrow, useSeen } from './parts'
import { Night } from './Night'
import { Pencil } from './Pencil'
import { Player } from './Player'
import { Story } from './Story'
import { HI, Waving, useStill } from './Toy'
import TOY from './toy.json'

/* Rule of this page (the owner, 31 December 2026): nothing moves because somebody scrolls. What moves, moves by itself or because somebody touches it. */
const pct = (v: number) => `${(v * 100).toFixed(3)}%`

/* ---------- 1. first screen ---------- */
/** The arrows loop out from under the words and end on the button. */
const PAPER: [number, number, number, number] = [-8, -104, 508, 206]
const FREE = ['M462,14 C470,44 434,60 408,47 C390,36 402,16 421,27 C442,42 392,58 344,51 C300,45 270,58 262,92', 'M243,72 C249,80 255,87 262,94 C268,85 276,78 286,72']
const PAID = ['M34,14 C26,44 62,60 90,47 C108,36 96,16 77,27 C56,42 108,58 158,51 C202,45 232,58 240,92', 'M217,73 C225,79 233,86 240,94 C246,86 252,79 260,71']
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
        <button type="button" className="hero-screen" style={{ left: pct(s.left), top: pct(s.top), width: pct(s.width), height: pct(s.height) }} onClick={() => open('hotdog')} aria-label="Watch one: play this video with sound"><Film id="hotdog" playing={moving && seen && !still} /><span className="watch"><Icon of={PlayIcon} />Watch one</span></button>
        <Waving name="hi" pose={TOY.hi} first turn={1} still={still} tick={tick} sizes="(max-width: 760px) 120vw, 980px" alt="Yappy, a blue fluffy toy, waves and holds a phone that plays a finished video" />
      </div>
      <div className="hero-words wrap">
        <div>
          <p className="kicker">The voice note to video app</p>
          <h1 id="h1">Yap at your phone. Get&nbsp;a&nbsp;video back.</h1>
        </div>
        <div className="hero-act">
          <div className="pair">
            <div className="way"><Pencil words="This is free" arrow={FREE} box={PAPER} wait={700} /><a className="second" href="/mac"><Icon of={Download04Icon} />Get the Mac app</a></div>
            <div className="way"><Pencil words="This is paid" arrow={PAID} box={PAPER} wait={1300} /><GlassButton asChild size="xl" material="tinted" className="main"><a href="/make">Make a video</a></GlassButton></div>
          </div>
          <p>{IPHONE ? 'Free for your iPhone and your Mac.' : 'The iPhone app needs Apple’s approval first. That takes about 48 hours.'}</p>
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

/* ---------- 4. closer look ---------- */
const PARTS = [
  { id: 'voice', film: 'clips', title: 'Your voice', text: 'Pauses and “ums” are cut out. On your own Mac, your words can also be spoken again in your own voice, clean like in a studio. That needs one extra voice program, and only happens if you say yes.' },
  { id: 'captions', film: 'pencil', title: 'Captions', text: 'Every word on the screen, exactly when you say it.' },
  { id: 'pictures', film: 'hotdog', title: 'Pictures', text: 'Real pages, logos and clips of the things you talk about. Or drawings and little 3D worlds made for your words.' },
  { id: 'music', film: 'lake', title: 'Music and sounds', text: 'It listens to how you feel and picks music for that mood. Every sound is free to use, for business too.' },
  { id: 'photos', film: 'cartoon', title: 'Your own photos', text: 'In the app, add photos and videos from your phone, and they are cut in where they fit.' },
]
function Closer() {
  const { moving, open } = useContext(Stage); const still = useStill(); const box = useRef<HTMLElement>(null); const seen = useSeen(box, '-10% 0px'); const [on, setOn] = useState<string[]>([]); const [film, setFilm] = useState('cartoon')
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
  const { moving, open } = useContext(Stage); const still = useStill(); const box = useRef<HTMLElement>(null); const seen = useSeen(box, '-10% 0px'); const [look, setLook] = useState('pencil'); const video = useRef<HTMLVideoElement>(null); const time = useRef(0); const narrow = useNarrow()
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
          <img className="panel-toy" src="/toy/turn3.webp" width={900} height={900} alt="" loading="lazy" />
          <Phone><button className="fill" onClick={() => open(look)} aria-label={`Play the ${FILMS[look].look} video with sound`}><Film key={look} id={look} videoRef={video} playing={seen && moving && !still} /></button></Phone>
          <div className="switch"><GlassTabs aria-label="Look of the video" size="lg" highlightClassName="bg-white" value={look} onValueChange={pick} options={narrow ? LOOKS.map((l) => ({ ...l, label: l.label.replace('Real c', 'C') })) : LOOKS} /></div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 7. how to get it ---------- */
const Get = () => (
  <section className="get" id="get" aria-labelledby="get-h">
    <div className="wrap get-in">
      <div>
        <h2 id="get-h">Put Yappy on your&nbsp;Mac.</h2>
        <ul className="ways">
          <li><div><h3>Mac app</h3><p>Free and out now. It makes the videos.</p></div><a className="go" href="/mac">Get the Mac app</a></li>
          <li><div><h3>iPhone app</h3><p>{IPHONE ? 'Free. It records you and shows the video.' : 'Please wait a little. Apple has to approve it first.'}</p></div>{IPHONE ? <a className="go" href={IPHONE}>Get the iPhone app</a> : <span className="soon"><Icon of={Clock01Icon} />About 48 hours</span>}</li>
          <li><div><h3>The code</h3><p>Open for everybody. Change it, build your own.</p></div><a className="go quiet" href={CODE}>See it on GitHub</a></li>
        </ul>
      </div>
      <img className="window" src="/mac-window.webp" srcSet="/mac-window-s.webp 800w, /mac-window.webp 1520w" sizes="(max-width: 1100px) 90vw, 700px" width={1520} height={1004} loading="lazy" alt="Yappy on a Mac. It says “Ready when you are” and shows that an iPhone is connected." />
    </div>
  </section>
)

/* ---------- 8. price and privacy ---------- */
const Plain = () => (
  <section className="plain" aria-labelledby="plain-h">
    <div className="wrap">
      <div className="head"><h2 id="plain-h">Free if you have a&nbsp;Mac and Claude.</h2></div>
      <ul className="three">
        <li><h3>$0 on your own Mac</h3><p>Your Mac makes the videos with your own Claude plan. No account, and nothing to pay us. <a href="/mac">Get the Mac app</a></p></li>
        <li><h3>$1 for 60 seconds if we make it</h3><p>No Mac? Record your voice here and we make the video for you. Minimum $3 in credits, which is 180 seconds. No subscription. <a href="/make">Make a video</a></p></li>
        <li><h3>Your voice stays yours</h3><p>When your own Mac makes the video, we never get your recording, your words or your video. Claude reads your words and sees the photos you add, under your own Claude plan. It never gets the recording. When we make it, we delete your recording 30 days after we send you the video.</p></li>
      </ul>
    </div>
  </section>
)

/* ---------- 9. questions ---------- */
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

/* ---------- 10. goodbye ---------- */
function Bye() {
  const { open } = useContext(Stage); const still = useStill(); const [turn, setTurn] = useState(0); const busy = useRef(false)
  const wave = () => { if (!busy.current && !still) { busy.current = true; setTurn((n) => n + 1) } }; const tick = useCallback((ms: number) => { if (ms >= HI) busy.current = false }, [])
  return (
    <section className="bye" aria-labelledby="bye-h">
      <div className="wrap">
        <h2 id="bye-h">Say&nbsp;something.</h2>
        <p>Record it here, and we make the video. $1 for 60 seconds, minimum $3.</p>
        <div className="pair"><button type="button" className="second" onClick={() => open('cartoon')}><Icon of={PlayIcon} />Watch one</button><GlassButton asChild size="xl" material="tinted" className="main"><a href="/make">Make a video</a></GlassButton></div>
      </div>
      <div className="bye-toy" onPointerEnter={wave} onClick={wave}><Waving name="ciao" pose={TOY.ciao} turn={turn} tick={tick} still={still} sizes="(max-width: 760px) 92vw, 600px" alt="Yappy waving goodbye" /></div>
    </section>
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
        <nav aria-label="Page"><a href="#videos">Videos</a><a href="#how">How it works</a><a href="#questions">Questions</a><a href="/mac">Mac app</a><a href={CODE}>GitHub</a></nav>
      </header>
      <main id="main"><span id="top" /><Hero /><Films /><Story /><Closer /><Looks /><Night /><Get /><Plain /><Asked /><Bye /></main>
      <footer><div className="wrap"><p>© 2026 Epoxlab, LLC. Videos are made with Claude, or the model you choose on your Mac.</p><nav className="legal" aria-label="Help and legal"><a href="/mac">Mac app</a><a href={CODE}>GitHub</a><a href="/support">Support</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/rules">What isn’t allowed</a></nav><details><summary>Credits</summary><ul>{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul></details></div></footer>
      <Player id={film} close={() => setFilm(null)} />
    </Stage.Provider>
  )
}
