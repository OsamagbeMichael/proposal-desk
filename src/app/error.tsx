'use client'
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap py-24">
      <h1 className="title">The desk didn&apos;t load</h1>
      <p className="mt-3">Try once more. If it still fails, the database may be asleep.</p>
      <button className="btn btn-main mt-6" onClick={reset}>Try again</button>
    </main>
  )
}
