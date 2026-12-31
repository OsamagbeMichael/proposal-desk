import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { systemPrompt } from './prompt.ts'

export const answerSchema = z.object({
  claims: z.array(z.object({ text: z.string(), proof: z.array(z.object({ file: z.string(), quote: z.string() })) })),
  ask: z.object({ who: z.string(), question: z.string() }).nullable(),
})
export type AiAnswer = z.infer<typeof answerSchema>
export class AiError extends Error {}

/** AI_RUNNER picks who answers. The prompt, the answer's shape and the checks stay the same. */
export function askAi(question: string): Promise<AiAnswer> {
  if (process.env.AI_RUNNER === 'groq') return groq(question)
  if (process.env.AI_RUNNER === 'claude-code' && process.env.NODE_ENV !== 'production') return claudeCode(question)
  return api(question)
}

const jsonSchema = z.toJSONSchema(answerSchema, { target: 'draft-7' })
delete jsonSchema.$schema

/** An open model on Groq's free plan. It allows a few questions a minute, so wait once if it says it is busy. */
async function groq(user: string, retry = true): Promise<AiAnswer> {
  let response: Response
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'openai/gpt-oss-120b',
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: user }],
        reasoning_effort: 'medium',
        max_completion_tokens: 3000,
        response_format: { type: 'json_schema', json_schema: { name: 'proposal_answer', strict: true, schema: jsonSchema } },
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new AiError('Groq could not be reached')
  }
  const wait = Number(response.headers.get('retry-after'))
  if (response.status === 429 && retry && wait > 0 && wait <= 20) {
    await new Promise((done) => setTimeout(done, wait * 1000))
    return groq(user, false)
  }
  const reply = await response.json().catch(() => null)
  if (!response.ok) throw new AiError(`Groq failed (${response.status}): ${String(reply?.error?.message ?? 'no reason given').slice(0, 300)}`)
  try {
    return answerSchema.parse(JSON.parse(reply.choices[0].message.content))
  } catch {
    throw new AiError(`Groq gave no usable answer (${reply?.choices?.[0]?.finish_reason})`)
  }
}

async function api(user: string): Promise<AiAnswer> {
  try {
    const reply = await new Anthropic({ timeout: 60_000 }).messages.parse({
      model: process.env.AI_MODEL || 'claude-opus-5-6',
      max_tokens: 8000,
      system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
      output_config: { effort: 'low', format: zodOutputFormat(answerSchema) },
    })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) throw new AiError(`No usable answer (${reply.stop_reason})`)
    return reply.parsed_output
  } catch (error) {
    if (error instanceof AiError) throw error
    throw new AiError(`The Claude API failed: ${error instanceof Error ? error.message : error}`)
  }
}

/** Uses this Mac's Claude Code sign-in and its usage limit. For trying the demo here, never for a live site. */
function claudeCode(user: string) {
  return new Promise<AiAnswer>((resolve, reject) => {
    const run = spawn('claude', [
      '--print', '--restricted', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
      '--output-format', 'json', '--model', process.env.AI_MODEL || 'sonnet', '--effort', 'low',
      '--system-prompt', systemPrompt, '--json-schema', JSON.stringify(jsonSchema),
    ], { cwd: tmpdir(), timeout: 90_000 })
    let out = '', err = ''
    run.stdout.on('data', (d) => (out += d))
    run.stderr.on('data', (d) => (err += d))
    run.on('error', () => reject(new AiError('Claude Code is not installed here')))
    run.on('close', () => {
      try {
        const reply = JSON.parse(out)
        if (reply.is_error) throw new Error(String(reply.result).slice(0, 200))
        resolve(answerSchema.parse(reply.structured_output))
      } catch (error) {
        reject(new AiError(`Claude Code failed: ${err.slice(-200) || (error instanceof Error ? error.message : error)}`))
      }
    })
    run.stdin.end(user)
  })
}
