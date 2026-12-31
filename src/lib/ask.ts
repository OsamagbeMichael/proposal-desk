import 'server-only'
import { AiError, answerSchema, askAi } from './ai'
import { db } from './db'
import type { AskResult } from './draft'
import { fingerprint, recordedAnswer } from './recorded'

/** 0 turns the live AI off. Empty or nonsense means 30. */
export const dailyLimit = (set = process.env.AI_DAILY_LIMIT) => (set?.trim() && Number(set) >= 0 ? Number(set) : 30)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

/** Uses a recorded or saved answer when there is one. Only a new question goes to the AI, up to the daily limit. */
export async function askOnce(prompt: string): Promise<AskResult> {
  const recorded = answerSchema.safeParse(recordedAnswer(prompt))
  if (recorded.success) return { answer: recorded.data, from: 'Recorded earlier, so the demo is free to run.' }

  const key = [process.env.AI_RUNNER, process.env.AI_MODEL, fingerprint(prompt)].join(':')
  const [saved] = await db()<{ answer: unknown }[]>`select answer from ai_answers where key = ${key}`
  const known = answerSchema.safeParse(saved?.answer)
  if (known.success) return { answer: known.data, from: 'Saved from the last time someone asked this.' }

  // One statement, so two visitors at the same moment can't both take the last call.
  const limit = dailyLimit()
  const [allowed] = limit < 1 ? [] : await db()`
    insert into ai_days (day, calls) values (${today()}, 1)
    on conflict (day) do update set calls = ai_days.calls + 1 where ai_days.calls < ${limit}
    returning calls`
  if (!allowed) throw new AiError('The AI has reached its limit for today')

  const started = Date.now()
  const answer = await askAi(prompt)
  await db()`insert into ai_answers (key, answer) values (${key}, ${db().json(answer)}) on conflict do nothing`
  return { answer, from: `Live, in ${((Date.now() - started) / 1000).toFixed(1)} seconds.` }
}
