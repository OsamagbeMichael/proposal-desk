/** Are the answers right? Uses recorded answers for the client's questions, and asks the AI the new ones. Run: npm run score:answers
 *  Add -- --client to score only the recorded ones (no AI). Add -- --read to print every answer. */
import postgres from 'postgres'
import { answerSchema, askAi } from '../src/lib/ai.ts'
import { draftAnswer, type Drafted } from '../src/lib/draft.ts'
import { toNumbers } from '../src/lib/meaning.ts'
import { recordedAnswer } from '../src/lib/recorded.ts'
import { questions } from '../src/lib/tender.ts'
import vectors from '../src/lib/vectors.json' with { type: 'json' }
import { fresh, labels, type Case } from './cases.ts'

const sql = postgres(process.env.DATABASE_URL!, { max: 4 })
const cases: Case[] = [
  ...questions.flatMap((q, i) => [{ ...labels[i], q: q.en, set: 'client' as const }, { ...labels[i], q: q.fr, fr: true, set: 'client' as const }]),
  ...(process.argv.includes('--client') ? [] : fresh),
]
// one at a time, as in the demo: this small model gives slightly different numbers for a batch
const numbers: number[][] = []
for (const c of cases) numbers.push((vectors as Record<string, number[]>)[c.q] ?? (await toNumbers('query', [c.q]))[0])
const queue = cases.map((c, i) => ({ c, i }))
const got: { c: Case; d?: Drafted; misses: string[] }[] = []
const french = /\b(le|la|les|des|nous|est|sont|une?|du|en|et)\b/i
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { c, i } = job
    try {
      const d = await draftAnswer(sql, { question: c.q, lang: c.fr ? 'fr' : 'en', numbers: numbers[i] }, async (prompt) => {
        const saved = answerSchema.safeParse(recordedAnswer(prompt))
        return { answer: saved.success ? saved.data : await askAi(prompt), from: '' }
      })
      const text = d.claims.map((x) => x.text).join(' ')
      const is = !d.claims.length ? 'none' : d.ask ? 'part' : 'full'
      got[i] = { c, d, misses: [
        ...(is !== c.want ? [`is ${is}, want ${c.want}`] : []),
        ...(c.must ?? []).filter((m) => is !== 'none' && !m.test(text)).map((m) => `no ${m}`),
        ...(c.never?.test(text) ? ['MADE UP'] : []),
        ...(c.fr && text && !french.test(text) ? ['not in French'] : []),
      ] }
    } catch (error) { got[i] = { c, misses: [`FAILED ${error instanceof Error ? error.message : error}`] } }
  }
}))
for (const g of got) {
  if (!g.misses.length && !process.argv.includes('--read')) continue
  console.log(`${g.misses.length ? 'MISS' : 'ok  '} ${g.c.q}${g.misses.length ? `  [${g.misses.join('; ')}]` : ''}`)
  for (const x of g.d?.claims ?? []) console.log(`       ${x.text}  {${x.proof.map((p) => `${p.file} p${p.page}`).join(', ')}}${x.flag ? ` (${x.flag.type})` : ''}`)
  if (g.d?.ask) console.log(`       ASK ${g.d.ask.who}: ${g.d.ask.question}`)
  for (const x of g.d?.dropped ?? []) console.log(`       DROPPED ${x.text} (${x.why})`)
}
for (const set of ['client', 'new'] as const) {
  const mine = got.filter((g) => g.c.set === set)
  if (!mine.length) continue
  const blank = mine.filter((g) => g.c.want === 'none')
  console.log(`\n${set}: ${mine.filter((g) => !g.misses.length).length} of ${mine.length} right. No answer in the files and left blank: ${blank.filter((g) => g.d && !g.d.claims.length).length} of ${blank.length}. Wrongly blank: ${mine.filter((g) => g.c.want !== 'none' && g.d && !g.d.claims.length).length}. Made up: ${mine.filter((g) => g.misses.includes('MADE UP')).length}. Sentences removed by code: ${mine.reduce((s, g) => s + (g.d?.dropped.length ?? 0), 0)} of ${mine.reduce((s, g) => s + (g.d ? g.d.dropped.length + g.d.claims.length : 0), 0)}.`)
}
await sql.end()
