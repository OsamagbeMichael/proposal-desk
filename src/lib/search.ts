import type { Sql } from 'postgres'
import type { Found } from './types.ts'

export type Method = 'all words' | 'any word' | 'meaning' | 'both'
type Hit = { id: number; score: number }

/** Search by word. Postgres knows that "drilled" and "drilling" are one word, in each language. */
async function byWord(sql: Sql, question: string, any: boolean) {
  // Postgres joins the words with "and", which finds nothing for a full question. "Or" plus ranking does.
  return sql<Hit[]>`
    with q as (select case when ${any} then replace(p::text, ' & ', ' | ')::tsquery else p end as ask
      from (select plainto_tsquery('english', ${question}) || plainto_tsquery('french', ${question}) as p) x)
    select id, ts_rank_cd(words, ask, 1)::float score from passages, q where words @@ ask order by score desc, id limit 20`
}

/** Search by meaning: the passages whose numbers point the same way as the question's. */
const byMeaning = (sql: Sql, numbers: number[]) =>
  sql<Hit[]>`select id, (1 - (meaning <=> ${JSON.stringify(numbers)}::vector))::float score from passages order by meaning <=> ${JSON.stringify(numbers)}::vector limit 20`

/** Two ranked lists into one. A passage scores by its place in each list, so the two kinds of score never mix. */
export function merge(lists: { id: number }[][], top: number) {
  const points = new Map<number, number>()
  for (const list of lists) list.forEach(({ id }, i) => points.set(id, (points.get(id) ?? 0) + 1 / (60 + i + 1)))
  return [...points].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, top).map(([id]) => id)
}

export async function search(sql: Sql, question: string, numbers: number[] | null, method: Method, top = 10, extra?: string): Promise<number[]> {
  const words = method === 'meaning' ? [] : await byWord(sql, question, method !== 'all words')
  const near = numbers && (method === 'meaning' || method === 'both') ? await byMeaning(sql, numbers) : []
  const more = extra ? await byWord(sql, extra, true) : []
  return merge([words, near, more].filter((l) => l.length), top)
}

export async function passagesById(sql: Sql, ids: number[]): Promise<Found[]> {
  const rows = await sql<Found[]>`
    select p.id, p.file, f.title, f.short, f.kind, f.dated::text dated, f.valid_until::text "validUntil", p.page, p.heading, p.sentences
    from passages p join files f on f.slug = p.file where p.id in ${sql(ids.length ? ids : [0])}`
  return ids.map((id) => rows.find((r) => r.id === id)).filter((r) => r !== undefined)
}
