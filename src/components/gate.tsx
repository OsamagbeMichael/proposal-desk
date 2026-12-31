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
      <fieldset className="mt-2 flex flex-wrap items-center gap-x-4 text-[0.95rem] font-bold md:gap-x-6 md:text-[max(0.95rem,1.2vw)] md:mt-[max(0.5rem,1.8vw)] ">
        <legend className="float-left mr-4 leading-11">Client writes in</legend>
        {([['en', 'English'], ['fr', 'French']] as const).map(([v, name]) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2"><input type="radio" name="lang" value={v} defaultChecked={v === 'en'} className="size-5 accent-ochre" /><span className="pt-0.5">{name}</span></label>
        ))}
      </fieldset>
      <button className="btn btn-pale mt-2 min-h-14 w-full px-7 text-xl md:w-auto md:text-[max(1.05rem,1.45vw)]" disabled={pending}>{pending ? 'Setting up the drill' : 'Drill for 20 answers'}</button>
      <p className="mt-3 text-base font-bold">This is a demo business I created. The system is real. Try it.</p>
      {error && <p role="alert" className="mt-3 font-bold text-mark">{error}</p>}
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
    <main className="min-h-[calc(100svh-5rem)] bg-ochre"><div className="wrap grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:py-16">
      <article lang={lang} className="page bg-white px-6 py-8 font-page text-lg leading-relaxed text-ink sm:px-12 sm:py-12">
        <p>{tender.client}, {tender.number}</p>
        <h2 className="mt-2 text-3xl leading-tight font-bold text-balance">{tender.title[lang]}</h2>
        <ol className="mt-6 grid list-decimal gap-3 pl-6">
          {lines.map((l) => <li key={l}>{found.includes(l) ? <mark>{l}</mark> : l}</li>)}
        </ol>
      </article>
      <div>
        <h1 className="loud text-4xl sm:text-6xl">{said === false ? 'No AI was used' : 'Stop: the client has a rule about AI'}</h1>
        <p className="mt-6 text-xl text-pretty">
          {said === false ? 'You chose to write this one by hand, so nothing was drafted.'
            : banned ? 'It looks like the client does not allow AI. Ask them before going further.'
            : 'You may use it, but the proposal must say so. If you go ahead, that line is added to the Word file for you.'}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {!banned && <button className="btn btn-ink min-h-14 text-lg" disabled={pending} onClick={() => decide(true)}>Say so, and draft the answers</button>}
          {said === false
            ? <button className="btn btn-line min-h-14 text-lg" disabled={pending} onClick={() => go(() => leaveDesk())}>Start again</button>
            : <button className="btn btn-line min-h-14 text-lg" disabled={pending} onClick={() => decide(false)}>Don&apos;t use AI</button>}
        </div>
        {error && <p role="alert" className="mt-3 font-bold text-check">{error}</p>}
      </div>
    </div></main>
  )
}
