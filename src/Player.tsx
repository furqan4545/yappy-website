import { useEffect, useRef } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { FILMS } from './facts'

/** The big player. The start page and the order page both open it. */
export function Player({ id, close }: { id: string | null; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = box.current!; if (id && !d.open) d.showModal(); if (!id && d.open) d.close() }, [id])
  return (
    <dialog ref={box} className="player" onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close() }} aria-label="Video">
      {id && <><video src={`/films/${id}.mp4`} poster={`/films/${id}.webp`} controls autoPlay playsInline aria-label={`${FILMS[id].look} video made from the voice note “${FILMS[id].said}”`} /><GlassButton size="lg" className="round close" aria-label="Close the video" icon={<HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />} onClick={close} /></>}
    </dialog>
  )
}
