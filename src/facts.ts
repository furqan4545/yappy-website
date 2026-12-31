/** The code of both apps. The Mac download hangs on its newest release (public/mac.html). */
export const CODE = 'https://github.com/furqan4545/yappy-mov'
/** Empty until Apple has approved the iPhone app. With its App Store address the page offers it, instead of asking people to wait. Then also public/iphone.html and public/mac.html. */
export const IPHONE = ''

/** Everything the page says about the films. Every film was made by Yappy.mov; `said` is how the voice note begins or its best line, word for word. */
export type Film = { id: string; look: string; said: string; seconds: number }
export const FILMS: Record<string, Film> = {
  hotdog: { id: 'hotdog', look: 'Explainer', said: 'Have you ever wondered why the hot dog at Costco still costs $1.50?', seconds: 54 },
  lake: { id: 'lake', look: '3D', said: 'I switched off my phone, and I drove out to the lake.', seconds: 29 },
  cartoon: { id: 'cartoon', look: 'Cartoon', said: 'I said “love you” to the barista.', seconds: 17 },
  shopify: { id: 'shopify', look: 'Explainer', said: 'Shopify is for online stores. So why does it give away business names for free?', seconds: 66 },
  pencil: { id: 'pencil', look: 'Pencil', said: 'Honestly, I almost didn’t go today.', seconds: 31 },
  clips: { id: 'clips', look: 'Real clips', said: 'Honestly, I almost didn’t go today.', seconds: 31 },
  coffee: { id: 'coffee', look: '3D', said: 'I said “love you” to the barista.', seconds: 17 },
}
export const ROW = ['hotdog', 'lake', 'cartoon', 'shopify', 'pencil', 'coffee', 'clips']

export const QUESTIONS = [
  { id: 'what', q: 'What is Yappy.mov?', a: 'An app that turns a voice note into a finished video. You record yourself talking, and it does the editing: the cuts, captions, pictures, music and sounds.' },
  { id: 'edit', q: 'Do I need to know how to edit?', a: 'No. You just talk. In the app you can pick a look or add your own photos and videos first. When we make the video for you, write down the look you like.' },
  { id: 'order', q: 'Can you make the video for me?', a: 'Yes. Record your voice at yappy.mov/make or upload a recording. Then sign in with Google and buy credits: $1 for 60 seconds, minimum $3. Your recording can be as long as you like. If it is longer than your credits, we cut the video down to what you paid for. Your video goes in our queue, and we email you a link to it when it is ready. Credits you don’t use stay in your account for your next video.' },
  { id: 'time', q: 'How long does a video take on my Mac?', a: 'Real clips take a few minutes. Drawn and 3D videos take about 10 to 15. A big explainer takes about half an hour. You can close the app while you wait.' },
  { id: 'need', q: 'What do I need to use it for free?', a: 'A Mac with an Apple chip, macOS 13 or newer, our free Mac app, and your own paid Claude plan. On the Mac you can choose ChatGPT (Plus or higher) or DeepSeek instead. Your Mac makes the videos, so leave it on.' },
  { id: 'mine', q: 'Can I post the videos anywhere?', a: 'Yes. Your videos are yours. The music and sounds are free to use, for business too. Some clips and photos ask you to name who made them, and logos still belong to their companies.' },
  { id: 'when', q: 'When can I get the iPhone app?', a: IPHONE ? 'Now. It is free in the App Store.' : 'In about 48 hours. Apple has to approve it first, so please wait a little. The Mac app is here already: get it at yappy.mov/mac and set it up while you wait. Android comes later.' },
  { id: 'code', q: 'Is the code open?', a: 'Yes. The phone app and the Mac app are open source at github.com/furqan4545/yappy-mov. Read the code, change it, and build your own.' },
]

export const CREDITS = [
  '“Costco Wholesale Kanazawa Seaside Warehouse Store” by Nesnad, CC BY 4.0, via Wikimedia Commons',
  '“Costco Wholesale” by Corey Coyle, CC BY 3.0, via Wikimedia Commons',
  'Voice in the explainers: built with Fish Audio',
  'Emoji: Fluent Emoji by Microsoft, MIT',
]
