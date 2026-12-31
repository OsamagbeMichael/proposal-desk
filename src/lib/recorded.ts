import { createHash } from 'node:crypto'
import { systemPrompt } from './prompt.ts'
import answers from './recorded.json' with { type: 'json' }

/** The same rules, the same passages and the same question always give the same fingerprint. */
export const fingerprint = (question: string) => createHash('sha256').update(`${systemPrompt}\n${question}`).digest('hex')
/** Answers the AI gave once, before the demo went online. They cover the client's 20 questions in both languages. */
export const recordedAnswer = (question: string): unknown => (answers as Record<string, unknown>)[fingerprint(question)]
