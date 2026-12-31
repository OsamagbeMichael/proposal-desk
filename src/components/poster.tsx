/** The first screen: PROVE IT, buried in the ground, with a drill going down to fetch the answers. */
const INK = '#17130f', CREAM = '#fff4d6', DARK = 'rgb(0 0 0 / 0.34)'
const ground = ['#3a2417', '#f0562f', '#ffbf2e', '#1f8a74', '#2b3fb0'], letters = ['#ffbf2e', CREAM, '#2b3fb0', '#ffd9c4', CREAM]

/** The top edge of a layer. Layers never lie flat. */
const edge = (y: number, k: number, wide: number) => {
  let d = ''
  for (let x = 0; x <= wide; x += 24) d += `L${x} ${(y + Math.sin(x / 170 + k * 2) * 17 + Math.sin(x / 61 + k) * 6).toFixed(1)}`
  return d
}

function Patterns({ id }: { id: string }) {
  const p = (i: number, w: number, h: number, inside: React.ReactNode) => <pattern id={`${id}${i}`} width={w} height={h} patternUnits="userSpaceOnUse">{inside}</pattern>
  return (
    <>
      {p(0, 26, 20, <path d="M3 14l5-9M15 18l4-8" stroke={DARK} strokeWidth={3} />)}
      {p(1, 64, 18, <path d="M4 5H36M44 14H62" stroke={DARK} strokeWidth={4} />)}
      {p(2, 24, 24, <g fill={DARK}><circle cx={6} cy={6} r={3} /><circle cx={18} cy={17} r={2.2} /></g>)}
      {p(3, 70, 56, <g fill="none" stroke={DARK} strokeWidth={4}><ellipse cx={20} cy={18} rx={13} ry={8} /><path d="M46 40l12-9l8 12z" fill={DARK} stroke="none" /></g>)}
      {p(4, 90, 48, <path d="M0 1H90M0 25H90M24 1V25M68 25V48" stroke={DARK} strokeWidth={4} fill="none" />)}
    </>
  )
}

function Layers({ id, tops, colours, wide, deep }: { id: string; tops: number[]; colours: string[]; wide: number; deep: number }) {
  return <>{tops.map((y, i) => {
    const d = `M0 ${deep}${edge(y, i, wide)}L${wide} ${deep}Z`
    return <g key={i}><path d={d} fill={colours[i]} /><path d={d} fill={`url(#${id}${i})`} /></g>
  })}</>
}

function Rig({ rod, core, id }: { rod: number; core: [y: number, h: number, layer: number][]; id: string }) {
  return (
    <>
      <g fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
        <path d="M-52 158L0 14L52 158M-36 112H36M-22 72H23" /><rect x={68} y={104} width={118} height={46} fill="#f0562f" />
        <circle cx={94} cy={156} r={15} fill={INK} /><circle cx={160} cy={156} r={15} fill={INK} /><path d="M148 104V62h36v42" />
      </g>
      <g className="rod">
        <rect x={-26} y={-900} width={52} height={900 + rod} fill={INK} />
        {core.map(([y, h, i]) => <g key={y}><rect x={-19} y={y} width={38} height={h} fill={ground[i]} /><rect x={-19} y={y} width={38} height={h} fill={`url(#${id}${i})`} /></g>)}
        <path d={`M-40 ${rod - 2}H40L22 ${rod + 52}L0 ${rod + 32}L-22 ${rod + 52}Z`} fill={CREAM} stroke={INK} strokeWidth={6} />
      </g>
    </>
  )
}

const Found = ({ y, what, where }: { y: number; what: string; where: string }) => (
  <g className="found hidden lg:block">
    <path d={`M1088 ${y + 4}H1130`} stroke={INK} strokeWidth={5} /><rect x={1130} y={y - 30} width={276} height={70} fill={INK} />
    <text x={1146} y={y - 3} fontSize={21} fontWeight={800} fill={CREAM}>{what}</text><text x={1146} y={y + 24} fontSize={18} fontWeight={500} fill={CREAM}>{where}</text>
  </g>
)

const heavy = { fontVariationSettings: '"wdth" 150, "wght" 900' }

export function Poster({ children }: { children: React.ReactNode }) {
  const wide = [150, 226, 360, 500, 668], tall = [96, 150, 236, 330, 474]
  return (
    <div className="poster font-display">
      <h1 className="sr-only">Prove it: 20 client questions, answered from the firm&apos;s own files</h1>
      <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 hidden size-full md:block">
        <defs><Patterns id="w" /><clipPath id="prove-w"><text x={34} y={498} fontSize={382} textLength={1372} lengthAdjust="spacingAndGlyphs" style={heavy}>PROVE</text><text x={34} y={800} fontSize={382} textLength={430} lengthAdjust="spacingAndGlyphs" style={heavy}>IT</text></clipPath></defs>
        <Layers id="w" tops={wide} colours={ground} wide={1440} deep={1000} />
        <g clipPath="url(#prove-w)"><rect width={1440} height={1000} fill={CREAM} /><Layers id="w" tops={wide} colours={letters} wide={1440} deep={1000} /></g>
        <g transform="translate(1062 0)"><Rig id="w" rod={700} core={[[190, 60, 0], [262, 92, 1], [366, 120, 2], [498, 150, 3]]} /></g>
        <Found y={586} what="Similar work" where="Alder Reach, page 1" /><Found y={676} what="ISO 9001" where="nothing on file" />
      </svg>
      <svg aria-hidden viewBox="0 0 390 540" className="block w-full md:hidden">
        <defs><Patterns id="t" /><clipPath id="prove-t">
          <text transform="translate(12 302) scale(1 1.72)" fontSize={122} textLength={366} lengthAdjust="spacingAndGlyphs" style={heavy}>PROVE</text>
          <text transform="translate(12 524) scale(1 1.55)" fontSize={180} textLength={214} lengthAdjust="spacingAndGlyphs" style={heavy}>IT</text>
        </clipPath></defs>
        <Layers id="t" tops={tall} colours={ground} wide={408} deep={600} />
        <g clipPath="url(#prove-t)"><Layers id="t" tops={tall} colours={letters} wide={408} deep={600} /></g>
        <g transform="translate(296 22) scale(.5)"><Rig id="t" rod={860} core={[[170, 100, 0], [282, 160, 1], [454, 180, 2], [646, 170, 3]]} /></g>
      </svg>
      <div className="poster-words">{children}</div>
    </div>
  )
}
