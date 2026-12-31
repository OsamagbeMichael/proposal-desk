/** Does the search find the right pages? No AI writes anything here. Run: npm run score:search */
import postgres from 'postgres'
import { readArchive } from '../src/lib/archive.ts'
import { toNumbers } from '../src/lib/meaning.ts'
import { search, type Method } from '../src/lib/search.ts'
import { questions } from '../src/lib/tender.ts'
import vectors from '../src/lib/vectors.json' with { type: 'json' }
import { fresh, labels, type Case } from './cases.ts'

const sql = postgres(process.env.DATABASE_URL!, { max: 4 })
const passages = readArchive().flatMap((f) => f.passages)
const idsFor = (words: string) => {
  const hit = passages.filter((p) => p.sentences.some((s) => s.includes(words))).map((p) => p.id)
  if (hit.length !== 1) throw new Error(`"${words}" is in ${hit.length} passages, it should be in exactly one`)
  return hit[0]
}
const cases: Case[] = [
  ...questions.flatMap((q, i) => [{ ...labels[i], q: q.en, set: 'client' as const }, { ...labels[i], q: q.fr, fr: true, set: 'client' as const }]),
  ...fresh,
].filter((c) => c.needs.length)
const numbers = new Map<string, number[]>()
for (const c of cases) numbers.set(c.q, (vectors as Record<string, number[]>)[c.q] ?? (await toNumbers('query', [c.q]))[0])

const groups: [string, (c: Case) => boolean][] = [
  ['client, English', (c) => c.set === 'client' && !c.fr], ['client, French', (c) => c.set === 'client' && !!c.fr],
  ['new, English', (c) => c.set === 'new' && !c.fr], ['new, French', (c) => c.set === 'new' && !!c.fr],
]
for (const top of [5, 8, 10]) {
  console.log(`\nShare of the needed passages found in the first ${top} of ${passages.length} (questions with everything found)`)
  for (const method of ['all words', 'any word', 'meaning', 'both'] as Method[]) {
    const got = await Promise.all(cases.map(async (c) => {
      const ids = await search(sql, c.q, numbers.get(c.q)!, method, top)
      const missed = c.needs.filter((g) => !g.some((w) => ids.includes(idsFor(w))))
      return { c, found: c.needs.length - missed.length, missed }
    }))
    const line = groups.map(([name, is]) => {
      const mine = got.filter((g) => is(g.c)), need = mine.reduce((s, g) => s + g.c.needs.length, 0)
      return `${name} ${Math.round((100 * mine.reduce((s, g) => s + g.found, 0)) / need)}% (${mine.filter((g) => !g.missed.length).length}/${mine.length})`
    })
    console.log(`${method.padEnd(10)} ${line.join(' | ')}`)
    if (process.argv.includes('--missed') && top === 10 && (method === 'both' || method === 'meaning')) for (const g of got) if (g.missed.length) console.log(`   missed: ${g.c.q} -> ${g.missed.join('; ')}`)
  }
}
await sql.end()
