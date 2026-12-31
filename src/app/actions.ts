'use server'

import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { db } from '@/lib/db'
import { COOKIE, currentDesk } from '@/lib/desk'
import { blocks, clean, strangeNumbers } from '@/lib/rules'
import { questions } from '@/lib/tender'
import type { Answer, Claim, Lang2, Step } from '@/lib/types'

type Result = { error?: string; answer?: Answer }
const GONE = { error: 'This desk has expired. Start again.' }

// Kept in memory: fine for one server. With several, move it to Postgres.
const starts = new Map<string, number[]>()

/** Every visitor gets their own desk with the client's 20 questions. */
export async function startDesk(lang: Lang2): Promise<Result> {
  const chosen = lang === 'fr' ? 'fr' : 'en'
  const who = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  const recent = (starts.get(who) ?? []).filter((t) => t > Date.now() - 3_600_000)
  if (recent.length >= 20) return { error: 'You have started this a lot. Try again in an hour.' }
  if (starts.size > 5000) starts.clear()
  starts.set(who, [...recent, Date.now()])

  const id = await db().begin(async (sql) => {
    await sql`delete from desks where created_at < now() - interval '7 days'`
    await sql`delete from ai_answers where created_at < now() - interval '7 days'`
    const [desk] = await sql<{ id: string }[]>`insert into desks (lang) values (${chosen}) returning id`
    await sql`insert into answers ${sql(questions.map((q, i) => ({ desk_id: desk.id, no: i + 1, short: q.short, question: q[chosen] })))}`
    return desk.id
  })
  ;(await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604_800 })
  revalidatePath('/')
  return {}
}

export async function leaveDesk() {
  ;(await cookies()).delete(COOKIE)
  revalidatePath('/')
}

/** A person reads the client's rule about AI and decides. Nothing is drafted before this. */
export async function decideAi(allowed: boolean): Promise<Result> {
  const desk = await currentDesk()
  if (!desk) return GONE
  await db()`update desks set ai_allowed = ${allowed === true} where id = ${desk.id}`
  revalidatePath('/')
  return {}
}

/** Changes one answer while holding its row, so two quick clicks can't overwrite each other. */
async function change(no: number, how: (answer: Answer) => { claims?: Claim[]; state?: Answer['state']; step: Step } | string): Promise<Result> {
  const desk = await currentDesk()
  if (!desk) return GONE
  return db().begin(async (sql) => {
    const [answer] = await sql<Answer[]>`select no, short, question, state, claims, ask, log from answers where desk_id = ${desk.id} and no = ${no} for update`
    if (!answer) return { error: 'That question is not on this desk.' }
    const done = how(answer)
    if (typeof done === 'string') return { error: done }
    const next: Answer = { ...answer, claims: done.claims ?? answer.claims, state: done.state ?? 'draft', log: [...answer.log, done.step].slice(-40) }
    await sql`update answers set claims = ${sql.json(next.claims)}, state = ${next.state}, log = ${sql.json(next.log)} where desk_id = ${desk.id} and no = ${no}`
    return { answer: next }
  })
}

/** The partner writes over a sentence. Their word stands, but a number its proof doesn't have is pointed out. */
export async function editClaim(no: number, index: number, text: string): Promise<Result> {
  const body = clean(text)
  if (!body) return { error: 'Write the sentence, or remove it.' }
  if (body.length > 600) return { error: 'Keep it under 600 characters.' }
  return change(no, ({ claims }) => {
    const old = claims[index]
    if (!old) return 'That sentence is gone.'
    const odd = old.proof.length ? strangeNumbers(body, old.proof.map((p) => p.sentence).join(' ')) : []
    const flag = odd.length ? { type: 'edited' as const, note: `You wrote ${odd.join(', ')}. The page doesn't say that.` } : old.flag?.type === 'edited' ? null : old.flag
    return { claims: claims.map((c, i) => (i === index ? { ...c, text: body, flag, ok: false } : c)), step: { what: 'You edited a sentence', detail: `"${body}"` } }
  })
}

export async function removeClaim(no: number, index: number): Promise<Result> {
  return change(no, ({ claims }) => claims[index] ? { claims: claims.filter((_, i) => i !== index), step: { what: 'You removed a sentence', detail: `"${claims[index].text}"` } } : 'That sentence is gone.')
}

/** The partner has looked at a marked sentence and keeps it. */
export async function keepClaim(no: number, index: number): Promise<Result> {
  return change(no, ({ claims }) => claims[index]?.flag ? { claims: claims.map((c, i) => (i === index ? { ...c, ok: true } : c)), step: { what: 'You checked a marked sentence', detail: `${claims[index].flag!.note} Kept.` } } : 'That sentence is gone.')
}

/** What a colleague told the partner. It has no proof, and the screen says so. */
export async function addClaim(no: number, text: string): Promise<Result> {
  const body = clean(text)
  if (!body) return { error: 'Write the sentence first.' }
  if (body.length > 600) return { error: 'Keep it under 600 characters.' }
  return change(no, ({ claims }) => claims.length >= 12 ? 'That is enough for one answer.' : { claims: [...claims, { text: body, proof: [], flag: null, ok: false }], step: { what: 'You added a sentence', detail: `"${body}" No page proves it.` } })
}

export async function approve(no: number, yes: boolean): Promise<Result> {
  return change(no, ({ claims, state }) => {
    if (!yes) return { state: 'draft', step: { what: 'You took back your approval', detail: '' } }
    if (state === 'waiting') return 'There is nothing to approve yet.'
    return blocks(claims) ?? { state: 'approved', step: { what: 'You approved this answer', detail: '' } }
  })
}

/** The visitor's own question. It gets a row like the others; /api/draft does the rest. */
export async function askOwn(text: string): Promise<Result> {
  const body = clean(text)
  if (body.length < 5) return { error: 'Type a question first.' }
  if (body.length > 300) return { error: 'Keep it under 300 characters.' }
  const desk = await currentDesk()
  if (!desk) return GONE
  if (!desk.aiAllowed) return { error: 'You chose not to use AI for this client.' }
  const [answer] = await db()<Answer[]>`
    insert into answers (desk_id, no, short, question)
    select ${desk.id}, greatest(max(no), 20) + 1, 'Your question', ${body} from answers where desk_id = ${desk.id} having max(no) < 25
    on conflict do nothing returning no, short, question, state, claims, ask, log`
  return answer ? { answer } : { error: 'That is all the questions this demo takes. Start again for a fresh desk.' }
}
