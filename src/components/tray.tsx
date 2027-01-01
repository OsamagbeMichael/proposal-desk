import type { Answer } from '@/lib/types'
import rowDry from '@/pictures/row-dry.jpg'
import rowWet from '@/pictures/row-wet.jpg'
import { fillOf, firstName, KIND_NAMES } from '@/lib/looks'

type Row = Pick<Answer, 'no' | 'short' | 'state' | 'claims' | 'ask'>

/** The one thing the partner needs to know about a row. */
function status(a: Row) {
  const fill = fillOf(a)
  if (fill === 'waiting') return ''
  if (a.state === 'approved') return 'Approved'
  if (fill === 'none') return 'Nothing on file'
  if (fill === 'part' && a.ask) return `Ask ${firstName(a.ask.who)}`
  return a.claims.some((c) => c.flag && !c.ok) ? 'Check' : 'Ready'
}

function saidAloud(a: Row) {
  if (fillOf(a) === 'waiting') return 'not drafted yet'
  const kinds = [...new Set(a.claims.map((c) => (c.proof[0] ? KIND_NAMES[c.proof[0].kind].toLowerCase() : 'your own words')))].join(', ')
  return `${kinds && `from ${kinds}`}${a.claims.some((c) => c.flag && !c.ok) ? ', something to check' : ''}`
}

/** One channel: the core that was found, one piece for each sentence, and an empty end where the files ran out. */
function Core({ answer: a }: { answer: Row }) {
  const fill = fillOf(a)
  return (
    <span className={`channel my-[5px] flex min-w-0 flex-1 ${a.state === 'approved' ? 'is-wet' : ''}`}>
      {(fill === 'full' || fill === 'part') && (
        <span className="core flex min-w-0 gap-[3px]" style={{ width: fill === 'part' ? '66%' : '100%' }}>
          {a.claims.map((c, i) => (
            <span key={i} data-piece={`${a.no}-${i}`} className="rock min-w-3" style={{ flex: `${Math.max(30, c.text.length)} 1 0`, backgroundPosition: `${(a.no * 37 + i * 23) % 100}% 0` }}><span className="wet" /></span>
          ))}
        </span>
      )}
    </span>
  )
}

export function Tray({ answers, selected, onSelect }: { answers: Row[]; selected: number; onSelect: (no: number) => void }) {
  return (
    <ol className="py-4 text-sheet" style={{ '--dry': `url(${rowDry.src})`, '--wet': `url(${rowWet.src})` } as React.CSSProperties} aria-label="The 20 answers, one row for each question">
      {answers.map((a) => {
        const on = selected === a.no, said = status(a)
        return (
          <li key={a.no}>
            <button type="button" aria-pressed={on} onClick={() => onSelect(a.no)} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_38%] items-stretch gap-x-3 px-5 text-left sm:flex sm:px-10 ${on ? 'bg-sheet text-ink' : 'hover:bg-sheet/8'}`}>
              <span className="flex min-h-11 shrink-0 items-center gap-3 sm:w-48">
                <span className="w-6 shrink-0 text-right tabular-nums">{a.no}</span><span className="truncate">{a.short}</span>
              </span>
              <Core answer={a} />
              <span className={`col-span-2 -mt-1 flex items-center pb-1.5 pl-[2.1rem] text-[15px] sm:mt-0 sm:w-32 sm:shrink-0 sm:pb-0 sm:pl-2 ${said === 'Ready' || said === 'Approved' || !said ? 'opacity-75' : 'font-medium'}`}>{said}</span>
              <span className="sr-only">{saidAloud(a)}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
