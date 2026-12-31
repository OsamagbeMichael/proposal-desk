/** Walks the client's 20 questions through the running site, in both languages, and says if any needed a live AI. Start the site first. Run: npm run walk */
import postgres from 'postgres'
import { questions } from '../src/lib/tender.ts'

const site = process.env.SITE ?? 'http://localhost:3092'
const sql = postgres(process.env.DATABASE_URL!, { max: 2 })
let bad = 0
for (const lang of ['en', 'fr'] as const) {
  const [{ id }] = await sql`insert into desks (lang, ai_allowed) values (${lang}, true) returning id`
  await sql`insert into answers ${sql(questions.map((q, i) => ({ desk_id: id, no: i + 1, short: q.short, question: q[lang] })))}`
  const started = Date.now()
  const got = await Promise.all(questions.map(async (_, i) => {
    const r = await fetch(`${site}/api/draft`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: `proposal=${id}` }, body: JSON.stringify({ no: i + 1 }) })
    const { answer, error } = await r.json()
    return { no: i + 1, ok: r.ok && !JSON.stringify(answer.log).includes('Live, in'), error, blank: answer?.claims.length === 0, flagged: !!answer?.claims.some((c: { flag: unknown }) => c.flag) }
  }))
  const failed = got.filter((g) => !g.ok)
  bad += failed.length
  console.log(`${lang}: ${got.length - failed.length} of 20 without a live AI, in ${Date.now() - started} ms. Blank: ${got.filter((g) => g.blank).map((g) => g.no)}. With something to check: ${got.filter((g) => g.flagged).map((g) => g.no)}.`)
  for (const f of failed) console.log(`   question ${f.no}: ${f.error ?? 'asked the live AI'}`)
  await sql`delete from desks where id = ${id}`
}
await sql.end()
process.exit(bad ? 1 : 0)
