import 'server-only'
import { cookies } from 'next/headers'
import { db } from './db'
import type { Answer, Desk, FileView, Lang2 } from './types'

export const COOKIE = 'proposal'
type DeskRow = { id: string; lang: Lang2; aiAllowed: boolean | null }

export async function currentDesk(): Promise<DeskRow | null> {
  const id = (await cookies()).get(COOKIE)?.value
  if (!id || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null
  const [desk] = await db()<DeskRow[]>`select id, lang, ai_allowed "aiAllowed" from desks where id = ${id}`
  return desk ?? null
}

export async function loadDesk({ id, lang, aiAllowed }: DeskRow): Promise<Desk> {
  return { lang, aiAllowed, answers: await db()<Answer[]>`select no, short, question, state, claims, ask, log from answers where desk_id = ${id} order by no` }
}

export async function loadFiles(): Promise<FileView[]> {
  return db()<FileView[]>`
    select f.slug, f.title, f.short, f.kind, f.dated::text dated, f.valid_until::text "validUntil", f.lang,
      json_agg(json_build_object('id', p.id, 'page', p.page, 'heading', p.heading, 'sentences', p.sentences, 'held', p.held) order by p.id) passages
    from files f join passages p on p.file = f.slug group by f.slug order by f.kind, f.dated desc`
}
