/** Asks the AI the client's 20 questions in both languages, once, and saves the answers. Run after changing the prompt, archive/ or the questions: npm run record */
import { writeFileSync } from 'node:fs'
import postgres from 'postgres'
import { askAi } from '../src/lib/ai.ts'
import { draftAnswer } from '../src/lib/draft.ts'
import { fingerprint } from '../src/lib/recorded.ts'
import old from '../src/lib/recorded.json' with { type: 'json' }
import { questions } from '../src/lib/tender.ts'
import vectors from '../src/lib/vectors.json' with { type: 'json' }

const known = old as Record<string, unknown>, used: Record<string, unknown> = {}
const sql = postgres(process.env.DATABASE_URL!, { max: 4 })
let asked = 0
const jobs = questions.flatMap((q) => [{ question: q.en, lang: 'en' as const }, { question: q.fr, lang: 'fr' as const }])
const failed: string[] = []
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    try {
      await draftAnswer(sql, { ...job, numbers: (vectors as Record<string, number[]>)[job.question] }, async (prompt) => {
        const key = fingerprint(prompt)
        if (!known[key]) { asked++; known[key] = await askAi(prompt) }
        used[key] = known[key]
        return { answer: known[key] as Awaited<ReturnType<typeof askAi>>, from: '' }
      })
    } catch (error) { failed.push(`${job.question}: ${error instanceof Error ? error.message : error}`) }
  }
}))
const keep = failed.length ? { ...known, ...used } : used
writeFileSync(new URL('../src/lib/recorded.json', import.meta.url), `${JSON.stringify(keep, null, 1)}\n`)
console.log(`${Object.keys(used).length} answers saved, ${asked} new.`, failed.join('\n'))
await sql.end()
