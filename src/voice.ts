/** `bars`: how loud it is along the way, 0 to 1. Missing when nobody could look inside the file. */
export type Voice = { blob: Blob; name: string; type: string; seconds: number; url: string; bars?: number[] }
export const BARS = 56

const KINDS: Record<string, string> = { m4a: 'audio/mp4', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', webm: 'audio/webm', qta: 'audio/x-quicktime', aif: 'audio/aiff', aiff: 'audio/aiff' }
/** What the order desk takes. */
const TAKES = new Set([...Object.values(KINDS), 'audio/x-m4a', 'audio/m4a', 'audio/mp3', 'audio/x-wav', 'audio/wave', 'audio/x-flac', 'audio/quicktime', 'audio/x-aiff', 'video/webm'])

/** How long a file is. Some recorders forget to write it down; jumping far ahead makes the browser count. That can take a while with hours of talking, so only `most` ends it. */
const lengthOf = (url: string, most?: number) => new Promise<number>((ok, no) => {
  const a = new Audio(); const late = most ? setTimeout(() => { a.removeAttribute('src'); no(new Error()) }, most) : 0; const done = (s: number) => { clearTimeout(late); a.removeAttribute('src'); ok(s) }
  a.preload = 'metadata'; a.onerror = () => { clearTimeout(late); no(new Error()) }
  a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) return done(a.duration); a.ondurationchange = () => { if (Number.isFinite(a.duration)) done(a.duration) }; a.currentTime = 1e9 }
  a.src = url
})
/** Few bars out of many numbers, the loudest one as tall as it gets. */
const squeeze = (all: ArrayLike<number>) => {
  if (all.length < BARS) return undefined
  const out = Array.from({ length: BARS }, (_, i) => { const a = Math.floor((i * all.length) / BARS), b = Math.floor(((i + 1) * all.length) / BARS), step = Math.max(1, Math.floor((b - a) / 400)); let s = 0, n = 0; for (let k = a; k < b; k += step) { s += all[k] ** 2; n++ } return Math.sqrt(s / n) }), top = Math.max(...out)
  return top > 0 ? out.map((v) => v / top) : undefined
}
/** Looking inside a long file needs more memory than a phone has, so only short ones get their picture. */
const barsOf = async (f: Blob, seconds: number) => {
  if (f.size > 25e6 || seconds > 900) return undefined
  try { return squeeze((await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await f.arrayBuffer())).getChannelData(0)) } catch { return undefined }
}

export async function open(f: File): Promise<Voice> {
  const type = f.type.split(';')[0] || KINDS[f.name.split('.').pop()?.toLowerCase() ?? ''] || '', url = URL.createObjectURL(f)
  try { if (!TAKES.has(type)) throw new Error(); const seconds = await lengthOf(url); return { blob: f, name: f.name, type, seconds, url, bars: await barsOf(f, seconds) } }
  catch { URL.revokeObjectURL(url); throw new Error('We can’t read this file. Please try an m4a, mp3 or wav.') }
}

export type Mic = { stop: () => void; level: () => number; started: number }
/** `over`: the microphone is off and we are reading what it heard. `done`: here it is. */
export async function listen(done: (v: Voice) => void, over: () => void): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } })
  try { return hear(stream, done, over) } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e }
}
function hear(stream: MediaStream, done: (v: Voice) => void, over: () => void): Mic {
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 96_000 }), bits: Blob[] = []
  const ears = new AudioContext(), an = ears.createAnalyser(), data = new Uint8Array(1024); an.fftSize = 1024; ears.createMediaStreamSource(stream).connect(an)
  const loud = () => { an.getByteTimeDomainData(data); let s = 0; for (const v of data) s += ((v - 128) / 128) ** 2; return Math.sqrt(s / data.length) }
  let lock: WakeLockSentinel | undefined; void navigator.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => {})
  const started = performance.now(), heard: number[] = [], hearing = setInterval(() => heard.push(loud()), 45)
  rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data) }
  rec.onstop = async () => {
    over(); clearInterval(hearing)
    const seconds = (performance.now() - started) / 1000, kind = (rec.mimeType || type || 'audio/webm').split(';')[0], blob = new Blob(bits, { type: kind })
    stream.getTracks().forEach((t) => t.stop()); void ears.close(); void lock?.release().catch(() => {})
    // Count the sound, not the clock: during a phone call the microphone hears nothing, and that isn't talking.
    const url = URL.createObjectURL(blob), real = await lengthOf(url, 60_000).catch(() => seconds)
    done({ blob, name: 'My recording', type: kind, seconds: Math.min(seconds, real), url, bars: squeeze(heard) })
  }
  // The microphone was pulled out or taken away: keep what was said.
  stream.getAudioTracks()[0].onended = () => { if (rec.state !== 'inactive') rec.stop() }
  rec.start(1000)
  return { started, stop: () => { if (rec.state !== 'inactive') rec.stop() }, level: () => (rec.state === 'inactive' ? 0 : Math.min(1, loud() * 5)) }
}
