/** Puts the firm's files into the database. Replaces `files` and `passages` only; visitors' desks are not touched. Run: npm run load */
import postgres from 'postgres'
import { readArchive, searchText } from '../src/lib/archive.ts'
import vectors from '../src/lib/vectors.json' with { type: 'json' }

const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false })
const files = readArchive()
await sql.begin(async (sql) => {
  await sql`delete from files`
  for (const f of files) {
    await sql`insert into files (slug, title, short, kind, dated, valid_until, lang) values (${f.slug}, ${f.title}, ${f.short}, ${f.kind}, ${f.dated}, ${f.validUntil}, ${f.lang})`
    for (const p of f.passages) {
      const text = searchText(f, p)
      const numbers = (vectors as Record<string, number[]>)[text]
      if (!numbers) throw new Error(`No numbers for a passage in ${f.slug}. Run: npm run vectors`)
      await sql`insert into passages (id, file, page, heading, sentences, held, words, meaning)
        values (${p.id}, ${f.slug}, ${p.page}, ${p.heading}, ${p.sentences}, ${p.held}, to_tsvector(${f.lang === 'fr' ? 'french' : 'english'}::regconfig, ${text}), ${JSON.stringify(numbers)}::vector)`
    }
  }
})
console.log(`Loaded ${files.length} files, ${files.flatMap((f) => f.passages).length} passages`)
await sql.end()
