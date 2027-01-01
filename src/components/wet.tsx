'use client'

import Image from 'next/image'
import { useState } from 'react'
import dry from '@/pictures/core-dry.jpg'
import wet from '@/pictures/core-wet.jpg'

/** The same piece of core, dry and wet. Dragging pours the water. */
export function Wet() {
  const [at, setAt] = useState(52)
  // The handle is 3.5rem wide, so its middle never quite reaches the edges. The water line follows the handle.
  const line = `calc(1.75rem + ${at / 100} * (100% - 3.5rem))`
  return (
    <div className="relative aspect-[4/3] overflow-hidden mask-[linear-gradient(#0000,#000_12%,#000_86%,#0000)] sm:aspect-[2/1]">
      <Image src={dry} alt="A piece of banded rock core. Dry, it looks grey." fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 calc(100% - ${line}) 0 0)` }}>
        <Image src={wet} alt="The same core, wet: black, cream and rust bands." fill sizes="100vw" className="object-cover" />
      </div>
      <span aria-hidden className="absolute inset-y-0 w-px bg-sheet/70" style={{ left: line }} />
      <input type="range" className="pour" aria-label="Wet the core" min={0} max={100} value={at} onChange={(e) => setAt(+e.target.value)} />
    </div>
  )
}
