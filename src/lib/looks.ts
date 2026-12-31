import type { Answer, Claim, Kind } from './types'

/** Each kind of file is a kind of rock: a colour and a pattern, because colour alone fails colour-blind people. */
export const KIND_NAMES: Record<Kind, string> = { project: 'Project sheets', cv: 'CVs', certificate: 'Certificates', proposal: 'Past proposals', manual: 'Manuals and notes' }
export const rock = (claim: Pick<Claim, 'proof'>) => (claim.proof[0] ? `rock-${claim.proof[0].kind}` : 'rock-own')

export type Fill = 'waiting' | 'none' | 'part' | 'full'
export const fillOf = (a: Pick<Answer, 'state' | 'claims' | 'ask'>): Fill => a.state === 'waiting' ? 'waiting' : !a.claims.length ? 'none' : a.ask && a.state !== 'approved' ? 'part' : 'full'
export const firstName = (who: string) => who.split(' ')[0]
export const niceDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso))
