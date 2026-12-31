/** Turns the firm's text files into pages, paragraphs and sentences. In the files, one line is one sentence. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isOrder } from './rules.ts'
import type { Kind, Lang2 } from './types.ts'

export type Passage = { id: number; file: string; page: number; heading: string; sentences: string[]; held: string[] }
export type ArchiveFile = { slug: string; title: string; short: string; kind: Kind; dated: string; validUntil: string | null; lang: Lang2; passages: Passage[] }

export function parseFile(slug: string, text: string, firstId = 1): ArchiveFile {
  const [, head, body] = text.match(/^([\s\S]*?)\n\n([\s\S]*)$/)!
  const meta = Object.fromEntries(head.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  const passages: Passage[] = []
  body.split(/\n*--- page ---\n/).forEach((page, p) => {
    for (const block of page.split(/\n\n+/).filter((b) => b.trim())) {
      const [heading, ...lines] = block.trim().split('\n')
      // A line that gives orders to an AI is kept for people to see, but never searched or sent.
      passages.push({ id: firstId + passages.length, file: slug, page: p + 1, heading: heading.replace(/^# /, ''), sentences: lines.filter((l) => !isOrder(l)), held: lines.filter(isOrder) })
    }
  })
  return { slug, title: meta.title, short: meta.short, kind: meta.kind as Kind, dated: meta.dated, validUntil: meta.valid_until ?? null, lang: meta.lang as Lang2, passages }
}

export function readArchive(dir = join(process.cwd(), 'archive')): ArchiveFile[] {
  let next = 1
  return readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => {
    const file = parseFile(f.slice(0, -3), readFileSync(join(dir, f), 'utf8'), next)
    next += file.passages.length
    return file
  })
}

/** What the search reads for one passage: where it is from, then what it says. */
export const searchText = (file: Pick<ArchiveFile, 'title'>, p: Pick<Passage, 'heading' | 'sentences'>) => `${file.title}. ${p.heading}. ${p.sentences.join(' ')}`
