import type { ReactNode, Ref } from 'react'
import { ArrowLeft01Icon, Cancel01Icon, Delete02Icon, Download04Icon, Film01Icon, Settings01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from './parts'

/* The app's real screens, drawn with the app's own measures (an iPhone is 402 points wide), so they are sharp and right at every size. Change them when the app changes. */
export const Screen = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`ip-screen ${className}`}><div className="ip-in">
    {children}
    <span className="ip-bar"><b>9:41</b><i /><svg viewBox="0 0 78 14" fill="currentColor"><path d="M0 10.6c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v1.9c0 .6-.4 1-1 1H1c-.6 0-1-.4-1-1zM5 8.2c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v4.3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1zM10 5.2c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v7.3c0 .6-.4 1-1 1h-1c-.6 0-1-.4-1-1zM15 2c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v10.5c0 .6-.4 1-1 1h-1c-.6 0-1-.4-1-1z" /><path d="M34 3.4c2.6 0 5 1 6.800 2.700l1.300-1.400A11.900 11.900 0 0 0 34 1.500c-3.100 0-6 1.200-8.100 3.200l1.300 1.400A9.800 9.800 0 0 1 34 3.400zM34 7.400c1.500 0 2.900.600 4 1.500l1.300-1.400A7.800 7.800 0 0 0 34 5.500c-2 0-3.900.800-5.300 2l1.300 1.400c1.100-.900 2.500-1.500 4-1.500zM34 9.500c-1 0-1.900.400-2.500 1l2.500 2.800 2.500-2.800c-.600-.600-1.500-1-2.500-1z" /><rect x="50.500" y="1.500" width="22" height="11" rx="3.400" fill="none" stroke="currentColor" opacity=".45" /><rect x="52" y="3" width="19" height="8" rx="2" /><path d="M74.500 5.200v3.600c.800-.300 1.400-1 1.400-1.800s-.600-1.500-1.400-1.800z" opacity=".5" /></svg></span>
  </div></div>
)
export const Iphone = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className="ip" aria-hidden><Screen className={className}>{children}</Screen></div>

export const Face = () => <span className="face"><img src="/toy/face.webp" width={420} height={414} alt="" loading="lazy" /></span>

/** Tap, talk, tap again. The red ring is only there while the microphone is on, and it grows with the voice. */
export const Recording = ({ time, ring, face }: { time: Ref<HTMLElement>; ring: Ref<HTMLElement>; face: Ref<HTMLElement> }) => (
  <Iphone className="recording">
    <p className="ask">What are you feeling?</p>
    <p className="time"><i /><b ref={time}>0:34</b></p>
    <span className="mic" ref={face}><i ref={ring} /><Face /></span>
    <p className="hint home">Tap and talk</p><p className="hint on">Recording. Tap when you’re done</p>
    <span className="over on">Start over</span><span className="corner home"><Icon of={Film01Icon} /></span><span className="corner end home"><Icon of={Settings01Icon} /></span>
  </Iphone>
)

/** The finished video. */
export const Watching = ({ children, bar }: { children: ReactNode; bar?: Ref<HTMLElement> }) => <>
  <span className="film">{children}<i className="round"><Icon of={Cancel01Icon} /></i><i className="round end"><Icon of={Delete02Icon} /></i></span>
  <span className="along"><i ref={bar} /></span>
  <span className="press save"><span><Icon of={Download04Icon} />Save</span><span><Icon of={Tick02Icon} />Saved</span></span>
  <span className="press share"><span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 6.500 12 2.700l4 3.800M7.500 10H6.500C5.400 10 4.500 10.900 4.500 12v7c0 1.100.900 2 2 2h11c1.100 0 2-.900 2-2v-7c0-1.100-.900-2-2-2h-1" /></svg>Share</span></span>
  <span className="link">Make another kind</span><span className="link end">Report</span>
</>

/** While the Mac makes it: your own words fill with colour, and the scenes appear one after the other. */
export const Making = ({ title, words, filled, percent, says, left, stills, ready }: { title: string; words: string; filled: number; percent: number; says: string; left: string; stills: string[]; ready: number }) => {
  const all = words.split(' ')
  return <>
    <span className="back"><Icon of={ArrowLeft01Icon} /></span><b className="title">{title}</b><span className="stop">Stop</span>
    <p className="lyrics" key={words}>{all.map((w, k) => <span key={k} data-on={k < filled * all.length}>{w} </span>)}</p>
    <span className="strip">{stills.map((s, k) => <i key={s} data-on={k < ready}><img src={s} alt="" loading="lazy" /></i>)}</span>
    <span className="foot"><Face /><span><b>{percent}%</b><em>{says}</em><small>{left}</small></span></span>
    <p className="away">You can put your phone away. We’ll tell you when it’s ready.</p>
  </>
}
