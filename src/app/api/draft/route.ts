import { z } from 'zod'
import { AiError } from '@/lib/ai'
import { askOnce } from '@/lib/ask'
import { db } from '@/lib/db'
import { currentDesk } from '@/lib/desk'
import { draftAnswer } from '@/lib/draft'
import { toNumbers } from '@/lib/meaning'
import type { Answer, Found } from '@/lib/types'
import vectors from '@/lib/vectors.json'

export const maxDuration = 120

/** The client's questions have their numbers ready. A new one needs the model; if that fails, search by word still works. */
async function numbersFor(question: string): Promise<number[] | null> {
  const ready = (vectors as Record<string, number[]>)[question]
  if (ready) return ready
  let timer: NodeJS.Timeout | undefined
  try {
    const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('too slow')), 25_000) })
    return (await Promise.race([toNumbers('query', [question]), late]))[0]
  } catch (error) {
    console.error('search by meaning is off', error instanceof Error ? error.message : error)
    return null
  } finally { clearTimeout(timer) }
}

const isFrench = (text: string) => /[àâçéèêîôùû]|\b(est-ce|quel|quelle|vous|votre|avez|comment|combien|pouvez)\b/i.test(text)

/** Drafts one answer. A route, not an action, so the screen can ask for several at once. */
export async function POST(request: Request) {
  const input = z.object({ no: z.number().int().min(1).max(25) }).safeParse(await request.json().catch(() => null))
  const desk = await currentDesk()
  if (!input.success || !desk) return Response.json({ error: 'Not found' }, { status: 404 })
  if (!desk.aiAllowed) return Response.json({ error: "Read the client's rule about AI first." }, { status: 403 })
  const { no } = input.data
  const sql = db()
  const read = async () => (await sql<Answer[]>`select no, short, question, state, claims, ask, log from answers where desk_id = ${desk.id} and no = ${no}`)[0]
  const answer = await read()
  if (!answer) return Response.json({ error: 'Not found' }, { status: 404 })
  if (answer.state !== 'waiting') return Response.json({ answer })

  let near: Found[] = []
  try {
    const lang = no > 20 ? (isFrench(answer.question) ? 'fr' : 'en') : desk.lang
    const d = await draftAnswer(sql, { question: answer.question, lang, numbers: await numbersFor(answer.question) }, askOnce, (found) => { near = found })
    const log = [...(no === 1 ? [{ what: "You read the client's rule about AI", detail: 'You chose to use it and say so in the proposal.' }] : []), ...d.log]
    await sql`update answers set state = 'draft', claims = ${sql.json(d.claims)}, ask = ${sql.json(d.ask)}, log = ${sql.json(log)} where desk_id = ${desk.id} and no = ${no} and state = 'waiting'`
    return Response.json({ answer: await read() })
  } catch (error) {
    console.error('answer not drafted', no, error instanceof AiError ? error.message : error)
    const pages = near.slice(0, 4).map((f) => ({ passage: f.id, file: f.file, short: f.short, kind: f.kind, page: f.page, sentence: '' }))
    return Response.json({ error: near.length ? "The AI isn't available right now, but the search works. These pages came closest." : 'Something went wrong. Try again.', near: pages }, { status: 502 })
  }
}
