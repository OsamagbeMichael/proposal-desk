import rowWet from '@/pictures/row-wet.jpg'

/** The measured result, as 60 pieces of core. The three wrong answers are three empty places. */
const RIGHT = 57, ALL = 60

export function Tested() {
  return (
    <section className="wrap py-24 sm:py-36">
      <h2 className="title">It got three wrong</h2>
      <div aria-hidden className="mt-12 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:mt-16 lg:grid-cols-[repeat(60,minmax(0,1fr))]">
        {Array.from({ length: ALL }, (_, i) => <span key={i} className={`h-12 rounded-[3px] sm:h-24 ${i < RIGHT ? '' : 'border border-ink/50'}`} style={i < RIGHT ? { background: `url(${rowWet.src}) ${(i % 20) * 5.1}% 0 / auto 100%` } : undefined} />)}
      </div>
      <div className="mt-10 grid gap-6 text-lg text-pretty lg:grid-cols-2 lg:gap-16">
        <p className="max-w-[34rem] text-2xl leading-snug font-display">The other {RIGHT} of {ALL} test answers were right. All 11 questions with no proof on file stayed empty, and nothing was made up.</p>
        <p className="max-w-[40rem] text-soft">The three misses overlooked a page or asked for something already on file. The first run got 45 right, and these are the same questions after fixes. An AI wrote the test questions and the expected answers.</p>
      </div>
    </section>
  )
}
