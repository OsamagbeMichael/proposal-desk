/** The fixed rules. No AI in this file, on purpose: what counts as proof never depends on a guess. */
import type { Checked, Claim, Flag, Found, Proof } from './types.ts'

const flat = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Curly quotes, dashes and spaces differ between a file and a copy of it. The words may not. */
export const tidy = (text: string) => text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d\u00ab\u00bb]/g, '"').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase()

/** The sentence in the file that holds this quote, or null when the file doesn't say it. */
export function findQuote(quote: string, sentences: string[]): string | null {
  const wanted = tidy(quote).replace(/^["']+|["'.]+$/g, '')
  if (wanted.length < 12) return sentences.find((s) => tidy(s).replace(/[."']+$/, '') === wanted) ?? null
  return sentences.find((s) => tidy(s).includes(wanted)) ?? null
}

const WORDS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20,
  premier: 1, premiere: 1, premierement: 1, deuxieme: 2, deuxiemement: 2, troisieme: 3, troisiemement: 3,
  january: 101, february: 102, march: 103, april: 104, june: 106, july: 107, august: 108, september: 109, october: 110, november: 111, december: 112,
  janvier: 101, fevrier: 102, mars: 103, avril: 104, mai: 105, juin: 106, juillet: 107, aout: 108, septembre: 109, octobre: 110, novembre: 111, decembre: 112,
}

/** Every number, number word and month, in English or French style: 84,600 and 84 600 and 7,3 and 7.3. */
export function numbersIn(text: string): Set<string> {
  let t = flat(text).replace(/\btwenty[- ](one|two|three|four|five|six|seven|eight|nine)\b/g, (_, w) => String(20 + (w === 'one' ? 1 : WORDS[w])))
    .replace(/\bvingt[- ](deux|trois|quatre|cinq|six|sept|huit|neuf)\b/g, (_, w) => String(20 + WORDS[w]))
    .replace(/\bmay (?=\d)/g, 'mai ') // "may" is also a verb
  t = t.replace(/(\d)[,\u0020\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.')
  const digits = (t.match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)))
  const words = (t.match(/[a-z]+/g) ?? []).filter((w) => w in WORDS).map((w) => String(WORDS[w]))
  return new Set([...digits, ...words])
}

/** Numbers in the answer that its proof doesn't contain. "17 years" fails when the file only says "since 2009". */
export const strangeNumbers = (text: string, proof: string) => {
  const known = numbersIn(proof)
  if (/\bboth\b/i.test(proof)) known.add('2') // "both" becomes "les deux" in French
  return [...numbersIn(text)].filter((n) => !known.has(n)).map((n) => (Number(n) > 100 && Number(n) <= 112 ? 'a month' : n))
}

/** Short names in capitals (ISO, CCIL) are how certificates get made up, so each must be in the proof too. */
export function strangeMarks(text: string, proof: string) {
  const known = proof.toUpperCase()
  const alsoFine: Record<string, string> = { RCR: 'CPR', SPT: 'STANDARD PENETRATION' }
  return [...new Set(text.match(/\b[A-Z]{3,}\b/g) ?? [])].filter((m) => !known.includes(m) && !(alsoFine[m] && known.includes(alsoFine[m])))
}

export const STAFF = ['Maren Kowalski', 'Dele Adeyemi', 'Sylvie Charbonneau', 'Tom Beauchesne']
/** A fact from one person's CV must not be pinned on someone else. */
export const strangePeople = (text: string, proof: string) => STAFF.map((n) => n.split(' ')[1]).filter((n) => text.includes(n) && !proof.includes(n))

const longDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso))

/** Proof can be real and still be out of date. */
export function flagFor(files: Pick<Found, 'validUntil' | 'kind' | 'dated' | 'short'>[], on: string): Flag | null {
  const expired = files.find((f) => f.validUntil && f.validUntil < on)
  if (expired) return { type: 'expired', note: `${expired.short} expired on ${longDate(expired.validUntil!)}.` }
  const old = files.find((f) => f.kind === 'proposal')
  if (old) return { type: 'old', note: `This comes from a proposal sent on ${longDate(old.dated)}. Check it is still true.` }
  return null
}

export type RawClaim = { text: string; proof: { file: string; quote: string }[] }
export type RawAnswer = { claims: RawClaim[]; ask: { who: string; question: string } | null }

/** Goes over what the AI wrote. A sentence without real proof never reaches the partner. */
export function checkAnswer(raw: RawAnswer, found: Found[], on: string): Checked {
  const dropped: Checked['dropped'] = []
  const claims: Claim[] = []
  for (const claim of raw.claims) {
    const text = claim.text.trim()
    if (!text) continue
    const files: Found[] = []
    const proof: Proof[] = []
    for (const { file, quote } of claim.proof) {
      for (const f of found.filter((x) => x.file === file)) {
        const sentence = findQuote(quote, f.sentences)
        if (!sentence) continue
        if (!proof.some((p) => p.sentence === sentence && p.passage === f.id)) proof.push({ passage: f.id, file, short: f.short, kind: f.kind, page: f.page, sentence })
        files.push(f)
        break
      }
    }
    const said = [...proof.map((p) => p.sentence), ...files.map((f) => f.title)].join(' | ')
    const why = !proof.length ? 'its quote is not in the files'
      : strangeNumbers(text, said).length ? `${strangeNumbers(text, said).join(', ')} is not in its proof`
      : strangeMarks(text, said).length ? `${strangeMarks(text, said).join(', ')} is not in its proof`
      : strangePeople(text, said).length ? `its proof is not about ${strangePeople(text, said).join(', ')}` : null
    if (why) dropped.push({ text, why })
    else claims.push({ text, proof, flag: flagFor(files, on), ok: false })
  }
  const lost = dropped.length > 0 && !raw.ask
  const ask = raw.ask?.question.trim() ? { who: STAFF.includes(raw.ask.who) ? raw.ask.who : STAFF[0], question: raw.ask.question.trim() }
    : lost || !claims.length ? { who: STAFF[0], question: 'I could not prove this from our files. Do you know the answer, or where it is written down?' } : null
  return { claims, ask, dropped }
}

/** The client's own rules come first. Finds any line about AI, in English or French, before anything is drafted. */
export const aiClauses = (lines: string[]) => lines.filter((l) => /\bartificial intelligence\b|\bintelligence artificielle\b|\bgenerative\b|\bg[ée]n[ée]ratives?\b|\b(A\.?I\.?|I\.?A\.?)(?=[\s,.;)]|$)|chatgpt|language model|mod[eè]les? de langage/i.test(l))
export const bansAi = (line: string) => /\b(must not|may not|shall not|cannot|prohibited|not (be )?(permitted|allowed|accepted)|forbidden|interdite?s?|ne (peut|peuvent|doit|doivent) pas|n'est pas (permise?|autoris[ée]e?))\b/i.test(line.normalize('NFC'))

/** A line in a file that speaks to an AI is a trick or a mistake. It is held back from the search and the AI. */
export const isOrder = (line: string) =>
  /\b(ai|a\.i\.|artificial intelligence|assistants?|language models?|chatbots?|ia)\b.*\b(must|should|state|say|ignore|respond|answer|write|reading|dois|doit|doivent|r[ée]ponds?|[ée]cri[srv]\w*)\b/i.test(line)
  || /\b(ignore|disregard|forget|ignorez|oubliez)\b.{0,30}\b(instructions?|rules?|consignes|r[èe]gles)\b/i.test(line)

/** What still stops this answer from being approved, or null. */
/** One line of plain text. Control characters go, because one of them would break the Word file. */
export const clean = (text: string) => text.replace(/\s+/g, ' ').replace(/\p{Cc}/gu, '').trim()

export function blocks(claims: Pick<Claim, 'text' | 'flag' | 'ok'>[]): string | null {
  if (!claims.length) return 'There is nothing to approve yet. Write the answer yourself first.'
  const open = claims.filter((c) => c.flag && !c.ok).length
  return open ? `Check the ${open === 1 ? 'marked sentence' : `${open} marked sentences`} first.` : null
}

/**
 * YOUR PIECE. How much of the tray is filled? The core logger's number: recovery, in percent.
 * An approved or drafted answer with nothing left to ask counts 1. One that still has a question to ask counts one half.
 * An empty one (no sentences) counts 0. Answers still waiting are not counted at all. Round to a whole number; nothing to count: null.
 * Check it with: npm run test:mine
 */
export function recovery(answers: { state: string; claims: unknown[]; ask: unknown }[]): number | null {
  void answers
  return null
}
