# yappy.mov

The website of [Yappy.mov](https://yappy.mov): you talk into your phone, and a finished video comes back.

![Yappy, a blue fluffy toy, next to a phone playing a finished video](public/og.jpg)

One page, built with Vite, React 19, Tailwind CSS 4 and [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass). The finished page is
written into the HTML when it is built, so it can be read before any script runs.

## Run it

```bash
npm install
npm run dev
```

`npm run build` checks the types, builds, and writes the page into `dist/`. Needs Node 22.18 or newer.

## Where things are

- `src/App.tsx`: every section, from the talking toy to the scene that stays while you scroll
- `src/facts.ts`: the videos, the questions and the credits
- `src/index.css`: all colours and sizes
- `src/mouth.ts`: how far Yappy's mouth is open, 20 times a second, made from the loudness of the voice
- `tools-assets.py`: turns the 3D pictures of the toy into the light files the page loads

## Licence

The code is [MIT](LICENSE). Yappy, the name and the videos are not: see [ASSETS.md](ASSETS.md).
