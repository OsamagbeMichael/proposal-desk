export const KINDS = ['project', 'cv', 'certificate', 'proposal', 'manual'] as const
export type Kind = (typeof KINDS)[number]
export type Lang2 = 'en' | 'fr'

/** One passage the search found, with what we know about the file it is in. */
export type Found = {
  id: number; file: string; title: string; short: string; kind: Kind; dated: string; validUntil: string | null
  page: number; heading: string; sentences: string[]
}
export type Proof = { passage: number; file: string; short: string; kind: Kind; page: number; sentence: string }
export type Flag = { type: 'expired' | 'old' | 'edited'; note: string }
/** One sentence of an answer. No proof means a person wrote it. */
export type Claim = { text: string; proof: Proof[]; flag: Flag | null; ok: boolean }
export type Ask = { who: string; question: string }
export type Step = { what: string; detail: string; bad?: boolean }
export type Checked = { claims: Claim[]; ask: Ask | null; dropped: { text: string; why: string }[] }
export type Answer = {
  no: number; short: string; question: string; state: 'waiting' | 'draft' | 'approved'
  claims: Claim[]; ask: Ask | null; log: Step[]
}
export type Desk = { lang: Lang2; aiAllowed: boolean | null; answers: Answer[] }
export type FileView = {
  slug: string; title: string; short: string; kind: Kind; dated: string; validUntil: string | null; lang: Lang2
  passages: { id: number; page: number; heading: string; sentences: string[]; held: string[] }[]
}
