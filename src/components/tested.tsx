/** The measured result, as 60 pieces of core. The three wrong answers are three holes. */
const RIGHT = 57, ALL = 60, kinds = ['project', 'certificate', 'proposal', 'cv', 'manual']

export function Tested() {
  return (
    <section className="wrap py-16 sm:py-24">
      <h2 className="title">{RIGHT} of {ALL} answers were right</h2>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
        <div aria-hidden className="grid grid-cols-12 gap-1.5 sm:gap-2.5">
          {Array.from({ length: ALL }, (_, i) => i < RIGHT
            ? <span key={i} className={`rock is-wet rock-${kinds[(i * 7 + Math.floor(i / 12)) % 5]} aspect-square overflow-hidden rounded-full`}><span className="wet" /></span>
            : <span key={i} className="aspect-square rounded-full border-3 border-dashed border-ink" />)}
        </div>
        <div className="space-y-4 text-lg text-pretty">
          <p className="text-xl font-semibold">All 11 questions with no proof on file stayed empty, and nothing was made up.</p>
          <p>The three misses overlooked a page or asked for something already on file. The first run got 45 right, and these are the same questions after fixes. An AI wrote the test questions and the expected answers.</p>
        </div>
      </div>
    </section>
  )
}
