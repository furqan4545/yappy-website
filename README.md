# yappy.mov

The website of [Yappy.mov](https://yappy.mov): you talk into your phone, and a finished video comes back.

![Yappy, a blue fluffy toy, next to a phone playing a finished video](public/og.jpg)

Two pages, built with Vite, React 19, Tailwind CSS 4 and [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass). The finished pages are
written into the HTML when they are built, so they can be read before any script runs.

## Run it

```bash
npm install
npm run dev
```

`npm run build` checks the types, builds, and writes the pages into `dist/`. Needs Node 22.18 or newer.

On Vercel the build stops when `VITE_GOOGLE` is missing. It is the Google client ID for signing in, and it isn't a secret. On your own computer it builds without it, only signing in doesn't work then.

## Where things are

- `src/App.tsx`: the page, section by section. Nothing on it moves because somebody scrolls
- `src/Story.tsx`: one voice note becomes its film, again and again. The words, cuts and pictures of that film are in `src/gym.ts` and `public/scenes/`
- `src/Night.tsx`: the phone next to sleeping Yappy
- `src/Screens.tsx`: the app's screens, drawn with the app's own measures. Change them when the app changes
- `src/Pencil.tsx`: the handwriting over the two buttons, letter by letter
- `src/Make.tsx`: the page where a video is ordered (`/make`), with `src/orders.ts` (talks to the order server) and `src/voice.ts` (records and reads recordings)
- `src/facts.ts`: the videos, the questions and the credits, and `IPHONE`: put the App Store address in there as soon as Apple has approved the app
- `public/mac.html`, `public/iphone.html`: where people get the apps. The code of the apps is at [yappy-mov](https://github.com/furqan4545/yappy-mov)
- `src/index.css`: all colours and sizes
- `tools-assets.py`: turns the 3D pictures of the toy into the light files the page loads

## Licence

The code is [MIT](LICENSE). Yappy, the name and the videos are not: see [ASSETS.md](ASSETS.md).
