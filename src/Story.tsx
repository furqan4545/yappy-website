import { useContext, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { Image01Icon, Mic01Icon, MusicNote01Icon, ScissorIcon } from '@hugeicons/core-free-icons'
import { FILMS } from './facts'
import { CUTS, FILM, LONG, LOUD, MUSIC, SAYS, SCENES } from './gym'
import { Icon, Stage, clamp, useSeen } from './parts'
import { Iphone, Recording, Watching } from './Screens'
import { useStill } from './Toy'

/* One real voice note becomes its real film, by itself, again and again. One clock runs everything: the seconds of the film. Nothing here knows about scrolling. */

/** Before the first word: the question, the tap. After the last one: the film is saved. In seconds. */
const LEAD = 1.8, REST = 2.8, ON = -1.15, START = 1.05
/** A picture lifts off this long before the film cuts to it, and lands on the cut. In milliseconds. */
const FLIGHT = 560

const smooth = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c) }
const loud = (t: number) => { const p = t * 20, i = Math.floor(p), at = (n: number) => +(LOUD[n] ?? 0) / 9; return t < 0 ? 0 : at(i) + (at(i + 1) - at(i)) * (p - i) }
const music = (t: number) => { const k = MUSIC.findIndex(([s]) => s > t); if (k < 0) return MUSIC[MUSIC.length - 1][1]; if (!k) return MUSIC[0][1]; const [a, x] = MUSIC[k - 1], [b, y] = MUSIC[k]; return x + (y - x) * smooth((t - a) / (b - a)) }
/** The clock on the recording phone. It also counts what is cut out. */
const recorded = (t: number) => Math.max(0, t - ON + CUTS.reduce((sum, c) => sum + (c.from > 0 && t >= c.to ? c.took : 0), 0))
/** One short press: down at `a`, up again after `long`. */
const dip = (t: number, a: number, long: number) => smooth((t - a) / .09) * (1 - smooth((t - a - long) / .16))

type Engine = { paint: (t: number, jump: boolean, dt: number) => void; seek: (t: number) => void }

export function Story() {
  const { moving, open } = useContext(Stage); const still = useStill()
  const box = useRef<HTMLElement>(null), run = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), table = useRef<HTMLDivElement>(null), waves = useRef<HTMLCanvasElement>(null)
  const time = useRef<HTMLElement>(null), ring = useRef<HTMLElement>(null), face = useRef<HTMLElement>(null), bar = useRef<HTMLElement>(null), head = useRef<HTMLElement>(null)
  const near = useSeen(box, '700px'), seen = useSeen(box); const [ready, setReady] = useState(false); const engine = useRef<Engine>(null), at = useRef(START), held = useRef(false)
  useEffect(() => { if (near) setReady(true) }, [near])

  /* What the stage looks like at one moment. */
  useEffect(() => {
    if (!ready) return
    const el = run.current!, all = (s: string) => [...el.querySelectorAll<HTMLElement>(s)], one = (s: string) => el.querySelector<HTMLElement>(s)!
    const words = all('.w'), starts = SAYS.flatMap((s) => s.at), lines = all('.say'), first = SAYS.map((s, n) => Math.min(s.at[0], ...CUTS.filter((c) => c.s === n && !c.w).map((c) => c.from + .06))), ums = all('.um'), clips = all('.clip'), snips = all('.snip'), col = one('.says'), phone = one('.recording'), film = one('.run-film .film'), fly = one('.fly'), hold = one('.hold') as HTMLImageElement, glows = all('.glow img') as HTMLImageElement[]
    const c = waves.current!, g = c.getContext('2d')!; const pics = SCENES.map((_, k) => { const p = new Image(); p.alt = ''; p.src = `/scenes/gym${k}.webp`; return p })
    let was = -99, said = 0, line = -1, scene = -1, swell = 0, speed = 0, second = -1, light = 0, w = 0, h = 0, r = 1

    const fit = () => { r = Math.min(devicePixelRatio, 2); w = c.clientWidth; h = c.clientHeight; c.width = Math.round(w * r); c.height = Math.round(h * r); if (line >= 0) turn(line, true) ; draw(was) }
    /** The sentence that is being said stands right above the table. Older ones move up and fade. */
    const turn = (n: number, jump: boolean) => {
      line = n; const l = lines[n]; if (jump) col.style.transition = 'none'
      col.style.transform = `translateY(${(col.parentElement!.clientHeight - l.offsetTop - l.offsetHeight).toFixed(1)}px)`
      lines.forEach((x, k) => { x.dataset.age = k > n ? 'next' : String(Math.min(2, n - k)) }); if (jump) { void col.offsetHeight; col.style.transition = '' }
    }
    /** The voice as bars that spring up when they are said, and the music as a ribbon under it. */
    const draw = (t: number) => {
      const end = still ? LONG + 9 : t, step = 4.2, n = Math.floor(w / step), tall = h * .62, mid = tall / 2, low = h * .84, thick = h * .3; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineWidth = 2.4
      for (let i = 0; i < n; i++) {
        const b = ((i + .5) / n) * LONG; let l = 0; for (let k = 0; k < 4; k++) l = Math.max(l, loud(b + (k - 1.5) * (LONG / n / 4)))
        const k = end < b ? 0 : Math.min(1, (end - b) / .45), up = k ? 1 - Math.exp(-5.5 * k) * Math.cos(k * 10) : 0, tall2 = Math.max(.01, (l * .92 + .05) * up) * (tall - 3), x = (i + .5) * (w / n)
        g.strokeStyle = k ? '#fff' : 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x, mid - tall2 / 2); g.lineTo(x, mid + tall2 / 2); g.stroke()
      }
      const ribbon = () => { g.beginPath(); for (let x = 0; x <= w; x += 3) g.lineTo(x, low - half(x)); for (let x = w; x >= 0; x -= 3) g.lineTo(x, low + half(x)); g.closePath(); g.fill() }
      const half = (x: number) => { const s = (x / w) * LONG; return thick / 2 * music(s) * (.62 + .24 * Math.sin(s * 5.2) + .14 * Math.sin(s * 11.7 + 1)) + 1 }
      g.fillStyle = 'rgba(255,255,255,.26)'; ribbon(); g.save(); g.beginPath(); g.rect(0, 0, clamp(end / LONG) * w, h); g.clip(); g.fillStyle = '#ffd93b'; ribbon(); g.restore()
    }
    /** The picture leaves its place on the table and lands in the phone, in the very moment the film cuts to it. */
    const send = (k: number) => {
      const home = el.getBoundingClientRect(), a = clips[k].getBoundingClientRect(), b = film.getBoundingClientRect(), s = a.height / b.height, p = pics[k]; if (!p.complete || !p.naturalWidth || !b.width) return
      const x0 = a.left - home.left + a.width / 2 - (b.width * s) / 2, y0 = a.top - home.top, x1 = b.left - home.left, y1 = b.top - home.top, round = parseFloat(getComputedStyle(film).borderTopLeftRadius)
      p.style.width = `${b.width}px`; p.style.height = `${b.height}px`; fly.getAnimations({ subtree: true }).forEach((x) => x.cancel()); fly.replaceChildren(p); fly.style.visibility = 'visible'
      fly.animate([{ translate: `${x0}px 0` }, { translate: `${x1}px 0` }], { duration: FLIGHT, easing: 'cubic-bezier(.62,.02,.24,1)', fill: 'both' })
      p.animate([{ transform: `translateY(${y0}px) scale(${s})`, borderRadius: `${8 / s}px` }, { transform: `translateY(${y1}px) scale(1)`, borderRadius: `${round}px` }], { duration: FLIGHT, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'both' })
      const off = fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, delay: FLIGHT + 40, fill: 'forwards' }); off.onfinish = () => { fly.style.visibility = 'hidden' }
      light = 1 - light; glows[light].src = `/scenes/gym${k}-s.webp`; setTimeout(() => glows.forEach((x, n) => (x.dataset.on = String(n === light))), FLIGHT - 120)
    }
    const paint = (t: number, jump: boolean, dt: number) => {
      // The words
      let n = 0; while (n < starts.length && starts[n] <= t) n++
      if (jump) words.forEach((x, k) => (x.dataset.on = String(k < n))); else for (let k = Math.min(said, n); k < Math.max(said, n); k++) words[k].dataset.on = String(k < n)
      if (n !== said || jump) { words[said - 1]?.removeAttribute('data-now'); if (n) words[n - 1].dataset.now = '' } said = n; if (t > LONG) words[n - 1]?.removeAttribute('data-now')
      let l = 0; while (l < first.length - 1 && first[l + 1] - .12 <= t) l++; if (l !== line) turn(l, jump || line < 0)
      CUTS.forEach((u, k) => { const s = t < u.from || t > u.to + .4 ? '' : t < u.cut ? 'said' : t < u.to ? 'cut' : 'gone'; if (ums[k].dataset.s !== s) ums[k].dataset.s = s; const o = String(t >= u.cut); if (snips[k].dataset.on !== o) snips[k].dataset.on = o })
      // The pictures
      let s = -1; while (s < SCENES.length - 1 && SCENES[s + 1] <= t) s++
      if (s !== scene || jump) clips.forEach((x, k) => { x.dataset.on = String(k <= s); x.dataset.now = String(k === s && t < LONG) }); if (s !== scene && s >= 0) hold.src = `/scenes/gym${s}.webp`; scene = s
      if (!jump) { const next = SCENES.findIndex((q) => was < q - FLIGHT / 1000 + .05 && t >= q - FLIGHT / 1000 + .05); if (next >= 0) send(next) }
      head.current!.style.transform = `translateX(${(clamp(t / LONG) * table.current!.clientWidth).toFixed(2)}px)`; draw(t)
      // The phone that records: the ring is as soft a spring as in the app
      const on = t >= ON && t < LONG + .25; if (phone.dataset.on !== String(on)) phone.dataset.on = String(on)
      const out = on ? smooth((t - ON) / .24) : 0; for (let k = 0; k < 4; k++) { speed += ((loud(t) * (on ? 1 : 0) - swell) * 400 - speed * 40) * (dt / 4); swell += speed * (dt / 4) } if (jump) { swell = loud(t); speed = 0 }
      ring.current!.style.transform = `scale(${(.91 + out * (.09 + .1835 * clamp(swell, 0, 1.1))).toFixed(4)})`; face.current!.style.transform = `scale(${(1 - .05 * dip(t, ON - .16, .06) - .05 * dip(t, LONG + .18, .05)).toFixed(4)})`
      const sec = Math.floor(recorded(Math.min(t, LONG + .25))); if (sec !== second) { second = sec; time.current!.textContent = `0:${String(sec).padStart(2, '0')}` }
      // The phone that shows it
      bar.current!.style.transform = `scaleX(${t < 0 && was === -99 ? 0 : clamp(t < 0 ? 1 : t / LONG)})`; const kept = String(t > LONG + 1 || t < -.3 && el.dataset.again === 'true'); if (film.parentElement!.dataset.saved !== kept) film.parentElement!.dataset.saved = kept
      el.dataset.out = String(t > LONG + REST - .4); was = t
    }
    const seek = (t: number) => { const v = video.current; at.current = t; if (v && v.readyState) v.currentTime = clamp(t, 0, LONG - .05); paint(t, true, 0); table.current!.setAttribute('aria-valuenow', String(Math.round(t))) }
    engine.current = { paint, seek }; const size = new ResizeObserver(fit); size.observe(el); if (!still) { el.dataset.live = 'true'; paint(at.current, true, 0) } else fit()
    return () => { size.disconnect(); engine.current = null }
  }, [ready, still])

  /* The clock. It rests while nobody can see it, while the big player is open, and while somebody holds the yellow line. */
  const live = ready && seen && moving && !still
  useEffect(() => {
    const v = video.current; if (!live) { v?.pause(); return }
    let raf = 0, last = performance.now(); if (v && at.current >= 0 && at.current < LONG && Math.abs(v.currentTime - at.current) > .3) v.currentTime = at.current
    const frame = v?.parentElement
    const step = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000), before = at.current; last = now; let t = before
      if (!held.current) {
        t += dt; const inside = t >= 0 && t < LONG
        if (v) { if (before < 0 && t >= 0) v.currentTime = 0; if (inside && v.paused) void v.play().catch(() => {}); if (!inside && !v.paused && t < 0) v.pause(); if (inside && !v.paused && !v.seeking && v.readyState > 2 && before > .2 && Math.abs(v.currentTime - t) > .04) t = Math.abs(v.currentTime - t) > .5 ? v.currentTime : t + (v.currentTime - t) * .12 }
        const round = t > LONG + REST; if (round) { t = -LEAD; run.current!.dataset.again = 'true' }
        at.current = t; engine.current?.paint(t, round || Math.abs(t - before) > .4, dt)
      }
      if (v && frame) { const wait = String(at.current >= 0 && at.current < LONG && (v.readyState < 3 || v.seeking || v.paused)); if (frame.dataset.wait !== wait) frame.dataset.wait = wait }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [live])

  const to = (e: PointerEvent) => { const r = table.current!.getBoundingClientRect(); engine.current?.seek(clamp((e.clientX - r.left) / r.width) * LONG) }
  const grab = still ? {} : {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { if (e.button) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); video.current?.pause(); to(e) },
    onPointerMove: (e: PointerEvent) => { if (held.current) to(e) }, onPointerUp: () => { held.current = false }, onPointerCancel: () => { held.current = false },
    onKeyDown: (e: KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 2 : e.key === 'ArrowLeft' ? -2 : 0; if (d) { e.preventDefault(); engine.current?.seek(clamp(at.current + d, 0, LONG - .1)) } },
    role: 'slider', tabIndex: 0, 'aria-label': 'Go to another moment of the video', 'aria-valuemin': 0, 'aria-valuemax': 31, 'aria-valuenow': 0,
  }
  const place = (a: number, b: number) => ({ left: `${(a / LONG) * 100}%`, width: `calc(${((b - a) / LONG) * 100}% - 3px)` }) as CSSProperties
  return (
    <section className="story" id="how" aria-labelledby="how-h" ref={box}>
      <div className="wrap">
        <h2 id="how-h">Talking is the whole job.</h2>
        <div className="run" ref={run}>
          <div className="run-rec" aria-hidden><Recording time={time} ring={ring} face={face} /></div>
          <div className="run-says" aria-hidden><div className="says">
            {SAYS.map((s, n) => <p className="say" key={n}>{s.t.split(' ').map((w, k) => <span key={k}>{CUTS.map((c) => c.s === n && c.w === k && <i className="um" key={c.t}>{c.t}</i>)}<span className="w">{w}</span> </span>)}</p>)}
          </div></div>
          <div className="bench">
            <div className="icons" aria-hidden><Icon of={Image01Icon} /><Icon of={Mic01Icon} /><Icon of={MusicNote01Icon} /></div>
            <div className="tracks" ref={table} {...grab}>
              {SCENES.map((a, k) => <span className="clip" key={a} style={place(a, SCENES[k + 1] ?? LONG)}><img src={`/scenes/gym${k}-s.webp`} alt="" loading="lazy" draggable={false} /></span>)}
              <canvas ref={waves} aria-hidden />
              {CUTS.map((c, k) => <span className="snip" key={c.t} data-close={k > 0 && c.cut - CUTS[k - 1].cut < 1.2} style={{ left: `max(var(--least), ${(c.cut / LONG) * 100}%)` }}><Icon of={ScissorIcon} /></span>)}
              <i className="needle" ref={head} />
            </div>
          </div>
          <div className="run-film">
            <span className="glow" aria-hidden><img alt="" /><img alt="" /></span>
            <Iphone className="watching"><Watching bar={bar}><video ref={video} src={ready ? `/films/${FILM}-s.mp4` : undefined} poster={still ? `/films/${FILM}.webp` : '/scenes/gym0.webp'} muted playsInline preload="auto" aria-hidden /><img className="hold" alt="" /></Watching></Iphone>
            <button type="button" className="watch-it" onClick={() => open(FILM)} aria-label={`Play this ${FILMS[FILM].look} video, ${FILMS[FILM].seconds} seconds, with sound`} />
          </div>
          <span className="fly" aria-hidden />
          <ol className="steps">
            <li><h3>You talk.</h3><p>About anything. Say “um”. Lose your thread. Start again.</p></li>
            <li><h3>It edits.</h3><p>The ums and long pauses go. Your best words become captions, and pictures, music and sounds land right on them.</p></li>
            <li><h3>You post.</h3><p>It comes back to your phone, finished. Save it, share it.</p></li>
          </ol>
        </div>
      </div>
    </section>
  )
}
