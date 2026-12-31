'use client'

import { animate } from 'animejs'
import { useEffect, useRef } from 'react'
import { KIND_NAMES, niceDate } from '@/lib/looks'
import { CLOSES } from '@/lib/tender'
import type { FileView } from '@/lib/types'

export type Opened = { file: string; sentences: string[]; from: DOMRect | null }

/** The source, with the proving sentence marked. It grows out of the piece of core that was clicked. */
export function FilePage({ file, opened, onClose }: { file: FileView; opened: Opened; onClose: () => void }) {
  const pane = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = pane.current!
    close.current?.focus({ preventScroll: true })
    el.querySelector('mark')?.scrollIntoView({ block: 'center' })
    if (!opened.from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = el.getBoundingClientRect(), a = opened.from
    const inset = [a.top - box.top, box.right - a.right, box.bottom - a.bottom, a.left - box.left].map((n) => `${Math.max(0, Math.round(n))}px`).join(' ')
    const grow = animate(el, { clipPath: [`inset(${inset} round 4px)`, 'inset(0px 0px 0px 0px round 6px)'], duration: 480, ease: 'out(4)', onComplete: () => { el.style.clipPath = '' } })
    return () => { grow.revert() }
  }, [opened])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])

  const pages = [...new Set(file.passages.map((p) => p.page))]
  const expired = file.validUntil !== null && file.validUntil < CLOSES
  return (
    <section ref={pane} role="dialog" aria-label={file.title} className="page fixed inset-0 z-20 flex flex-col bg-[#dfe4dd] text-ink lg:absolute lg:rounded-md">
      <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div>
          <h2 className="text-lg leading-snug font-bold">{file.title}</h2>
          <p className="text-sm text-soft">{KIND_NAMES[file.kind]}, {niceDate(file.dated)}{expired && <strong className="text-check">. Expired on {niceDate(file.validUntil!)}</strong>}</p>
        </div>
        <button ref={close} type="button" onClick={onClose} className="btn btn-ink shrink-0">Back to the box</button>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 sm:px-5" tabIndex={0} aria-label="Pages">
        {pages.map((n) => (
          <article key={n} lang={file.lang} className="mb-4 bg-white px-6 py-7 font-page text-[17px] leading-relaxed shadow-sm sm:px-10">
            {file.passages.filter((p) => p.page === n).map((p) => (
              <div key={p.id} className="mb-5">
                <h3 className="mb-1 text-lg font-bold">{p.heading}</h3>
                <p>
                  {p.sentences.map((s, i) => <span key={i}>{opened.sentences.includes(s) ? <mark>{s}</mark> : s} </span>)}
                </p>
                {p.held.map((h) => (
                  <div key={h} className="mt-3">
                    <p className="text-soft line-through">{h}</p>
                    <p lang="en" className="mt-1 font-sans text-sm font-semibold text-check">Held back. This line gives orders to an AI, so it was never searched or sent.</p>
                  </div>
                ))}
              </div>
            ))}
            <p lang="en" className="text-right text-sm text-soft">Page {n} of {pages.length}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
