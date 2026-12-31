// Puts the finished page into the HTML, so that it can be read before any script runs.
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
const { render, renderMake } = await import('./.ssr/server.js')
const facts = await import('./.ssr/facts.js').catch(() => null)
const page = readFileSync('dist/index.html', 'utf8')
const { QUESTIONS } = facts ?? (await import('./src/facts.ts'))
const data = [
  { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Yappy.mov', url: 'https://yappy.mov/', applicationCategory: 'MultimediaApplication', operatingSystem: 'macOS 13 or newer, iOS 17 or newer', downloadUrl: 'https://yappy.mov/mac', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Turns a voice note into a finished vertical video with captions, pictures, music and sounds.', image: 'https://yappy.mov/og.jpg' },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QUESTIONS.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
]
writeFileSync('dist/index.html', page.replace('<!--app-->', render()).replace('<!--data-->', data.map(d => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('')))
writeFileSync('dist/make.html', readFileSync('dist/make.html', 'utf8').replace('<!--app-->', renderMake()))
rmSync('.ssr', { recursive: true, force: true })
console.log('pages written')
