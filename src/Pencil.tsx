import { useId, type CSSProperties } from 'react'

/** Every letter is a few strokes of a pencil, in the order a hand makes them. The writing line is y 0, small letters are 48 high, `w` is how far the hand moves on. */
const LETTERS: Record<string, { w: number; d: string[] }> = {
  T: { w: 62, d: ['M-3,-86 C16,-92 42,-91 67,-89', 'M33,-91 C32,-62 28,-28 27,1'] },
  h: { w: 45, d: ['M10,-97 C7,-64 5,-30 2,1 C6,-22 15,-44 27,-43 C39,-42 31,-14 34,-2 C36,3 41,0 45,-5'] },
  i: { w: 19, d: ['M6,-43 C5,-29 2,-14 5,-3 C7,2 12,0 15,-4', 'M9,-65 C10,-67 12,-66 11,-64'] },
  s: { w: 37, d: ['M31,-37 C24,-49 8,-45 9,-35 C10,-24 31,-25 29,-11 C27,2 8,2 0,-6'] },
  f: { w: 35, d: ['M37,-84 C32,-98 17,-95 15,-75 C13,-50 11,-22 8,3', 'M-3,-43 C8,-46 21,-46 31,-45'] },
  r: { w: 31, d: ['M5,-44 C5,-29 4,-14 2,1 C5,-20 13,-42 30,-41'] },
  e: { w: 40, d: ['M4,-21 C16,-21 32,-26 30,-37 C27,-49 7,-45 4,-24 C1,-3 17,5 36,-9'] },
  p: { w: 46, d: ['M7,-44 C6,-14 3,14 0,37', 'M6,-28 C13,-47 38,-49 37,-26 C36,-4 15,4 5,-7'] },
  a: { w: 45, d: ['M34,-38 C23,-49 4,-39 4,-19 C4,3 26,-2 33,-26 C33,-16 32,-3 38,-1 C41,0 44,-3 46,-6'] },
  d: { w: 47, d: ['M33,-35 C22,-48 3,-38 3,-18 C3,3 25,1 34,-22', 'M41,-97 C37,-64 33,-32 36,-6 C37,1 43,0 47,-5'] },
}
const GAP = 7, SPACE = 27
/** A hand never keeps the line: every letter sits a little higher or lower. */
const HOPS = [0, -2, 1, -1, 2, 0, -2, 1, 2, -1, 0, 1]

/** Written once with a pencil when the page opens: the words, then the arrow. `arrow` starts where the last letter ends. */
export function Pencil({ words, arrow, box, wait = 0, className = '' }: { words: string; arrow: string[]; box: [number, number, number, number]; wait?: number; className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, ''); let x = 0; const strokes: { d: string; at?: string; ms: number }[] = []
  ;[...words].forEach((c, k) => { const l = LETTERS[c]; if (!l) { x += SPACE; return } for (const d of l.d) strokes.push({ d, at: `translate(${x} ${HOPS[k % HOPS.length]})`, ms: d.length > 60 ? 120 : d.length > 34 ? 80 : 45 }); x += l.w + GAP })
  arrow.forEach((d, k) => strokes.push({ d, ms: k ? 90 : 380 }))
  let t = wait
  return (
    <svg className={`pencil ${className}`} viewBox={box.join(' ')} role="img" aria-label={words}>
      {/* Lead on paper: the edge is rough, and the paper shows through. */}
      <filter id={id} x="-4%" y="-12%" width="108%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="4" result="a" /><feDisplacementMap in="SourceGraphic" in2="a" scale="4" result="b" /><feTurbulence type="fractalNoise" baseFrequency=".2 .13" numOctaves="3" seed="11" result="c" /><feColorMatrix in="c" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.4 3.65" result="d" /><feComposite in="b" in2="d" operator="in" /></filter>
      <g filter={`url(#${id})`}>{strokes.map((s, k) => { const at = t; t += s.ms + 26; return <path key={k} d={s.d} transform={s.at} pathLength={1} style={{ '--at': `${at}ms`, '--ms': `${s.ms}ms` } as CSSProperties} /> })}</g>
    </svg>
  )
}
