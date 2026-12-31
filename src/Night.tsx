import { useContext, useEffect, useRef, useState } from 'react'
import { Film, Stage, clamp, useSeen } from './parts'
import { Making, Screen, Watching } from './Screens'
import { useStill } from './Toy'

/* The phone next to sleeping Yappy shows the real app: how the lake video is made, the ping, and then the video. What takes the Mac about ten minutes takes twelve seconds here. */
const BEAT = 400, MAKE = 30, PING = 6, SHOW = 20, ALL = MAKE + PING + SHOW
const LAKE = Array.from({ length: 10 }, (_, k) => `/scenes/lake${k}.webp`)
const PAGES = ['This weekend I finally did it. I switched off my phone, and I drove out to the lake.', 'There was nobody there, just the mountains, and the mist on the water, and all this grass.', 'And then this old man comes out of the little cabin, and he just gives me a cup of tea.']
/** The app's own words while it works. */
const SAYS: [number, string][] = [[0, 'Listening to your voice'], [9, 'Picking the best parts'], [16, 'Setting the scene'], [26, 'Drawing the people and places'], [72, 'Choosing the music and the sounds'], [84, 'Making the sounds'], [93, 'Putting it all together']]

export function Night() {
  const { moving } = useContext(Stage); const still = useStill(); const box = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), bar = useRef<HTMLElement>(null); const seen = useSeen(box); const [beat, set] = useState(17)
  const live = seen && moving && !still
  useEffect(() => { if (!live) return; const t = setInterval(() => set((n) => (n + 1) % ALL), BEAT); return () => clearInterval(t) }, [live])
  const made = clamp((beat + 1) / MAKE), percent = Math.min(99, Math.round(3 + 96 * made)), show = beat >= MAKE + PING, page = Math.min(PAGES.length - 1, Math.floor(made * PAGES.length)), minutes = Math.ceil((1 - made) * 11)
  useEffect(() => {
    if (!show) return; const v = video.current; if (v) v.currentTime = 0
    const a = bar.current?.animate([{ transform: 'scaleX(0)' }, { transform: `scaleX(${(SHOW * BEAT) / 1000 / 29})` }], { duration: SHOW * BEAT, fill: 'both' }); return () => a?.cancel()
  }, [show])
  return (
    <section className="night" aria-labelledby="night-h" ref={box}>
      <div className="night-pic">
        <picture><source media="(max-width: 760px)" srcSet="/toy/sleep-s.webp" /><img src="/toy/sleep.webp" alt="Yappy asleep on a yellow pillow, next to a phone with the Yappy.mov app that makes a video" loading="lazy" /></picture>
        <div className="night-phone" aria-hidden data-ping={beat >= MAKE && !show}>
          <Screen className="making"><Making title="Out to the lake" words={PAGES[page]} filled={clamp(made * PAGES.length - page)} percent={beat >= MAKE ? 100 : percent} says={SAYS.findLast(([p]) => percent >= p)![1]} left={beat >= MAKE ? '' : minutes > 1 ? `About ${minutes} minutes left` : 'About a minute left'} stills={LAKE} ready={Math.floor(made * 10.9)} />
            <span className="note"><img src="/icon-96.webp" alt="" /><span><b>Your video is ready</b><em>“Out to the lake” is waiting for you.</em></span><small>now</small></span>
          </Screen>
          <Screen className={`watching ${show ? 'shown' : ''}`}><Watching bar={bar}><Film id="lake" videoRef={video} playing={live && show} /></Watching></Screen>
        </div>
      </div>
      <div className="wrap">
        <h2 id="night-h">Now go do something&nbsp;else.</h2>
        <ul>
          <li><strong>Send it and leave.</strong> You can close the app. The work goes on without you.</li>
          <li><strong>Give it a while.</strong> On your own Mac, real clips take a few minutes, drawn videos about 15, big explainers about half an hour.</li>
          <li><strong>Get a ping.</strong> Your phone tells you when the video is ready. If we make it, you get an email.</li>
        </ul>
      </div>
    </section>
  )
}
