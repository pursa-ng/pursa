/* Small brand illustrations for empty states. Flat colour only, Pursa palette. */

const navy = "var(--brand-navy)"
const blue = "var(--brand-blue)"
const sky = "var(--brand-sky)"
const card = "var(--surface-card)"
const muted = "var(--surface-muted)"
const line = "var(--border-strong)"
const green = "var(--money-in)"
const red = "var(--money-out)"
const sun = "var(--accent-sunflower)"

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 240 160" className="h-auto w-full max-w-[260px]" aria-hidden>
      <ellipse cx="120" cy="146" rx="92" ry="8" fill={muted} />
      {children}
    </svg>
  )
}

export function CalendarArt() {
  return (
    <Frame>
      <rect x="52" y="26" width="136" height="112" rx="16" fill={card} stroke={line} />
      <path d="M52 42a16 16 0 0 1 16-16h104a16 16 0 0 1 16 16v14H52z" fill={navy} />
      <rect x="82" y="16" width="8" height="22" rx="4" fill={sky} />
      <rect x="150" y="16" width="8" height="22" rx="4" fill={sky} />
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => (
        <rect key={`${r}${c}`} x={66 + c * 23} y={66 + r * 17} width="16" height="11" rx="3"
          fill={r === 2 && c === 3 ? blue : muted} />
      )))}
      <circle cx="184" cy="124" r="20" fill={sun} />
      <text x="184" y="130" textAnchor="middle" fontSize="16" fontWeight="800" fill={navy}>₦</text>
    </Frame>
  )
}

export function ActivityArt() {
  return (
    <Frame>
      <rect x="40" y="22" width="160" height="116" rx="16" fill={card} stroke={line} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(56 ${40 + i * 32})`}>
          <rect width="22" height="22" rx="7" fill={i === 1 ? "var(--money-out-tint)" : "var(--money-in-tint)"} />
          <path d={i === 1 ? "M7 15l8-8M9 7h6v6" : "M15 7l-8 8M13 15H7V9"} stroke={i === 1 ? red : green} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="32" y="4" width={60 - i * 10} height="6" rx="3" fill={line} />
          <rect x="32" y="14" width={40} height="5" rx="2.5" fill={muted} />
          <rect x="104" y="7" width="24" height="7" rx="3.5" fill={i === 1 ? red : green} opacity=".8" />
        </g>
      ))}
    </Frame>
  )
}

export function BooksArt() {
  return (
    <Frame>
      <rect x="60" y="34" width="92" height="104" rx="12" fill={sky} opacity=".55" transform="rotate(-8 106 86)" />
      <rect x="74" y="28" width="96" height="108" rx="12" fill={navy} />
      <rect x="74" y="28" width="14" height="108" rx="7" fill={blue} />
      <rect x="98" y="48" width="56" height="7" rx="3.5" fill={sky} />
      <rect x="98" y="62" width="40" height="5" rx="2.5" fill="#ffffff" opacity=".35" />
      <circle cx="166" cy="112" r="22" fill={card} stroke={line} />
      <path d="M156 112l7 7 13-14" stroke={green} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  )
}

export function BankArt() {
  return (
    <Frame>
      <path d="M60 62l60-34 60 34z" fill={navy} />
      <rect x="56" y="62" width="128" height="8" rx="2" fill={blue} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={70 + i * 28} y="76" width="12" height="44" rx="3" fill={muted} stroke={line} />)}
      <rect x="52" y="122" width="136" height="12" rx="3" fill={navy} />
      <circle cx="120" cy="46" r="7" fill={sun} />
      <rect x="150" y="96" width="56" height="34" rx="9" fill={card} stroke={line} />
      <rect x="158" y="105" width="26" height="5" rx="2.5" fill={line} />
      <rect x="158" y="115" width="38" height="7" rx="3.5" fill={green} opacity=".8" />
    </Frame>
  )
}

export function TeamArt() {
  const person = (x: number, y: number, c: string, s = 1) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r="12" fill={c} />
      <path d="M-20 34a20 20 0 0 1 40 0z" fill={c} />
    </g>
  )
  return (
    <Frame>
      <path d="M120 58v22M120 80H74v18M120 80h46v18" stroke={line} strokeWidth="3" fill="none" strokeLinecap="round" />
      {person(120, 30, navy, 1.05)}
      {person(74, 110, "var(--subleader)", .85)}
      {person(166, 110, sky, .85)}
      <circle cx="196" cy="58" r="16" fill={blue} />
      <path d="M196 51v14M189 58h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </Frame>
  )
}

export function AllClearArt() {
  return (
    <Frame>
      <circle cx="120" cy="78" r="50" fill="var(--money-in-tint)" />
      <circle cx="120" cy="78" r="34" fill={green} />
      <path d="M104 78l11 11 22-23" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="62" cy="40" r="5" fill={sun} />
      <circle cx="182" cy="50" r="4" fill={sky} />
      <circle cx="176" cy="118" r="6" fill={sun} opacity=".7" />
    </Frame>
  )
}
