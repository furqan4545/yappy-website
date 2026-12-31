/** The voice note behind the film "clips", as it really was: every word with the second it is said in the film, and what Yappy.mov cut out of the recording. */
export const FILM = 'clips', LONG = 31.05

export const SAYS: { t: string; at: number[] }[] = [
  { t: 'I just left the gym and, honestly, I almost didn’t go today.', at: [.35, .42, .58, .78, .92, 1.95, 2.26, 2.42, 2.48, 2.62, 2.94, 3.16] },
  { t: 'Like I really didn’t want to go.', at: [3.8, 4.02, 4.08, 4.32, 4.56, 4.68, 4.78] },
  { t: 'I was sitting in the car for, I don’t know, 20 minutes just sitting there.', at: [5.05, 5.12, 5.24, 5.46, 5.6, 5.68, 5.9, 6.95, 7.0, 7.1, 7.34, 7.56, 8.55, 8.74, 9.02] },
  { t: 'And I kept thinking, what’s the point? What’s the point?', at: [9.9, 10, 10.08, 10.2, 10.56, 10.74, 10.84, 11.6, 11.72, 11.8] },
  { t: 'You know, nobody’s waiting for me in there.', at: [12.06, 12.14, 12.36, 12.74, 12.94, 13.12, 13.24, 13.36] },
  { t: 'Nobody even notices if I don’t show up.', at: [13.64, 13.82, 14, 14.32, 14.5, 14.6, 14.74, 14.9] },
  { t: 'But then, I went in anyway.', at: [15.72, 15.94, 16.48, 16.58, 16.74, 16.9] },
  { t: 'I did one set, just one set, and then one more.', at: [17.7, 17.78, 17.92, 18.12, 18.65, 18.98, 19.22, 20.3, 20.44, 20.66, 20.96] },
  { t: 'And walking out just now, it’s raining and I feel lighter.', at: [21.9, 22.04, 22.34, 22.58, 22.82, 23.3, 23.48, 23.9, 24.1, 24.22, 24.66] },
  { t: 'I think that’s the whole thing.', at: [25.4, 25.5, 25.66, 25.9, 26.02, 26.18] },
  { t: 'You don’t have to feel like it.', at: [26.95, 27.02, 27.16, 27.3, 27.42, 27.64, 27.88] },
  { t: 'You just have to walk in.', at: [28.5, 28.6, 28.8, 28.98, 29.12, 29.38] },
]
/** What is cut: in which sentence, before which word, when it is heard (`from`), crossed out (`cut`) and gone (`to`), and how many seconds of the recording it took. */
export const CUTS = [
  { s: 0, w: 0, t: 'Okay. So, um,', from: -.85, cut: -.18, to: .16, took: 1.02 },
  { s: 0, w: 6, t: 'uh,', from: 1.98, cut: 2.06, to: 2.24, took: .31 },
  { s: 6, w: 0, t: 'Um, yeah.', from: 15.16, cut: 15.38, to: 15.6, took: 1.1 },
  { s: 6, w: 2, t: 'uh, then', from: 16.08, cut: 16.24, to: 16.44, took: .72 },
  { s: 8, w: 10, t: 'I feel,', from: 24.34, cut: 24.44, to: 24.62, took: .49 },
]
/** Where the film cuts to its next picture. */
export const SCENES = [0, 2.1, 5, 9.77, 11.9, 13.43, 15.53, 17.57, 20.73, 21.73, 25.23, 26.77, 28.33]
/** The music: quiet, then it gets going when he walks in, then quiet again. */
export const MUSIC: [number, number][] = [[0, .3], [15.6, .34], [17, .95], [26.4, .9], [27.8, .36], [31.05, .12]]

/** How loud the voice is, 20 times a second, 0 to 9. Measured on the film's own sound. */
export const LOUD = '000000053461698006339999777741000000000486552999645601784530699972144999877697167648888274339763287887541056735461379992007888852000000000078787522209665775761100000000000276000766457899661000000000387251088465129304116972000000000092050897177720129929783594440554443475413947864767977144466644266666610000000000007136646878787777667763652676767776300000445647877203999500010022202099701498910111122221000038777667676877766788771010022111377678732887742263138878884231131877776665377650019888982677401101111037359549500853850077744002000007788576144017887633465000000000185262368413669761377443001101000000100000000000000'
