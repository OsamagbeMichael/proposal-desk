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

/** One channel: the core that was found, and a wooden block where there is none. */
export function Core({ answer: a, slim }: { answer: Row; slim?: boolean }) {
  const fill = fillOf(a)
  return (
    <span className={`channel flex ${slim ? 'h-6' : 'h-7'} min-w-0 flex-1 ${a.state === 'approved' ? 'is-wet' : ''}`}>
      {(fill === 'full' || fill === 'part') && (
        <span className="core flex min-w-0" style={{ width: fill === 'part' ? '66%' : '100%' }}>
          {a.claims.map((c, i) => (
            <span key={i} data-piece={`${a.no}-${i}`} className={`rock round ${rock(c)} snap-${(a.no + i) % 3} min-w-4`} style={{ flex: `${Math.max(30, c.text.length)} 1 0` }}>
              <span className="wet" />
              {c.flag && !c.ok && <span className="paint-mark" />}
            </span>
          ))}
        </span>
      )}
      {(fill === 'none' || fill === 'part') && (
        <span className="wood block-in my-0.5 ml-1 flex min-w-0 items-center truncate px-2 text-[13px] leading-none">
          {fill === 'none' ? 'Nothing on file' : a.ask ? `Ask ${firstName(a.ask.who)}` : ''}
        </span>
      )}
    </span>
  )
}

export function Tray({ answers, selected, onSelect, slim }: { answers: Row[]; selected?: number; onSelect?: (no: number) => void; slim?: boolean }) {
  return (
    <ol className="box grid gap-1.5" aria-label="The core box: one row for each question">
      {answers.map((a) => {
        const inside = <>
          <span className="w-6 shrink-0 pt-0.5 text-right text-sm font-bold tabular-nums">{a.no}</span>
          <span className="w-30 shrink-0 truncate pt-0.5 text-sm font-semibold sm:w-36">{a.short}</span>
          <Core answer={a} slim={slim} />
        </>
        return (
          <li key={a.no}>
            {onSelect
              ? <button type="button" aria-pressed={selected === a.no} aria-label={`Question ${a.no}, ${a.short}: ${saidAloud(a)}`} onClick={() => onSelect(a.no)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded px-1 py-0.5 text-left ${selected === a.no ? 'bg-sheet' : 'hover:bg-white/35'}`}>{inside}</button>
              : <span className="flex items-center gap-2.5 px-1">{inside}</span>}
          </li>
        )
      })}
    </ol>
  )
}
