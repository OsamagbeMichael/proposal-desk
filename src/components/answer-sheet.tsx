'use client'

import { useState } from 'react'
import { addClaim, approve, editClaim, keepClaim, removeClaim } from '@/app/actions'
import { firstName, rock } from '@/lib/looks'
import { blocks } from '@/lib/rules'
import type { Answer, Claim, Lang2, Proof } from '@/lib/types'

type Props = { answer: Answer; lang: Lang2; busy: boolean; openPage: string[]; near: Proof[]; problem: string | null; onChange: (a: Answer) => void; onOpen: (proof: Proof[], piece: string) => void; onApproved: () => void; onRetry: () => void }

export function AnswerSheet({ answer: a, lang, busy, openPage, near, problem, onChange, onOpen, onApproved, onRetry }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [words, setWords] = useState('')

  async function run(action: Promise<{ error?: string; answer?: Answer }>) {
    setSaving(true); setError(null)
    const done = await action.catch(() => ({ error: "That didn't save. Try again.", answer: undefined }))
    setSaving(false)
    if (done.error) setError(done.error)
    if (done.answer) onChange(done.answer)
    return !done.error
  }

  const stop = blocks(a.claims)
  const approved = a.state === 'approved'
  return (
    <section className="sheet px-4 py-8 sm:px-8 sm:py-10" aria-label={`Question ${a.no}`}>
      <h2 lang={a.no <= 20 ? lang : undefined} className="font-display text-2xl leading-snug font-extrabold text-pretty">{a.no}. {a.question}</h2>

      {a.state === 'waiting' && (problem ? (
        <div className="mt-5" role="status">
          <p>{problem}</p>
          {near.length > 0 && <ul className="mt-3 grid gap-1">{near.map((p) => <li key={p.passage}><button type="button" className="text-btn" onClick={() => onOpen([p], '')}>{p.short}, page {p.page}</button></li>)}</ul>}
          <button type="button" className="btn btn-line mt-4" onClick={onRetry}>Try again</button>
        </div>
      ) : <p className="mt-5 text-soft" role="status">{busy ? (a.no > 20 ? 'Reading the files. A new question can take half a minute.' : 'Reading the files.') : 'Waiting its turn.'}</p>)}

      <ul className="mt-6 grid gap-5">
        {a.claims.map((c, i) => (
          <li key={`${i}-${c.text}`}>
            {editing === i ? (
              <EditBox claim={c} saving={saving} onCancel={() => setEditing(null)} onSave={async (text) => { if (await run(editClaim(a.no, i, text))) setEditing(null) }} />
            ) : (
              <SentenceRow claim={c} lang={lang} approved={approved} open={c.proof.some((p) => openPage.includes(p.sentence))} saving={saving}
                onOpen={(file) => onOpen(c.proof.filter((p) => p.file === file), `${a.no}-${i}`)} onEdit={() => setEditing(i)}
                onRemove={() => run(removeClaim(a.no, i))} onKeep={() => run(keepClaim(a.no, i))} />
            )}
          </li>
        ))}
      </ul>

      {a.ask && !approved && (
        <div className="mt-6 bg-soil p-5 text-sheet">
          <p className="loud text-2xl text-ochre">{a.claims.length ? 'Partly on file' : 'Nothing on file'}</p>
          <p className="mt-1"><strong>Ask {firstName(a.ask.who)}:</strong> {a.ask.question}</p>
        </div>
      )}

      {(a.state === 'draft' || problem) && (
        <form className="mt-5" onSubmit={async (e) => { e.preventDefault(); if (await run(addClaim(a.no, words))) setWords('') }}>
          <label className="font-semibold" htmlFor="own">{a.claims.length ? 'Add a sentence yourself' : 'Write the answer yourself'}</label>
          <div className="mt-1.5 flex flex-wrap gap-2 sm:flex-nowrap">
            <input id="own" className="field" value={words} maxLength={600} onChange={(e) => setWords(e.target.value)} />
            <button className="btn btn-line shrink-0" disabled={saving || !words.trim()}>Add sentence</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mt-4 font-semibold text-check">{error}</p>}
      {a.state !== 'waiting' && (
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
          {approved
            ? <><p className="font-semibold">You approved this answer.</p><button type="button" className="btn btn-line" disabled={saving} onClick={() => run(approve(a.no, false))}>Take it back</button></>
            : <><button type="button" className="btn btn-ink" disabled={saving || !!stop} onClick={async () => { if (await run(approve(a.no, true))) onApproved() }}>Approve answer</button>{stop && a.claims.length > 0 && <p className="text-soft">{stop}</p>}</>}
        </div>
      )}

      {a.log.length > 0 && (
        <details className="mt-7">
          <summary className="cursor-pointer font-semibold">How this answer was made</summary>
          <ol className="mt-3 grid gap-2 text-[15px]">
            {a.log.map((s, i) => <li key={i} className={s.bad ? 'text-check' : ''}><strong>{s.what}.</strong> {s.detail}</li>)}
          </ol>
        </details>
      )}
    </section>
  )
}

function SentenceRow({ claim: c, lang, approved, open, saving, onOpen, onEdit, onRemove, onKeep }: { claim: Claim; lang: Lang2; approved: boolean; open: boolean; saving: boolean; onOpen: (file: string) => void; onEdit: () => void; onRemove: () => void; onKeep: () => void }) {
  // Two files can prove one sentence, and each must open. The sentence itself opens the first.
  const files = [...new Set(c.proof.map((p) => p.file))].map((file) => {
    const mine = c.proof.filter((p) => p.file === file), pages = [...new Set(mine.map((p) => p.page))]
    return { file, label: `${mine[0].short}, page ${pages.join(' and ')}` }
  })
  return (
    <div className="flex gap-4">
      <span aria-hidden className={`rock ${rock(c)} ${approved ? 'is-wet' : ''} mt-1 w-7 shrink-0 self-stretch overflow-hidden`}><span className="wet" /></span>
      <div className="min-w-0 flex-1">
        {files.length ? files.map(({ file, label }, i) => (
          <button key={file} type="button" onClick={(e) => { e.currentTarget.focus(); onOpen(file) }} className="group block min-h-8 w-full cursor-pointer text-left">
            {i === 0 && <span lang={lang} className="text-lg leading-normal text-pretty">{open ? <mark>{c.text}</mark> : c.text}</span>}
            <span className="mt-1 block text-[15px] font-semibold underline decoration-ink/30 underline-offset-4 group-hover:decoration-ink">{label}</span>
          </button>
        )) : <><p className="text-lg leading-normal">{c.text}</p><p className="mt-1 text-[15px] text-soft">Your words. No page proves them.</p></>}
        {c.flag && !c.ok && !approved && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-[15px] font-semibold text-check">{c.flag.note}</p>
            <button type="button" className="btn btn-line min-h-9 px-3 text-[15px]" disabled={saving} onClick={onKeep}>I checked, keep it</button>
          </div>
        )}
        {!approved && (
          <div className="mt-1 flex gap-4">
            <button type="button" className="text-btn font-normal" onClick={onEdit}>Edit</button>
            <button type="button" className="text-btn font-normal" disabled={saving} onClick={onRemove}>Remove</button>
          </div>
        )}
      </div>
    </div>
  )
}

function EditBox({ claim, saving, onSave, onCancel }: { claim: Claim; saving: boolean; onSave: (text: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(claim.text)
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(text) }}>
      <textarea autoFocus aria-label="Edit the sentence" className="field text-lg" rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onCancel() }} />
      <div className="mt-2 flex gap-2">
        <button className="btn btn-ink" disabled={saving}>Save sentence</button>
        <button type="button" className="btn btn-line" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
