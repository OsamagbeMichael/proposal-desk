import { expect, it, vi } from 'vitest'
import { clean } from './rules'

vi.mock('server-only', () => ({}))
const { dailyLimit } = await import('./ask')

it.each([['0', 0], ['5', 5], ['', 30], [undefined, 30], ['lots', 30], ['-2', 30]])('a daily limit of %s means %s', (set, limit) => expect(dailyLimit(set)).toBe(limit))
it('drops characters that would break the Word file', () => expect(clean(' We\u0001 drilled\n it. ')).toBe('We drilled it.'))
