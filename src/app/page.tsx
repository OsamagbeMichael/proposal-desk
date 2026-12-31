import { AiRule, StartForm } from '@/components/gate'
import { Tray } from '@/components/tray'
import { Workbench } from '@/components/workbench'
import { currentDesk, loadDesk, loadFiles } from '@/lib/desk'
import { questions } from '@/lib/tender'
import type { Claim, Kind } from '@/lib/types'

export default async function Page() {
  const desk = await currentDesk()
  return (
    <>
      {!desk ? <Start /> : !desk.aiAllowed ? <AiRule lang={desk.lang} said={desk.aiAllowed} /> : <Workbench desk={await loadDesk(desk)} files={await loadFiles()} />}
      <footer className="wrap pt-12 pb-8 text-dust">This is a demo business I created. The system is real. Nothing is sent to anyone. A Bytes and Blueprints demo.</footer>
    </>
  )
}

// A picture of a finished box for the first screen. One letter is one sentence and its kind of file.
const picture = ['pp', 'cc', 'cc', 'c!', 'mvv', 'p', 'jjjj', 'jj?', 'jjj', 'jjv', 'cc', 'mmm', '', 'c!?', 'mmj', 'mmmm', 'pp', 'vj', '', '']
const kinds: Record<string, Kind> = { p: 'proposal', c: 'certificate', m: 'manual', v: 'cv', j: 'project' }
const sample = questions.map((q, i) => {
  const letters = [...picture[i]].filter((l) => l in kinds)
  const claims: Claim[] = letters.map((l, n) => ({ text: 'x'.repeat(60 + ((i * 37 + n * 53) % 80)), proof: [{ passage: 0, file: '', short: '', kind: kinds[l], page: 1, sentence: '' }], flag: picture[i].includes('!') ? { type: 'expired', note: '' } : null, ok: false }))
  const gap = !claims.length || picture[i].includes('?')
  return { no: i + 1, short: q.short, state: !gap && !picture[i].includes('!') && i < 12 ? 'approved' as const : 'draft' as const, claims, ask: gap ? { who: ['Maren', 'Tom'][i % 2], question: '' } : null }
})

const parts = [
  ['The AI', "Reads the pages the search found and drafts each sentence, with the line that proves it."],
  ['Fixed rules', "Remove any sentence whose quote, number, date or name isn't on that page, and mark papers that have expired."],
  ['The partner', 'Opens the proof, edits, and approves. Only approved answers reach the Word file.'],
]

function Start() {
  return (
    <main className="wrap">
      <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-14 lg:pt-12">
        <div>
          <h1 className="text-5xl leading-[1.04] font-bold tracking-tight text-balance xl:text-6xl">20 client questions, answered from the firm&apos;s own files</h1>
          <p className="mt-5 text-xl text-pretty">Every sentence opens the page that proves it. Where there is no proof, the row stays empty.</p>
          <p className="mt-3 text-lg text-pretty text-dust">You are Maren, partner at Quiet Ground, a small firm that drills and tests the ground before anyone builds on it.</p>
          <div className="mt-7"><StartForm /></div>
        </div>
        <div aria-hidden><Tray answers={sample} slim /></div>
      </div>
      <section className="mt-16">
        <h2 className="text-3xl font-bold">Who does what</h2>
        <dl className="mt-5 grid gap-6 text-lg md:grid-cols-3 md:gap-10">
          {parts.map(([who, what]) => <div key={who}><dt className="font-bold">{who}</dt><dd className="mt-1 text-pretty text-dust">{what}</dd></div>)}
        </dl>
      </section>
      <section className="mt-14 max-w-3xl">
        <h2 className="text-3xl font-bold">How it did when tested</h2>
        <p className="mt-3 text-lg text-pretty">57 of 60 answers were right. All 11 questions with no proof on file stayed empty, and nothing was made up.</p>
        <p className="mt-3 text-lg text-pretty text-dust">The three misses overlooked a page or asked for something already on file. The first run got 45 right, and these are the same questions after fixes. An AI wrote the test questions and the expected answers.</p>
      </section>
    </main>
  )
}
