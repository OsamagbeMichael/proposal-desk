/** Turns text into 384 numbers that stand for its meaning. Runs on our own machine, so it is free and private. */
export const MODEL = 'Xenova/multilingual-e5-small'
type Embed = (texts: string[], options: object) => Promise<{ tolist(): number[][] }>
let model: Promise<Embed> | null = null

async function start(): Promise<Embed> {
  const { pipeline, env } = await import('@huggingface/transformers')
  env.cacheDir = process.env.VERCEL ? '/tmp/models' : '.models'
  return (await pipeline('feature-extraction', MODEL, { dtype: 'q8' })) as unknown as Embed
}

/** This model was trained with "query: " in front of questions and "passage: " in front of texts. */
export async function toNumbers(kind: 'query' | 'passage', texts: string[]): Promise<number[][]> {
  model ??= start()
  model.catch(() => { model = null }) // a failed download may be tried again
  const out = await (await model)(texts.map((t) => `${kind}: ${t}`), { pooling: 'mean', normalize: true })
  return out.tolist().map((v) => v.map((n) => Math.round(n * 1e5) / 1e5))
}
