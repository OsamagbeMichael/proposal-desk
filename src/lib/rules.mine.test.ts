import { expect, it } from 'vitest'
import { recovery } from './rules'

const full = { state: 'draft', claims: [1], ask: null }
const part = { state: 'draft', claims: [1], ask: { who: 'x' } }
const none = { state: 'draft', claims: [], ask: { who: 'x' } }
const waiting = { state: 'waiting', claims: [], ask: null }

it('is null when nothing has been drilled', () => expect(recovery([waiting, waiting])).toBeNull())
it('is 100 when every answer is full', () => expect(recovery([full, { ...full, state: 'approved' }])).toBe(100))
it('counts a part answer as half', () => expect(recovery([full, part])).toBe(75))
it('counts nothing on file as zero, and rounds', () => expect(recovery([full, full, none, waiting])).toBe(67))
