/** The way to the order desk (the Worker `yappy-orders`). It counts the money and the seconds, this page only shows them. */
const DESK = (import.meta.env.VITE_ORDERS as string | undefined) ?? 'https://orders.yappy.mov'
/** The number Google gave this website. It isn't a secret. The live website is never built without it: vite.config.ts stops. */
const GOOGLE = (import.meta.env.VITE_GOOGLE as string | undefined) ?? 'FILLED-IN-WHEN-IT-GOES-LIVE'
/** Credits in dollars: $1 = 60 seconds. At least $3, no maximum: the last number is only where Stripe itself stops for one payment. */
export const LEAST = 3, MOST = 999_999

export type Order = { id: string; name?: string; seconds: number; used: number; status: 'ready' | 'queued' | 'sent' | 'returned'; made: number; paid: 0 | 1; /** The customer's page of the finished video. Null until it is there, or when we sent it another way. */ film: string | null }
export type Me = { email: string; name: string; left: number; orders: Order[]; payments: { made: number; dollars: number; status: 'paid' | 'refunded' }[] }

/* ---------- who is signed in ---------- */
const KEY = 'yappy-key'
let mine: string | null = null
/** What the order desk gave this browser after signing in with Google. */
export const key = {
  get: () => { try { return mine ?? localStorage.getItem(KEY) } catch { return mine } },
  set: (k: string) => { mine = k; try { localStorage.setItem(KEY, k) } catch { /* a private window: it works until the page is closed */ } },
  drop: () => { mine = null; try { localStorage.removeItem(KEY) } catch { /* nothing was kept */ } },
}
export class SignedOut extends Error { constructor() { super('Please sign in again.') } }

/** Nobody answered: the internet is away, or our server is. */
class Lost extends Error { constructor() { super('We can’t reach our server. Please check your internet and try again.') } }
/** Our server said no, and why. `changed`: the page counted with credits that aren't there any more. */
export class Refused extends Error { status: number; changed: boolean; constructor(why: string, status: number, changed = false) { super(why); this.status = status; this.changed = changed } }
/** The server doesn't have this recording any more. */
export const gone = (e: unknown) => e instanceof Refused && /send it again/i.test(e.message)

const refusal = (x: { error?: string; changed?: boolean }, status: number) => (x.error ? new Refused(x.error, status, !!x.changed) : new Lost())
async function ask<T>(method: string, path: string, body?: unknown): Promise<T> {
  const k = key.get()
  const res = await fetch(DESK + path, { method, headers: { ...(k ? { authorization: `Bearer ${k}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }).catch(() => { throw new Lost() })
  const x = await res.json().catch(() => ({})) as T & { error?: string; changed?: boolean }
  if (res.status === 401 && path !== '/v1/signin') { key.drop(); throw new SignedOut() }
  if (!res.ok) throw refusal(x, res.status)
  return x
}
export const me = () => ask<Me>('GET', '/v1/me')
/** With dollars it opens the way to the payment. Without, it uses the credits that are there: `expect` seconds, as the page said, or nothing happens. */
export const generate = (id: string, more: { note?: string; dollars?: number; expect?: number }) => ask<{ queued?: true; pay?: string }>('POST', `/v1/orders/${id}/generate`, more)
export const credits = (dollars: number) => ask<{ pay: string }>('POST', '/v1/credits', { dollars })

const put = (path: string, piece: Blob, moved: (bytes: number) => void) => new Promise<void>((ok, no) => {
  const x = new XMLHttpRequest(); x.open('PUT', DESK + path); x.setRequestHeader('authorization', `Bearer ${key.get()}`)
  // A line that went dead says nothing at all. After 20 seconds of silence this piece counts as lost and is sent again.
  let quiet = 0; const heard = () => { clearTimeout(quiet); quiet = window.setTimeout(() => x.abort(), 20_000) }
  x.upload.onprogress = (e) => { heard(); moved(e.loaded) }; x.onloadend = () => clearTimeout(quiet); x.onerror = x.onabort = () => no(new Lost())
  x.onload = () => { if (x.status === 200) return ok(); if (x.status === 401) { key.drop(); return no(new SignedOut()) } let y = {}; try { y = JSON.parse(x.responseText) } catch { /* not ours */ } no(refusal(y, x.status)) }
  heard(); x.send(piece)
})

const passes = (e: unknown) => e instanceof Lost || (e instanceof Refused && e.status >= 500 && e.status !== 503)
/** Until the browser is online again, or for some seconds. */
const pause = (ms: number) => new Promise<void>((ok) => { const on = () => { clearTimeout(t); removeEventListener('online', on); ok() }, t = setTimeout(on, ms); addEventListener('online', on) })
/** Tries again: as long as the internet is away, and about a minute when it is there and our server isn't. */
async function keep<T>(once: () => Promise<T>, stuck: (why: string) => void): Promise<T> {
  for (let n = 0; ;) {
    try { return await once() } catch (e) {
      if (!passes(e) || (navigator.onLine && ++n > 7)) throw e
      if (!navigator.onLine) n = 0
      stuck(navigator.onLine ? 'Trying again' : 'Waiting for the internet'); await pause(navigator.onLine ? Math.min(15_000, 500 * 2 ** n) : 15_000)
    }
  }
}
/** How far each recording got, so that a broken upload goes on from the last piece that arrived. */
const sending = new WeakMap<Blob, { id: string; part: number; there: number }>()
/** Sends the whole voice in pieces. `moved` hears how much is there, and why it stands still. `anew`: the server lost it. */
export async function send(v: { blob: Blob; name: string; type: string; seconds: number; note: string }, moved: (share: number, stuck?: string) => void, anew = false): Promise<string> {
  const { blob, ...about } = v, before = anew ? undefined : sending.get(blob); let share = 0
  const at = (bytes: number) => { share = Math.min(1, bytes / blob.size); moved(share) }, stuck = (why: string) => moved(share, why)
  try {
    const a = before ?? { ...await keep(() => ask<{ id: string; part: number }>('POST', '/v1/orders', { ...about, bytes: blob.size }), stuck), there: 0 }; sending.set(blob, a)
    for (; a.there * a.part < blob.size; a.there++) { const from = a.there * a.part; at(from); await keep(() => put(`/v1/orders/${a.id}/parts/${a.there + 1}`, blob.slice(from, from + a.part), (b) => at(from + b)), stuck) }
    at(blob.size); await keep(() => ask('POST', `/v1/orders/${a.id}/done`), stuck); return a.id
  } catch (e) {
    if (e instanceof SignedOut) throw e
    if (passes(e)) throw new Error(sending.get(blob)?.there ? 'We can’t reach our server. Please check your internet and press the button again. We continue where it stopped.' : (e as Error).message)
    // It was refused, so going on makes no sense. A half one from before may just be too old: then it starts from the beginning.
    sending.delete(blob); if (before) return send(v, moved, true); throw e
  }
}

/* ---------- Google ---------- */
type Gsi = { accounts: { id: { initialize: (o: object) => void; renderButton: (at: HTMLElement, o: object) => void } } }
let script: Promise<Gsi> | null = null, ready = false, came: (credential: string) => void = () => {}
/** Google's own script. It is asked for only when somebody opens the sign-in. */
const gsi = () => script ??= new Promise<Gsi>((ok, no) => {
  const s = document.createElement('script'), out = () => { script = null; s.remove(); no(new Error('Google’s sign-in didn’t load. Please check your internet, or turn off your ad blocker for this page.')) }, late = setTimeout(out, 12_000)
  s.src = 'https://accounts.google.com/gsi/client?hl=en'; s.async = true; s.onerror = () => { clearTimeout(late); out() }
  s.onload = () => { clearTimeout(late); const g = (window as unknown as { google?: Gsi }).google; if (g) ok(g); else out() }
  document.head.append(s)
})
/** Puts Google's button in place. `done` gets the account as soon as somebody signed in. */
export async function google(at: HTMLElement, done: (me: Me) => void, busy: () => void, bad: (why: unknown) => void) {
  const g = await gsi(); if (!at.isConnected) return
  came = (credential) => { busy(); ask<{ key: string; me: Me }>('POST', '/v1/signin', { credential }).then((x) => { key.set(x.key); done(x.me) }).catch(bad) }
  // Google wants to be set up once; after that it is only the button that comes and goes.
  if (!ready) { ready = true; g.accounts.id.initialize({ client_id: GOOGLE, ux_mode: 'popup', callback: (x: { credential: string }) => came(x.credential) }) }
  at.replaceChildren(); g.accounts.id.renderButton(at, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', locale: 'en', width: Math.min(400, Math.floor(at.clientWidth)) })
}
/** Google refuses to sign people in inside the small browsers of these apps. */
export const inApp = () => /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|Line\//i.test(navigator.userAgent)
