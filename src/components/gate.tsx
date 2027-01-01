'use client'

import { useEffect, useState, useTransition } from 'react'
import { decideAi, leaveDesk, startDesk } from '@/app/actions'
import { aiClauses, bansAi } from '@/lib/rules'
import { tender, type Lang } from '@/lib/tender'

export function StartForm() {
  const [pending, go] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return (
    <form action={(data) => go(async () => { const r = await startDesk(data.get('lang') === 'fr' ? 'fr' : 'en'); if (r.error) setError(r.error) })}>
      <fieldset className="mt-8 flex flex-wrap items-center gap-x-6">
        <legend className="float-left mr-6 w-full leading-9 sm:w-auto sm:leading-11">The client writes in</legend>
        {([['en', 'English'], ['fr', 'French']] as const).map(([v, name]) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2.5"><input type="radio" name="lang" value={v} defaultChecked={v === 'en'} className="size-4.5 accent-ink" />{name}</label>
        ))}
      </fieldset>
      <button className="start btn btn-main mt-3 min-h-14 px-8 text-lg" disabled={pending}>{pending ? 'Opening the desk' : 'Draft the 20 answers'}</button>
      {error && <p role="alert" className="mt-3 font-medium">{error}</p>}
    </form>
  )
}

/** Stops before anything is drafted when the client's document talks about AI. A person decides. */
export function AiRule({ lang, said }: { lang: Lang; said: boolean | null }) {
  const [pending, go] = useTransition()
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { scrollTo(0, 0) }, []) // the page before this one was longer
  const lines = tender.rules[lang], found = aiClauses(lines), banned = found.some(bansAi)
  const decide = (yes: boolean) => go(async () => { const r = await decideAi(yes); if (r.error) setError(r.error) })
  return (
    <main className="min-h-[calc(100svh-5rem)] bg-paper"><p className="name wrap py-6">Quiet Ground</p><div className="wrap grid items-center gap-12 py-8 lg:grid-cols-2 lg:gap-20 lg:py-14">
      <article lang={lang} className="page rounded-lg bg-white px-6 py-8 font-page text-lg leading-relaxed text-ink shadow-[0_30px_60px_-30px_rgb(24_23_22/0.35)] sm:px-14 sm:py-14 lg:order-last">
        <p>{tender.client}, {tender.number}</p>
        <h2 className="mt-2 text-3xl leading-tight font-bold text-balance">{tender.title[lang]}</h2>
        <ol className="mt-6 grid list-decimal gap-3 pl-6">
          {lines.map((l) => <li key={l}>{found.includes(l) ? <mark>{l}</mark> : l}</li>)}
        </ol>
      </article>
      <div>
        <h1 className="title">{said === false ? 'No AI was used' : `Hold on. Read rule ${lines.indexOf(found[0]) + 1}.`}</h1>
        <p className="mt-6 max-w-[34rem] text-xl leading-normal text-pretty">
          {said === false ? 'You chose to write this one by hand, so nothing was drafted.'
            : banned ? 'It looks like the client does not allow AI. Ask them before going further.'
            : 'The client allows AI, but the proposal must say so. If you go ahead, that line is added to the Word file for you.'}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {!banned && <button className="btn btn-main min-h-14 text-lg" disabled={pending} onClick={() => decide(true)}>Say so, and draft the answers</button>}
          {said === false
            ? <button className="btn btn-line min-h-14 text-lg" disabled={pending} onClick={() => go(() => leaveDesk())}>Start again</button>
            : <button className="btn btn-line min-h-14 text-lg" disabled={pending} onClick={() => decide(false)}>Don&apos;t use AI</button>}
        </div>
        {error && <p role="alert" className="mt-3 font-medium text-check">{error}</p>}
      </div>
    </div></main>
  )
}
