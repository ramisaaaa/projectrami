// Original SVG scene. The bedding, throw, frame and wall use the editor's colours.
export default function BedroomScene({ look, theme, playing }) {
  const { bedding, wood, walls, accent } = theme.palette
  const loft = look === 'industrial'
  const arch = look === 'boho' || look === 'scandinavian'
  const frame = loft ? '#34424a' : '#fffaf1'
  return (
    <svg className={playing ? 'scene playing' : 'scene'} viewBox="0 0 620 465" role="img"
      aria-label={theme.name + ' bedroom with ' + theme.palettes[0].name + ' colours'}>
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#9ebdd0" /><stop offset="1" stopColor="#ffe6cb" />
        </linearGradient>
        <linearGradient id="shade">
          <stop stopColor="#503533" stopOpacity=".17" /><stop offset="1" stopColor="#bc9184" stopOpacity=".04" />
        </linearGradient>
        <clipPath id="view"><rect x="380" y="44" width="184" height="252" rx={arch ? 92 : 2} /></clipPath>
      </defs>
      <rect width="620" height="465" fill={walls} />
      <rect width="620" height="344" fill="url(#shade)" />
      {loft && Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M0 ${i * 34}h620 m-580 0v34 m120 0v-34 m120 0v34 m120 0v-34`} stroke="#ede2df" opacity=".5" />
      ))}
      <path fill={wood} d="M0 344h620v121H0z" />
      <path fill="#fff4df" opacity=".4" d="M0 344h620v121H0z" />
      <path fill="#fff3c9" opacity=".48" d="M380 296h184L308 465H44z" />
      <g clipPath="url(#view)">
        <rect x="380" y="44" width="184" height="252" fill="url(#sky)" />
        <circle className="sun" cx="492" cy="133" r="35" fill="#fff4d4" />
        <path fill="#8ba9aa" d="M365 233q88-4 201-64v140H365z" />
        <path fill="#647f79" d="M370 207q110 14 220 88v18H370z" />
        <path stroke={frame} strokeWidth="6" d="M472 44v260M380 178h184" />
        {loft && <path stroke={frame} strokeWidth="4" d="M426 44v260M518 44v260M380 112h184M380 240h184" />}
      </g>
      <rect x="380" y="44" width="184" height="252" rx={arch ? 92 : 2} stroke={frame} strokeWidth="10" fill="none" />
      <g transform="translate(188 57)">
        <rect width="115" height="126" fill={wood} />
        <rect x="5" y="5" width="105" height="116" fill="#fff8eb" />
        <circle cx="69" cy="43" r="23" fill={bedding} />
        <path d="M16 101Q27 36 99 88v20H16z" fill={accent} />
      </g>
      <g className="pendant">
        <path d="M90 -10v119" stroke="#634c42" strokeWidth="3" />
        <circle cx="90" cy="128" r="20" fill="#fff6d6" />
        <path d={loft ? 'M65 90h50l34 39H31z' : 'M30 129a60 46 0 0 1 120 0z'} fill={look === 'boho' ? wood : accent} />
      </g>
      <ellipse cx="276" cy="397" rx="261" ry="48" fill="#f2e6da" />
      <ellipse cx="255" cy="398" rx="194" ry="19" fill="#37281f" opacity=".13" />
      <rect x="52" y="206" width="309" height="157" rx={arch ? 57 : 10} fill={wood} />
      <path stroke={wood} strokeWidth="14" d="M77 351v44m331-44v44" />
      <rect x="49" y="336" width="388" height="36" rx="8" fill={wood} />
      <rect x="46" y="278" width="394" height="76" rx="22" fill={bedding} />
      <rect x="70" y="241" width="134" height="59" rx="19" fill="#fffbf6" transform="rotate(-5 137 270)" />
      <rect x="210" y="239" width="126" height="59" rx="19" fill="#f6eee5" transform="rotate(4 273 268)" />
      <path d="M228 302h120q32 0 32 32v49H266v-47q0-34-38-34" fill={accent} />
      <path d="M266 369h114m-114 6h114" stroke="#fffaf0" strokeWidth="3" opacity=".7" />
      {look === 'boho' && <path d="M270 342l18-16 18 16 18-16 18 16 18-16 16 16" fill="none" stroke="#fdf0d9" strokeWidth="5" />}
      <path d="M475 341h110m-98 0v47m86-47v47" stroke={wood} strokeWidth="10" />
      <path d="M530 313q-58-24-53-63 47 8 53 63-12-62 21-86 11 44-21 86 25-53 58-43-6 31-58 43" fill="#527269" />
      <path d="M511 299h37l12 37h-61z" fill="#fff8ed" />
    </svg>
  )
}
