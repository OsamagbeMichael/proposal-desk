/** One question in, one checked answer out: search, ask, check, and look once more before saying "nothing on file". */
import type { Sql } from 'postgres'
import type { AiAnswer } from './ai.ts'
import { userPrompt } from './prompt.ts'
import { checkAnswer } from './rules.ts'
import { passagesById, search } from './search.ts'
import { CLOSES } from './tender.ts'
import type { Checked, Found, Lang2, Step } from './types.ts'

export const FIRST_LOOK = 10, SECOND_LOOK = 20
export type AskResult = { answer: AiAnswer; from: string }
export type Drafted = Checked & { found: Found[]; log: Step[] }

const names = (found: Found[]) => [...new Set(found.map((f) => f.short))].join(', ')
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export async function draftAnswer(sql: Sql, input: { question: string; lang: Lang2; numbers: number[] | null }, ask: (prompt: string) => Promise<AskResult>, onFound?: (found: Found[]) => void): Promise<Drafted> {
  const log: Step[] = []
  const look = async (top: number, extra?: string) => {
    const found = await passagesById(sql, await search(sql, input.question, input.numbers, input.numbers ? 'both' : 'any word', top, extra))
    onFound?.(found)
    log.push({ what: top === FIRST_LOOK ? 'Searched the files' : 'Looked again, wider', detail: `${input.numbers ? 'By word and by meaning' : 'By word only'}. ${count(found.length, 'passage')} from: ${names(found) || 'nothing'}.` })
    if (!found.length) return { claims: [], ask: { who: 'Maren Kowalski', question: input.question }, dropped: [], found }
    const { answer, from } = await ask(userPrompt(input.question, input.lang, found))
    log.push({ what: 'AI wrote a draft', detail: `${count(answer.claims.length, 'sentence')}${answer.ask ? ' and one question for a colleague' : ''}. ${from}` })
    const checked = checkAnswer(answer, found, CLOSES)
    log.push({ what: 'Code checked the proof', detail: `${count(checked.claims.length, 'sentence')} kept, ${checked.dropped.length} removed.` })
    for (const d of checked.dropped) log.push({ what: 'Removed by code', detail: `"${d.text}" because ${d.why}.`, bad: true })
    return { ...checked, found }
  }
  const first = await look(FIRST_LOOK)
  if (!first.ask) return { ...first, log }
  // A page the search missed must not turn into "nothing on file", so read twice as much before saying it.
  // What the AI said is missing makes a good second search, and it is in English, like most of the files.
  const second = await look(SECOND_LOOK, first.ask.question)
  const better = second.claims.length >= first.claims.length ? second : first
  return { ...better, log }
}
