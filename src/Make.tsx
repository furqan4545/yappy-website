import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type FormEvent, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, Mic01Icon, PauseIcon, PlayIcon, StopIcon } from '@hugeicons/core-free-icons'
import { LEAST, MOST, Refused, SignedOut, credits, generate, gone, google, inApp, key, me, send, type Me, type Order } from './orders'
import { listen, open, type Mic, type Voice } from './voice'
import { Rings, Waving, useStill } from './Toy'
import TOY from './toy.json'

type Step = 'say' | 'talking' | 'check' | 'signin' | 'credits' | 'waiting' | 'queue' | 'account'
/** On a phone the yellow part comes only when it has something to show. */
const YELLOW: Step[] = ['say', 'talking', 'queue']
/** The start page's big player. It is a big piece of code, so it comes after everything else. */
const player = () => import('./Player'), Player = lazy(() => player().then((m) => ({ default: m.Player })))
const Icon = ({ of, full }: { of: typeof PlayIcon; full?: boolean }) => <HugeiconsIcon icon={of} strokeWidth={2} className={full ? 'full' : undefined} />
const pct = (v: number) => `${(v * 100).toFixed(3)}%`
const clock = (s: number) => { const n = Math.max(0, Math.floor(s)), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(n % 60).padStart(2, '0')}` }
const many = (n: number) => Math.max(0, Math.ceil(n)).toLocaleString('en')
const secs = (n: number) => `${many(n)} ${Math.ceil(n) === 1 ? 'second' : 'seconds'}`
const day = (t: number) => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short' }), when = (t: number) => `${day(t)}, ${new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}`
const why = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.')
const CHANGED = 'Your credits have changed. Please look again.', READING = 'Reading your recording'
const COMING = 'Your payment is still on its way. You can close this page. When it arrives, you see it in your account.'
const STATE: Record<Order['status'], string> = { ready: 'Not generated', queued: 'In the queue', sent: 'Sent to you', returned: 'Credits given back' }
const BEFORE = 'yappy-before'

/* ---------- the yellow side: what you get, or how loud you are ---------- */
function Stage({ step, mic, big, watch }: { step: Step; mic: Mic | null; big: boolean; watch: () => void }) {
  const still = useStill(), film = useRef<HTMLVideoElement>(null), seen = useRef(false), s = TOY.hi.screen, say = step === 'say'
  // It plays once and then rests on its first picture, never in the middle of a word. Who has seen the big one doesn't need the small one again.
  useEffect(() => { const v = film.current; if (big) seen.current = true; if (!v) return; if (say && !still && !seen.current) void v.play().catch(() => {}); else { v.pause(); v.load() } }, [say, still, big])
  useEffect(() => { const t = setTimeout(() => void player().catch(() => {}), 2500); return () => clearTimeout(t) }, [])
  return (
    <div className="stage">
      <Rings level={mic?.level} still={still} />
      {step === 'talking' ? <div className="toy alone"><img src="/toy/turn12.webp" alt="" width={900} height={900} /></div>
        : step === 'queue' ? <div className="toy ciao" style={{ aspectRatio: TOY.ciao.ratio }}><Waving name="ciao" pose={TOY.ciao} turn={1} still={still} sizes="(max-width: 759px) 60vw, 600px" alt="" /></div>
          : <div className="toy hi" style={{ aspectRatio: TOY.hi.ratio }}>
            <button type="button" className="film" aria-label="Watch one: a finished video, made from a voice note about the hot dog at Costco" style={{ left: pct(s.left), top: pct(s.top), width: pct(s.width), height: pct(s.height) }} onClick={watch}>
              <span className="screen"><video ref={film} src="/films/hotdog-s.mp4" poster="/films/hotdog-first.webp" muted playsInline preload="metadata" aria-hidden onEnded={(e) => e.currentTarget.load()} /></span>
              <span className="watch"><Icon of={PlayIcon} full />Watch one</span>
            </button>
            <Waving name="hi" pose={TOY.hi} first turn={0} still={still} sizes="(max-width: 759px) 90vw, 760px" alt="Yappy, a blue fluffy toy, holds a phone that plays a finished video" />
          </div>}
    </div>
  )
}

function Time({ mic, over }: { mic: Mic; over: boolean }) {
  const [s, set] = useState(0)
  useEffect(() => { if (over) return; const t = setInterval(() => set(Math.floor((performance.now() - mic.started) / 1000)), 200); return () => clearInterval(t) }, [mic, over])
  return <p className="time" role="timer">{clock(s)}</p>
}

/** The recording as a picture you can listen to and jump around in. */
function Listen({ voice }: { voice: Voice }) {
  const a = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false), [at, setAt] = useState(0), { seconds, bars } = voice, k = Math.min(1, at / seconds)
  useEffect(() => { if (!on) return; let raf = 0; const f = () => { if (a.current) setAt(a.current.currentTime); raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [on])
  return (
    <div className="listen">
      <audio ref={a} src={voice.url} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setAt(0)} />
      <button type="button" className="play" aria-label={on ? 'Pause your recording' : 'Listen to your recording'} onClick={() => { const v = a.current!; if (v.paused) void v.play().catch(() => {}); else v.pause() }}><Icon of={on ? PauseIcon : PlayIcon} full /></button>
      <div className="track">
        {bars ? <div className="bars" aria-hidden>{bars.map((b, i) => <i key={i} data-on={i / bars.length < k || undefined} style={{ height: `${Math.max(8, b * 100)}%` }} />)}</div> : <div className="line" aria-hidden><i style={{ width: pct(k) }} /></div>}
        <input type="range" min={0} max={seconds} step={0.1} value={at} aria-label="Where you are in your recording" aria-valuetext={clock(at)} onChange={(e) => { const t = Number(e.target.value); setAt(t); a.current!.currentTime = t }} />
      </div>
      <span className="num">{clock(on || at ? at : Math.ceil(seconds))}</span>
    </div>
  )
}

/** Inside Instagram, TikTok and so on. Somebody should know it before they record, not after. */
function Elsewhere() {
  const [inside, set] = useState(false)
  useEffect(() => set(inApp()), [])
  return inside && <p className="hint">Google doesn’t sign people in inside this app. Please open yappy.mov/make in Safari or Chrome.</p>
}

function SignIn({ done }: { done: (m: Me) => void }) {
  const at = useRef<HTMLDivElement>(null), tell = useRef(done), [state, setState] = useState<'loading' | 'ready' | 'busy'>('loading'), [bad, setBad] = useState(''), [round, again] = useState(0); tell.current = done
  useEffect(() => {
    let off = false; setState('loading')
    const fail = (e: unknown) => { if (!off) { setBad(why(e)); setState('ready') } }
    google(at.current!, (m) => { if (!off) tell.current(m) }, () => { if (!off) { setBad(''); setState('busy') } }, fail).then(() => { if (!off) setState('ready') }).catch(fail)
    return () => { off = true }
  }, [round])
  return <>
    <div className="google" data-state={state}><div ref={at} />{state === 'loading' && <p className="soft">Loading Google</p>}{state === 'busy' && <p className="soft" role="status">Signing you in</p>}</div>
    <Elsewhere />
    {bad && <><p className="bad" role="alert">{bad}</p><button type="button" className="alt" onClick={() => { setBad(''); again(round + 1) }}>Try again</button></>}
  </>
}

/** How many credits. The recording never has to fit: what is longer, we cut. */
function Buy({ seconds, left, busy, share, bad, pay, use }: { seconds: number; left: number; busy: string; share: number; bad: string; pay: (dollars: number) => void; use: () => void }) {
  const need = Math.min(MOST, seconds ? Math.max(LEAST, Math.ceil((seconds - left) / 60)) : LEAST), rows = [...new Set([LEAST, 10, 30, need])].sort((a, b) => a - b)
  const [pick, setPick] = useState<number | 'other'>(need), [typed, setTyped] = useState(''), [asked, setAsked] = useState(false), field = useRef<HTMLInputElement>(null)
  const dollars = pick === 'other' ? Math.floor(Number(typed)) || 0 : pick, wrong = pick === 'other' && !typed ? 'Please type an amount.' : dollars < LEAST ? `The minimum is $${LEAST}.` : dollars > MOST ? 'Our card company can’t take that much in one payment.' : '', total = left + dollars * 60
  const submit = (e: FormEvent) => { e.preventDefault(); if (busy) return; if (wrong) { setAsked(true); field.current?.focus(); return } pay(dollars) }
  return (
    <form className="in" onSubmit={submit} noValidate>
      <fieldset className="picks" disabled={!!busy}>
        <legend className="unseen">How many credits</legend>
        {rows.map((d) => <label className="pick" key={d}><input type="radio" name="credits" checked={pick === d} onChange={() => setPick(d)} /><b className="num">${d.toLocaleString('en')}</b><span className="num">{seconds > 0 && d === need && need > LEAST && <i>Your whole recording</i>}{secs(d * 60)}</span></label>)}
        <div className="pick"><label><input type="radio" name="credits" checked={pick === 'other'} onChange={() => { setPick('other'); field.current?.focus() }} /><b>Other amount</b></label>
          <label className="sum"><span aria-hidden>$</span><input ref={field} className="num" inputMode="numeric" autoComplete="off" maxLength={7} aria-label="Other amount in dollars" value={typed} onClick={() => setPick('other')} onChange={(e) => { setPick('other'); setTyped(e.target.value.replace(/\D/g, '')); setAsked(false) }} onBlur={() => setAsked(typed !== '')} /></label></div>
      </fieldset>
      <p className="means" role="status">{pick === 'other' && wrong ? (asked ? <span className="bad">{wrong}</span> : `Any amount from $${LEAST}. Each dollar is 60 seconds.`)
        : !seconds ? `You will have ${secs(total)}.`
          : total < seconds ? <>Your recording is {secs(seconds)} long. We cut the video to <strong>{secs(total)}</strong>.</>
            : <>This video uses {secs(seconds)}. {total > seconds ? <><strong>{secs(total - seconds)}</strong> stay in your account.</> : ''}</>}</p>
      {bad && <p className="bad" role="alert">{bad}</p>}
      <div className="acts"><Go busy={busy} share={share}>{wrong ? 'Pay' : `Pay $${dollars.toLocaleString('en')}`}</Go>
        {left > 0 && left < seconds && <button type="button" className="alt" disabled={!!busy} onClick={use}>Cut it to the {secs(left)} I have</button>}</div>
      <p className="small">One payment by card, no subscription. By paying you agree to <Rules />.</p>
    </form>
  )
}

const Rules = () => <>our <a href="/terms" target="_blank">terms</a> and our <a href="/privacy" target="_blank">privacy rules</a></>

/** One line of the account: what it was, when, and what became of it. */
const Row = ({ what, under, children }: { what: string; under: string; children: ReactNode }) => <li><p><span className="num">{what}</span><small className="num">{under}</small></p>{children}</li>

function Go({ busy = '', share = 0, children, ...more }: { busy?: string; share?: number; children: ReactNode; type?: 'button'; onClick?: () => void; disabled?: boolean }) {
  return <button type="submit" {...more} className="go" aria-disabled={!!busy} style={{ '--sent': `${Math.round(share * 100)}%` } as CSSProperties}>{busy ? <span role="status">{busy}</span> : children}</button>
}

export function Make() {
  const [step, setStep] = useState<Step>('say'), [voice, setVoice] = useState<Voice | null>(null), [mic, setMic] = useState<Mic | null>(null), [mine, setMine] = useState<Me | null>(null), [known, setKnown] = useState(false)
  // `sent`: the number our server gave the recording on this page. `old`: a recording from an earlier visit, only our server has it. The one on this page waits meanwhile.
  const [note, setNote] = useState(''), [sent, setSent] = useState(''), [old, setOld] = useState<Order | null>(null), [made, setMade] = useState('')
  const [bad, setBad] = useState(''), [hint, setHint] = useState(''), [busy, setBusy] = useState(''), [share, setShare] = useState(0), [asking, setAsking] = useState(false), [over, setOver] = useState(false)
  /** `wants`: the sign-in was opened by Generate video. `big`: the film in the big player, null when it was closed. */
  const [wants, setWants] = useState(false), [big, setBig] = useState<string | null>()
  const file = useRef<HTMLInputElement>(null), title = useRef<HTMLHeadingElement>(null), moved = useRef(false), working = useRef(false), at = useRef<Step>('say')

  const seconds = old?.seconds ?? Math.ceil(voice?.seconds ?? 0), left = mine?.left ?? 0, has = !!voice || !!old, order = mine?.orders.find((o) => o.id === made && o.status !== 'ready')
  /** To another screen. The two pictures melt into each other where the browser can do that. */
  const go = useCallback((to: Step, also?: () => void) => {
    at.current = to; const set = () => { moved.current = true; setBad(''); setStep(to); also?.() }
    if (!document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return set()
    const t = document.startViewTransition(() => flushSync(set)); t.ready.catch(() => {}); t.finished.catch(() => {})
  }, [])
  useEffect(() => { if (moved.current) { title.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }) } }, [step])
  const account = useCallback((say = '') => go('account', () => { setOld(null); setHint(say) }), [go])
  const signIn = useCallback((order: boolean) => go('signin', () => { setMine(null); setWants(order); setHint('') }), [go])

  // Coming back: from the payment page, or signed in from last time.
  useEffect(() => {
    let off = false; const q = new URL(location.href).searchParams, paid = q.get('paid'), back = q.get('back'), bought = q.has('bought'), was = location.href, clean = () => { if (location.href === was) history.replaceState(null, '', '/make') }
    if (!key.get()) { setKnown(true); if (paid || bought || back || q.has('account')) { clean(); signIn(false) } return }
    if (paid || bought) go('waiting')
    const from = at.current
    void (async () => {
      for (let i = 0; !off; i++) {
        const x = await me().catch((e: unknown) => e); if (off) return
        const m = x instanceof Error ? null : x as Me; if (m) setMine(m); if (m || x instanceof SignedOut) setKnown(true)
        // The customer went on in the meantime. Nothing may pull them away from there, least of all from a recording.
        if (at.current !== from) { setKnown(true); return clean() }
        if (x instanceof SignedOut) { if (paid || bought || back) { clean(); signIn(false) } return }
        const o = m?.orders.find((w) => w.id === (paid ?? back))
        if (o && o.status !== 'ready') { clean(); return go('queue', () => setMade(o.id)) }
        if (o && back) return go('credits', () => { setOld(o); setHint('Nothing was paid. Your recording is still here.') })
        if (m && bought && m.left > Number(sessionStorage.getItem(BEFORE) ?? 0)) { clean(); return account('Your credits are here.') }
        if (m && q.has('account')) { clean(); return account() }
        if (!paid && !bought && (m || i === 4)) return setKnown(true)
        if (i === 14) { clean(); return setHint(COMING) }
        await new Promise((r) => setTimeout(r, i < 5 ? 1200 : 3000))
      }
    })()
    return () => { off = true }
  }, [go, account, signIn])
  // The account is always shown fresh: a late payment may have arrived.
  useEffect(() => { if (step !== 'account') return; let off = false; me().then((m) => { if (!off) setMine(m) }, (e) => { if (!off && e instanceof SignedOut) signIn(false) }); return () => { off = true } }, [step, signIn])
  // Closing the page now would lose what was said.
  useEffect(() => { if (step !== 'talking' && !(voice && !sent)) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f) }, [step, voice, sent])
  useEffect(() => () => { if (voice) URL.revokeObjectURL(voice.url) }, [voice])
  // A page that comes back out of the browser's memory would still say "Opening the payment".
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy('') }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f) }, [])

  /** A new recording takes the place of the one before it. */
  const got = useCallback((v: Voice) => {
    const talked = at.current === 'talking', put = () => { setVoice(v); setSent('') }; setBusy('')
    if (v.seconds < 1 || !v.blob.size) { const say = () => setBad('That was too short. Please record again.'); URL.revokeObjectURL(v.url); return talked ? go('say', say) : say() }
    if (talked || at.current === 'say' || at.current === 'check') go('check', () => { put(); setOld(null); setHint('') }); else put()
  }, [go])
  const record = async () => {
    setBad(''); setAsking(true)
    try { const m = await listen(got, () => setBusy(READING)); go('talking', () => setMic(m)) }
    catch (e) { const n = e instanceof DOMException ? e.name : ''; setBad(n === 'NotAllowedError' ? 'Your browser blocked the microphone. Allow it for yappy.mov, or upload a recording.' : n === 'NotFoundError' ? 'We found no microphone. You can upload a recording instead.' : 'Recording doesn’t work in this browser. You can upload a recording instead.') }
    finally { setAsking(false) }
  }
  useEffect(() => { if (step !== 'talking') setMic(null) }, [step])
  // However the recording screen is left, the microphone goes off with it.
  useEffect(() => () => mic?.stop(), [mic])
  const pick = async (f: File | undefined) => { if (!f) return; setBad(''); setBusy(READING); try { got(await open(f)) } catch (e) { setBusy(''); setBad(why(e)) } }
  /** To the first screen. A recording that is there stays until a new one is: Back leads to it. */
  const again = () => { history.replaceState(null, '', '/make'); go('say', () => { setHint(''); setMade('') }) }

  /** Generate video, Pay, or Cut it: sends the voice if our server doesn't have it yet, then queues the video or opens the payment. `now`: the account this page counted with. */
  const make = async ({ dollars, cut, now = mine }: { dollars?: number; cut?: boolean; now?: Me | null } = {}) => {
    if (working.current) return; working.current = true; setBad(''); setHint(''); setShare(0); setBusy('One moment')
    let m = now, id = old?.id ?? sent, leaving = false; const here = old ? null : voice, uses = (x: Me) => Math.min(seconds, x.left)
    const look = () => go(m!.left >= seconds ? 'check' : 'credits', () => { setMine(m); setHint(CHANGED) })
    const queued = () => { history.replaceState(null, '', '/make'); go('queue', () => { setMine(m); setMade(id); if (old) return setOld(null); setVoice(null); setSent(''); setNote('') }) }
    try {
      m = await me()
      // Ordered already, only the answer got lost on the way.
      if (m.orders.some((o) => o.id === id && o.status !== 'ready')) return queued()
      // Credits were used or bought somewhere else. Then the page said something that isn't true any more.
      if (now && (dollars ? m.left !== now.left : uses(m) !== uses(now))) return look()
      if (!dollars && !cut && m.left < seconds) return go('credits', () => setMine(m))
      for (let anew = false; ; anew = true) {
        if (!id) { setBusy('Sending 0%'); id = await send({ blob: here!.blob, name: here!.name, type: here!.type, seconds, note }, (k, stuck) => { setShare(k); setBusy(stuck ?? `Sending ${Math.round(k * 100)}%`) }, anew); setSent(id) }
        setShare(0); setBusy(dollars ? 'Opening the payment' : 'One moment')
        try {
          const r = await generate(id, { note: here ? note : undefined, ...(dollars ? { dollars } : { expect: uses(m) }) }); if (!r.pay) break
          // The browser's own Back button then finds the recording again, too.
          leaving = true; history.replaceState(null, '', `/make?back=${id}`); location.href = r.pay
          // Another recording waits on this page: the browser asks about it, and the answer may be to stay.
          if (old && voice && !sent) setTimeout(() => setBusy(''), 2000)
          return
        } catch (e) { if (anew || !here || !gone(e)) throw e; id = ''; setSent('') }
      }
      m = await me().catch(() => m); queued()
    } catch (e) {
      setShare(0); if (e instanceof SignedOut) return signIn(!dollars)
      if (e instanceof Refused && e.changed && (m = await me().catch(() => null))) return look()
      if (old && gone(e)) return go('say', () => { setOld(null); setBad(why(e)) })
      setBad(why(e))
    } finally { working.current = false; if (!leaving) setBusy('') }
  }
  /** Credits without a video. */
  const buy = async (dollars: number) => {
    setBad(''); setHint(''); setBusy('Opening the payment')
    try { const r = await credits(dollars); try { sessionStorage.setItem(BEFORE, String(left)) } catch { /* then any credits count */ } location.href = r.pay } catch (e) { setBusy(''); if (e instanceof SignedOut) return signIn(false); setBad(why(e)) }
  }
  /** Only Generate video orders something. Who just signed in at the top gets back to their recording. */
  const signedIn = (m: Me) => { setMine(m); setKnown(true); if (!has) return account(); if (!wants) return go('check'); if (m.left < seconds) return go('credits'); go('check'); void make({ now: m }) }
  const takes = (step === 'say' || step === 'check') && !busy && !asking
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (takes) void pick(e.dataTransfer.files[0]) }

  const back = () => go(has ? 'check' : step === 'credits' ? 'account' : 'say', () => setHint(''))
  const h = { ref: title as Ref<HTMLHeadingElement>, tabIndex: -1 }
  const unfinished = useMemo(() => mine?.orders.filter((o) => o.status === 'ready' && o.id !== sent).slice(0, 1) ?? [], [mine, sent]), videos = mine?.orders.filter((o) => o.status !== 'ready') ?? []
  const row = (o: Order) => ({ what: o.name || 'My recording', under: `${secs(o.used || o.seconds)}, ${when(o.made)}` })
  return (
    <main className="order" id="main" data-step={step} data-white={!YELLOW.includes(step) || undefined} data-over={over || undefined} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); if (takes) setOver(true) } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }} onDrop={drop}>
      <header className="top">
        <a className="brand" href="/" aria-label="Yappy.mov, to the start page"><img src="/icon-96.webp" width={36} height={36} alt="" /><span>Yappy.mov</span></a>
        {step !== 'talking' && known && (mine ? step !== 'account' && <button type="button" className="mine" disabled={!!busy} onClick={() => account()}>Account</button> : step !== 'signin' && <button type="button" className="mine" disabled={!!busy} onClick={() => signIn(false)}>Sign in</button>)}
      </header>
      <Stage step={step} mic={mic} big={!!big} watch={() => setBig('hotdog')} />
      <div className="desk">
        {(step === 'signin' || step === 'credits' || step === 'account' || (step === 'say' && has)) && <button type="button" className="back" disabled={!!busy || asking} onClick={back}><Icon of={ArrowLeft01Icon} />Back</button>}

        {step === 'say' && <div className="in">
          <h1 {...h}>Say it.<br />We make the&nbsp;video.</h1>
          <p>Talk about anything, as long as you like. We turn it into a finished vertical video and email you the link.</p>
          {!mine && <Elsewhere />}
          <div className="acts"><button type="button" className="go" disabled={asking || !!busy} onClick={() => void record()}><Icon of={Mic01Icon} />Record</button><button type="button" className="alt" disabled={asking} aria-disabled={!!busy} onClick={() => { if (!busy) file.current!.click() }}>{busy ? <span role="status">{busy}</span> : 'Upload a recording'}</button></div>
          <input ref={file} type="file" hidden accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg,.flac,video/mp4,video/quicktime" onChange={(e) => { void pick(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
          {bad && <p className="bad" role="alert">{bad}</p>}
          <p className="price">{left > 0 ? <>You have <strong className="num">{secs(left)}</strong> of credits.</> : <><strong>$1 = 60 seconds.</strong> Minimum ${LEAST} in credits.</>}</p>
        </div>}

        {step === 'talking' && mic && <div className="in">
          <h1 {...h}>{busy ? 'Got it.' : 'We’re listening.'}</h1>
          <Time mic={mic} over={!!busy} />
          <div className="acts"><Go type="button" busy={busy} onClick={mic.stop}><Icon of={StopIcon} full />Stop</Go></div>
          <p className="soft">If you say “um” or start a sentence again, we cut it out.</p>
        </div>}

        {step === 'check' && <form className="in" onSubmit={(e) => { e.preventDefault(); if (busy) return; if (mine || key.get()) void make(); else signIn(true) }}>
          <h1 {...h}>Your recording</h1>
          {hint && <p className="hint" role="status">{hint}</p>}
          {voice && !old ? <>
            <Listen key={voice.url} voice={voice} />
            <label className="field"><span>Anything we should know?</span><textarea rows={3} maxLength={1000} disabled={!!busy} placeholder="Optional. A look you like, or how a name is spelled." value={note} onChange={(e) => setNote(e.target.value)} /></label>
          </> : <p>We still have your recording. It is <strong className="num">{secs(seconds)}</strong> long.</p>}
          {bad && <p className="bad" role="alert">{bad}</p>}
          <div className="acts"><Go busy={busy} share={share}>Generate video</Go><button type="button" className="alt" disabled={!!busy} onClick={again}>Record again</button></div>
          <p className="soft">{!mine ? `This video uses ${secs(seconds)} of credits. $1 = 60 seconds. Next, you sign in with Google.` : left >= seconds ? `This uses ${many(seconds)} of your ${secs(left)}.` : left > 0 ? `Your recording is ${secs(seconds)} long and you have ${secs(left)}. You choose in the next step.` : `This video uses ${secs(seconds)} of credits. $1 = 60 seconds. You pay in the next step.`} By sending it you agree to <Rules />.</p>
        </form>}

        {step === 'signin' && <div className="in">
          <h1 {...h}>{has && wants ? 'Sign in to get your video' : 'Sign in'}</h1>
          <p>Your credits, orders and finished videos are in your account, on any device. When a video is ready, we also email you a link to it.</p>
          <SignIn done={signedIn} />
          <p className="soft">We get your name and email address from Google, so that we can send you the link. Only you get it from us, but everybody who has it can watch the video.</p>
        </div>}

        {step === 'credits' && <>
          <div className="in"><h1 {...h}>Buy credits</h1><p>$1 = 60 seconds.{left > 0 && <> You have {secs(left)}.</>}</p>{hint && <p className="hint" role="status">{hint}</p>}</div>
          <Buy key={`${seconds} ${left}`} seconds={seconds} left={left} busy={busy} share={share} bad={bad} pay={(d) => void (has ? make({ dollars: d }) : buy(d))} use={() => void make({ cut: true })} />
        </>}

        {step === 'waiting' && <div className="in"><h1 {...h}>{hint ? 'Thank you' : 'Checking your payment'}</h1><p role="status">{hint || 'This takes a few seconds.'}</p></div>}

        {step === 'queue' && <div className="in">
          <h1 {...h}>Your video is in the&nbsp;queue.</h1>
          <p>We’ll email <span className="mail">{mine?.email ?? 'you'}</span> when it’s ready. You can close this page.</p>
          <div className="acts"><Go type="button" onClick={again}>Make another video</Go><button type="button" className="alt" onClick={() => account()}>Your account</button></div>
          {order && <p className="price">This video uses <span className="num">{secs(order.used)}</span>. You have <strong className="num">{secs(left)}</strong> left.</p>}
        </div>}

        {step === 'account' && mine && <div className="in">
          <h1 {...h}>Your account</h1>
          <p><span className="mail">{mine.email}</span></p>
          {hint && <p className="hint" role="status">{hint}</p>}
          <div className="have"><p><strong>{many(left)}</strong>{Math.ceil(left) === 1 ? 'second' : 'seconds'} of credits</p><button type="button" className="go" onClick={() => go('credits', () => setHint(''))}>Buy credits</button></div>
          <section><h2>Videos</h2>{videos.length || unfinished.length ? <ul className="rows">
            {unfinished.map((o) => <Row key={o.id} {...row(o)}><button type="button" onClick={() => go(left >= o.seconds ? 'check' : 'credits', () => { setHint(''); setOld(o) })}>Generate</button></Row>)}
            {videos.map((o) => <Row key={o.id} {...row(o)}>{o.status === 'sent' && o.film ? <a href={o.film} target="_blank" rel="noreferrer" aria-label={`Watch ${row(o).what}, ${day(o.made)} (opens in a new tab)`}>Watch</a> : <span>{STATE[o.status]}</span>}</Row>)}</ul> : <p className="soft">No videos yet. <button type="button" className="word" onClick={again}>Make one</button></p>}</section>
          {!!mine.payments.length && <section><h2>Payments</h2><ul className="rows">{mine.payments.map((p, i) => <Row key={i} what={`$${p.dollars.toLocaleString('en')}`} under={day(p.made)}><span className="num">{p.status === 'refunded' ? 'Given back' : secs(p.dollars * 60)}</span></Row>)}</ul></section>}
          <button type="button" className="word out" onClick={() => { key.drop(); go('say', () => { setMine(null); setOld(null); setHint('') }) }}>Sign out</button>
        </div>}

        <p className="legal"><a href="/#videos">Videos</a><a href="/support">Support</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><span>© 2026 Epoxlab, LLC</span></p>
      </div>
      {big !== undefined && <Suspense fallback={null}><Player id={big} close={() => setBig(null)} /></Suspense>}
    </main>
  )
}
