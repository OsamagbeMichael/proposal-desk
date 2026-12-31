/** Works out the numbers for every passage and scripted question, once. Run after changing archive/ or the questions: npm run vectors */
import { writeFileSync } from 'node:fs'
import { readArchive, searchText } from '../src/lib/archive.ts'
import { toNumbers } from '../src/lib/meaning.ts'
import { questions } from '../src/lib/tender.ts'

const texts = readArchive().flatMap((f) => f.passages.map((p) => searchText(f, p)))
const asked = questions.flatMap((q) => [q.en, q.fr])
const all: Record<string, number[]> = {}
for (const [kind, list] of [['passage', texts], ['query', asked]] as const) {
  // One at a time: this small model gives slightly different numbers when texts share a batch.
  for (const text of list) all[text] = (await toNumbers(kind, [text]))[0]
}
writeFileSync(new URL('../src/lib/vectors.json', import.meta.url), `{\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`)
console.log(`${texts.length} passages and ${asked.length} questions`)
