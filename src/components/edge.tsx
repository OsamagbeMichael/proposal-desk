/** The wavy top of the next layer down. Colour it with a text colour. */
export function Edge({ className, turn = 0 }: { className: string; turn?: number }) {
  let d = 'M0 60'
  for (let x = 0; x <= 1440; x += 24) d += `L${x} ${(28 + Math.sin(x / 170 + turn * 2) * 16 + Math.sin(x / 61 + turn) * 6).toFixed(1)}`
  return <svg aria-hidden viewBox="0 0 1440 58" preserveAspectRatio="none" className={`-mb-px block h-8 w-full sm:h-14 ${className}`}><path d={`${d}L1440 60Z`} fill="currentColor" /></svg>
}
