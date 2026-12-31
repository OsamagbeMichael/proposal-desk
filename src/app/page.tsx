import { Edge } from '@/components/edge'
import { AiRule, StartForm } from '@/components/gate'
import { Poster } from '@/components/poster'
import { Tested } from '@/components/tested'
import { Workbench } from '@/components/workbench'
import { currentDesk, loadDesk, loadFiles } from '@/lib/desk'

export default async function Page() {
  const desk = await currentDesk()
  return (
    <>
      {!desk ? <Start /> : !desk.aiAllowed ? <AiRule lang={desk.lang} said={desk.aiAllowed} /> : <Workbench desk={await loadDesk(desk)} files={await loadFiles()} />}
      <footer className="deep bg-soil text-sheet"><p className="wrap pt-6 pb-8">{desk && 'This is a demo business I created. The system is real. '}Nothing is sent to anyone. A Bytes and Blueprints demo.</p></footer>
    </>
  )
}

const parts = [
  ['The AI', "Reads the pages the search found and drafts each sentence, with the line that proves it."],
  ['Fixed rules', "Remove any sentence whose quote, number, date or name isn't on that page, and mark papers that have expired."],
  ['The partner', 'Opens the proof, edits, and approves. Only approved answers reach the Word file.'],
]

function Start() {
  return (
    <main>
      <Poster>
        <div className="text-[1.35rem] leading-tight font-extrabold md:text-[max(1rem,2.05vw)]">
          <p>20 client questions.</p>
          <p>Every answer has to come out of our own ground.</p>
        </div>
        <StartForm />
      </Poster>
      <p className="absolute top-3 left-4 font-display text-xl leading-none font-black md:top-[2.6vw] md:left-[2.5vw] md:text-[2.4vw]" style={{ fontStretch: '130%' }}>Quiet Ground</p>
      <div className="deep bg-cobalt text-sheet">
        <section className="wrap py-16 sm:py-24">
          <h2 className="title">Who does what</h2>
          <dl className="mt-8 grid gap-8 text-lg md:grid-cols-3 md:gap-12">
            {parts.map(([who, what]) => <div key={who}><dt className="loud text-2xl text-ochre">{who}</dt><dd className="mt-2 text-pretty">{what}</dd></div>)}
          </dl>
        </section>
        <Edge className="text-orange" turn={1} />
      </div>
      <div className="bg-orange"><Tested /><Edge className="text-soil" turn={2} /></div>
    </main>
  )
}
