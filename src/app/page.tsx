import Image from 'next/image'
import { AiRule, StartForm } from '@/components/gate'
import { Tested } from '@/components/tested'
import { Wet } from '@/components/wet'
import { Workbench } from '@/components/workbench'
import { currentDesk, loadDesk, loadFiles } from '@/lib/desk'
import cut from '@/pictures/core-cut.webp'
import hero from '@/pictures/core-hero.jpg'

export default async function Page() {
  const desk = await currentDesk()
  return (
    <>
      {!desk ? <Start /> : !desk.aiAllowed ? <AiRule lang={desk.lang} said={desk.aiAllowed} /> : <Workbench desk={await loadDesk(desk)} files={await loadFiles()} />}
      <footer className="deep bg-night text-dim"><p className="wrap py-8 text-[15px]">{desk && 'This is a demo business I created. The system is real. '}Nothing is sent to anyone. A Bytes and Blueprints demo.</p></footer>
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
      <div className="still">
        <Image src={hero} alt="A length of banded rock core on a pale table" priority placeholder="blur" sizes="(max-width: 640px) 220vw, 100vw" />
        <div className="wrap relative">
          <header className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 py-6">
            <p className="name">Quiet Ground</p>
            <p className="text-[15px]">This is a demo business I created. The system is real.</p>
          </header>
          <h1 className="display"><span>Show me</span> <span className="rise"><span>the page</span></span></h1>
          <div className="intro">
          <p className="max-w-[35rem] text-lg leading-normal text-pretty sm:text-xl">A client asks 20 questions before hiring an engineering firm. This AI drafts the answers from the firm&apos;s own files, and shows the page behind each sentence.</p>
          <StartForm />
          </div>
        </div>
        {/* The same stone again, cut out, so the headline can stand behind it. */}
        <Image className="front" src={cut} alt="" loading="eager" sizes="100vw" />
      </div>

      <section className="bg-sheet">
        <div className="wrap grid items-center gap-12 py-24 sm:py-36 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="title">Go on, check it</h2>
            <p className="mt-6 max-w-[32rem] text-lg text-soft">Click any sentence and the page behind it opens, with the line marked. If the page doesn&apos;t say it, the answer can&apos;t either. Where the files have nothing, the answer stays empty and names the person to ask.</p>
          </div>
          <figure className="rounded-lg bg-white px-7 py-9 font-page text-[1.2rem] leading-relaxed shadow-[0_30px_60px_-30px_rgb(24_23_22/0.35)] sm:px-14 sm:py-14">
            <h3 className="text-2xl font-semibold">Field work</h3>
            <p className="mt-3"><mark>We drilled six boreholes to depths of 9 m to 18 m.</mark> Vane shear tests were done every 1.5 m in the clay, and two monitoring wells were installed.</p>
            <figcaption className="mt-8 font-sans text-[15px] text-soft">Alder Reach pumping station, page 1</figcaption>
          </figure>
        </div>
      </section>

      <section className="deep bg-night text-sheet">
        <div className="wrap grid gap-6 pt-24 pb-4 sm:pt-36 lg:grid-cols-2 lg:items-end lg:gap-20">
          <h2 className="title">Just add water</h2>
          <p className="max-w-[34rem] text-lg text-dim lg:pb-2">Geologists wet rock core to see its true colour. Here, dry core is a draft, and wet core is an answer a person has approved. Drag the handle to try it.</p>
        </div>
        <Wet />
        <div className="wrap pt-10 pb-24 sm:pb-36">
          <h2 className="sr-only">Who does what</h2>
          <dl className="grid gap-10 md:grid-cols-3 md:gap-12">
            {parts.map(([who, what]) => <div key={who} className="border-t border-sheet/25 pt-5"><dt className="text-2xl font-display">{who}</dt><dd className="mt-3 max-w-[26rem] text-pretty text-dim">{what}</dd></div>)}
          </dl>
        </div>
      </section>

      <Tested />
    </main>
  )
}
