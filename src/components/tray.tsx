import type { Answer } from '@/lib/types'
import { fillOf, firstName, KIND_NAMES, rock } from '@/lib/looks'

type Row = Pick<Answer, 'no' | 'short' | 'state' | 'claims' | 'ask'>

function saidAloud(a: Row) {
  const fill = fillOf(a)
  if (fill === 'waiting') return 'not drilled yet'
  if (fill === 'none') return 'nothing on file'
  const kinds = [...new Set(a.claims.map((c) => (c.proof[0] ? KIND_NAMES[c.proof[0].kind].toLowerCase() : 'your own words')))].join(', ')
  const check = a.claims.some((c) => c.flag && !c.ok) ? ', something to check' : ''
  return `${a.state === 'approved' ? 'approved' : 'draft'}, from ${kinds}${fill === 'part' ? ', partly on file' : ''}${check}`
}

/** One channel: the core that was found, and a hole with words in it where there is none. */
export function Core({ answer: a }: { answer: Row }) {
  const fill = fillOf(a)
  return (
    <span className={`channel flex h-9 sm:h-10 min-w-0 flex-1 ${a.state === 'approved' ? 'is-wet' : ''}`}>
      {(fill === 'full' || fill === 'part') && (
        <span className="core flex min-w-0" style={{ width: fill === 'part' ? '66%' : '100%' }}>
          {a.claims.map((c, i) => (
            <span key={i} data-piece={`${a.no}-${i}`} className={`rock ${rock(c)} snap-${(a.no + i) % 3} min-w-4`} style={{ flex: `${Math.max(30, c.text.length)} 1 0` }}>
              <span className="wet" />
              {c.flag && !c.ok && <span className="paint-mark" />}
            </span>
          ))}
        </span>
      )}
      {(fill === 'none' || fill === 'part') && (
        <span className="flex min-w-0 items-center truncate px-3 text-sm font-bold text-sheet">
          {fill === 'none' ? 'Nothing on file' : a.ask ? `Ask ${firstName(a.ask.who)}` : ''}
        </span>
      )}
    </span>
  )
}

export function Tray({ answers, selected, onSelect }: { answers: Row[]; selected: number; onSelect: (no: number) => void }) {
  return (
    <ol className="box grid gap-[3px] py-[3px]" aria-label="The ground: one layer for each question">
      {answers.map((a) => (
        <li key={a.no}>
          <button type="button" aria-pressed={selected === a.no} onClick={() => onSelect(a.no)} className="group flex w-full cursor-pointer items-stretch text-left">
            <span className={`flex w-36 shrink-0 items-center gap-2 px-2 text-sm font-bold sm:w-48 sm:px-3 sm:text-base ${selected === a.no ? 'bg-ochre text-ink' : 'group-hover:bg-sheet/20'}`}>
              <span className="w-5 shrink-0 text-right tabular-nums sm:w-6">{a.no}</span><span className="truncate">{a.short}</span>
            </span>
            <Core answer={a} />
            <span className="sr-only">{saidAloud(a)}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
