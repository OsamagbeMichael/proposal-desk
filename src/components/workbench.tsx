'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { askOwn, leaveDesk } from '@/app/actions'
import { KIND_NAMES } from '@/lib/looks'
import { recovery } from '@/lib/rules'
import { questions, tender } from '@/lib/tender'
import { KINDS, type Answer, type Desk, type FileView, type Proof } from '@/lib/types'
import { AnswerSheet } from './answer-sheet'
import { Edge } from './edge'
import { FilePage, type Opened } from './file-page'
import { Tray } from './tray'

type Trouble = Record<number, { problem: string; near: Proof[] }>

export function Workbench({ desk, files }: { desk: Desk; files: FileView[] }) {
  const [answers, setAnswers] = useState(desk.answers)
  const [selected, setSelected] = useState(1)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [busy, setBusy] = useState<number[]>([])
  const [trouble, setTrouble] = useState<Trouble>({})
  const sheet = useRef<HTMLDivElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  const put = useCallback((a: Answer) => setAnswers((all) => (all.some((x) => x.no === a.no) ? all.map((x) => (x.no === a.no ? a : x)) : [...all, a])), [])

  const drill = useCallback(async (no: number) => {
    setBusy((b) => [...b, no])
    setTrouble((t) => Object.fromEntries(Object.entries(t).filter(([k]) => Number(k) !== no)))
    const started = Date.now()
    const got = await fetch('/api/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ no }) }).then((r) => r.json()).catch(() => ({ error: 'No connection. Try again.' }))
    // Recorded answers come back at once. A short beat lets the eye follow one core before the next.
    await new Promise((done) => setTimeout(done, Math.max(0, 420 - (Date.now() - started))))
    setBusy((b) => b.filter((n) => n !== no))
    if (got.answer) put(got.answer)
    else setTrouble((t) => ({ ...t, [no]: { problem: got.error ?? 'Something went wrong. Try again.', near: got.near ?? [] } }))
  }, [put])

  // Two drills at a time, in order, never the same hole twice (also not when React runs this twice in development).
  const begun = useRef(false)
  useEffect(() => { scrollTo(0, 0) }, [])
  useEffect(() => {
    if (begun.current) return
    begun.current = true
    const queue = desk.answers.filter((a) => a.state === 'waiting').map((a) => a.no)
    for (let i = 0; i < 2; i++) void (async () => { for (let no = queue.shift(); no; no = queue.shift()) await drill(no) })()
  }, [desk.answers, drill])

  function select(no: number) {
    setSelected(no); setOpened(null)
    if (matchMedia('(max-width: 1023px)').matches) sheet.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  function openPage(proof: Proof[], piece: string) {
    lastFocus.current = document.activeElement as HTMLElement
    setOpened({ file: proof[0].file, sentences: proof.map((p) => p.sentence), from: document.querySelector(`[data-piece="${piece}"]`)?.getBoundingClientRect() ?? null })
  }
  const close = useCallback(() => { setOpened(null); lastFocus.current?.focus({ preventScroll: true }) }, [])
  function next() {
    const open = answers.filter((a) => a.state !== 'approved' && a.no !== selected)
    const after = open.find((a) => a.no > selected) ?? open[0]
    // stay a moment, so the row can be seen turning wet
    setTimeout(() => {
      if (after) { setSelected((now) => (now === selected ? after.no : now)); setOpened(null) }
      // The approve button is gone, so give the keyboard its place back.
      if (document.activeElement === document.body) sheet.current?.focus({ preventScroll: true })
    }, 900)
  }

  const client = answers.filter((a) => a.no <= questions.length)
  const approved = client.filter((a) => a.state === 'approved').length
  const filled = recovery(client)
  const current = answers.find((a) => a.no === selected)!
  const file = opened && files.find((f) => f.slug === opened.file)
  return (
    <main>
      <header className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-4 pt-5 pb-2 lg:flex-nowrap">
        <div>
          <p className="font-display text-lg font-black" style={{ fontStretch: '130%' }}>Quiet Ground</p>
          <h1 className="loud mt-2 text-2xl sm:text-3xl xl:text-4xl">{tender.title[desk.lang]}</h1>
          <p className="mt-3">{tender.client}. You are Maren, the partner.</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2">
          <p aria-live="polite" className="font-bold tabular-nums">{approved} of {client.length} approved{filled !== null && `. Recovery ${filled}%`}</p>
          <a className={`btn ${approved === client.length ? 'btn-ink' : 'btn-line'}`} href="/export" download>Download Word file</a>
        </div>
      </header>

      <Edge className="text-soil" />
      <div className="deep bg-soil">
        <div className="mx-auto grid max-w-[1700px] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0">
            <div className="relative">
              <Tray answers={answers} selected={selected} onSelect={select} />
              {opened && file && <FilePage key={`${opened.file}-${opened.sentences.join()}`} file={file} opened={opened} onClose={close} />}
            </div>
            <OwnQuestion onAsked={(a) => { put(a); select(a.no); void drill(a.no) }} />
          </div>
          <div ref={sheet} tabIndex={-1} className="min-w-0 lg:sticky lg:top-0 lg:max-h-dvh lg:self-stretch lg:overflow-y-auto lg:bg-sheet">
            <AnswerSheet key={selected} answer={current} lang={desk.lang} busy={busy.includes(selected)} openPage={opened?.sentences ?? []}
              near={trouble[selected]?.near ?? []} problem={trouble[selected]?.problem ?? null} onChange={put} onOpen={openPage} onApproved={next} onRetry={() => void drill(selected)} />
          </div>
        </div>
        <Edge className="text-cobalt" turn={1} />
      </div>

      <section className="deep bg-cobalt text-sheet">
        <div className="wrap py-14 sm:py-20">
          <h2 className="title">The firm&apos;s files</h2>
          <div className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-5">
            {KINDS.map((kind) => (
              <div key={kind}>
                <h3 className="font-display text-lg font-extrabold"><span aria-hidden className={`rock rock-${kind} is-wet snap-1 mb-3 block h-14`}><span className="wet" /></span>{KIND_NAMES[kind]}</h3>
                <ul className="mt-1">
                  {files.filter((f) => f.kind === kind).map((f) => (
                    <li key={f.slug}><button type="button" className="inline-flex min-h-9 cursor-pointer items-center text-left underline decoration-sheet/40 underline-offset-4 hover:decoration-sheet"
                      onClick={(e) => { lastFocus.current = e.currentTarget; setOpened({ file: f.slug, sentences: [], from: null }); if (matchMedia('(min-width: 1024px)').matches) scrollTo({ top: 0 }) }}>{f.short}</button></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <form action={leaveDesk} className="mt-12"><button className="btn btn-floor">Start again</button></form>
        </div>
        <Edge className="text-soil" turn={2} />
      </section>
    </main>
  )
}

function OwnQuestion({ onAsked }: { onAsked: (a: Answer) => void }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  return (
    <form className="px-4 pt-6 pb-10 text-sheet sm:px-8" onSubmit={async (e) => {
      e.preventDefault(); setSending(true); setError(null)
      const done = await askOwn(text).catch(() => ({ error: 'No connection. Try again.', answer: undefined }))
      setSending(false)
      if (done.answer) { setText(''); onAsked(done.answer) } else setError(done.error ?? 'Try again.')
    }}>
      <label htmlFor="ask" className="font-display text-xl font-extrabold">Ask the files your own question</label>
      <div className="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
        <input id="ask" className="field" maxLength={300} placeholder="Have you worked near a railway?" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-floor shrink-0" disabled={sending || !text.trim()}>Search the files</button>
      </div>
      {error && <p role="alert" className="mt-2 font-semibold text-mark">{error}</p>}
    </form>
  )
}
