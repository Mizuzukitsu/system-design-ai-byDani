import type { ReactNode } from 'react'

const diamond = 'M-82 -5L-10 -41Q0 -46 10 -41L82 -5Q92 0 82 5L10 41Q0 46 -10 41L-82 5Q-92 0 -82 -5Z'
export function Island({ face, side, children }: { face: string; side: string; children: ReactNode }) {
  return (
    <g
      stroke="#27221f"
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path
        d={diamond}
        transform="translate(0 21)"
        fill="#52331e"
        opacity=".23"
        stroke="none"
        filter="url(#shadow)"
      />
      <path d="M-87 0V15Q-87 18 -82 20L-10 56Q0 61 10 56L82 20Q87 18 87 15V0Z" fill={side} />
      <path d="M0 42V57L9 55 82 19Q86 17 86 15V1Z" fill="#50341a" stroke="none" opacity=".17" />
      <path d={diamond} fill={face} />
      <path d="M-82 1L-9 37Q0 42 9 37L82 1" stroke="#fff" opacity=".68" fill="none" />
      {children}
    </g>
  )
}

function Tree({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="4" rx="20" ry="7" stroke="none" fill="#326440" opacity=".3" />
      <path d="M-4 -26V0Q0 3 4 0V-26" fill="#c28355" />
      <path
        d="M0 -84C-16 -84 -28 -55 -28 -39C-28 -7 28 -7 28 -39C28 -55 16 -84 0 -84Z"
        fill="url(#green)"
      />
      <path
        d="M9 -79C22 -48 14 -23 -21 -26C-5 -9 27 -17 27 -39Q26 -60 9 -79"
        fill="#498867"
        stroke="none"
      />
      <path d="M-17 -54Q-15 -63 -9 -69" fill="none" stroke="#f1f8d3" strokeWidth="4" />
      <path d="M0 -16V-42M0 -29L-9 -38M0 -35L7 -43" fill="none" />
    </g>
  )
}
export function Park() {
  return (
    <Island face="url(#green)" side="#d4ae80">
      <path d="M-59 15Q-38 4 -14 15L20 34L38 25L0 6Q-37 -13 -78 5Z" fill="#fff1bf" stroke="none" />
      <Tree x={-34} y={-3} scale={0.96} />
      <Tree x={6} y={-18} scale={0.68} />
      <g transform="translate(5 29) skewY(-26.565)">
        <path d="M0 0V-11M44 0V-11M-11 -11V-36M33 -11V-36" fill="none" strokeWidth="4" />
        <path d="M-16 -39H38V-25H-16Z" fill="url(#gold)" />
        <path d="M-16 -23H38L49 -13V-9H-5L-16 -19Z" fill="#c38344" />
        <path d="M-16 -23H38L49 -13H-5Z" fill="#ffce83" />
      </g>
      <path d="M-35 19l-2 -5M-31 18l3 -4M60 4l3 -5M57 4l-2 -4" stroke="#38684b" />
    </Island>
  )
}
export function Cafe() {
  return (
    <Island face="url(#butter)" side="url(#gold)">
      <ellipse cx="-5" cy="3" rx="54" ry="26" fill="#995329" opacity=".22" stroke="none" />
      <ellipse cx="-8" cy="-2" rx="52" ry="25" fill="#dda16d" />
      <ellipse cx="-8" cy="-6" rx="52" ry="25" fill="url(#paper)" />
      <ellipse cx="-8" cy="-5" rx="39" ry="18" fill="#eed5b3" stroke="#c09562" />
      <path d="M15 -36C53 -64 54 -11 17 -13L18 -22C40 -21 42 -45 17 -26Z" fill="#fff8e9" />
      <path d="M-43 -43Q-42 9 -8 9Q26 9 27 -43Z" fill="url(#paper)" />
      <path d="M25 -41Q24 2 -6 8Q9 1 11 -35Z" fill="#e1c6a9" stroke="none" />
      <ellipse cx="-8" cy="-43" rx="35" ry="16.5" fill="#fff6e3" />
      <ellipse cx="-8" cy="-42" rx="29" ry="12" fill="#a95c32" stroke="#774223" />
      <path d="M-8 -35C-40 -46 -14 -52 -8 -44C-2 -52 24 -46 -8 -35Z" stroke="none" fill="#ffeac1" />
      <path
        d="M-18 -66C-27 -77 -10 -79 -17 -91M1 -64C-8 -72 8 -77 1 -84"
        fill="none"
        stroke="#96653f"
        strokeWidth="3"
      />
      <g transform="translate(35 12) rotate(-23)">
        <rect x="-16" y="-6" width="32" height="15" rx="5" fill="#b46b3c" />
        <rect x="-16" y="-10" width="32" height="15" rx="5" fill="#f3b565" />
        <path d="M-9 -4h1M-1 -4h1M7 -4h1" stroke="#a7592f" strokeWidth="3" />
      </g>
    </Island>
  )
}
export function Pier() {
  return (
    <Island face="url(#sky)" side="url(#blue)">
      <path
        d="M-66 1l14 -7M-33 -18l11 -5M-31 -9l18 -9M47 6l12 -6M53 10l10 -5M14 25l19 -9"
        fill="none"
        stroke="white"
        strokeWidth="3"
      />
      <path d="M-10 -8L51 -7L43 5Q23 14 -2 5Z" fill="#da7158" />
      <path d="M-12 -10Q23 -5 54 -10L51 -3Q22 2 -10 -4Z" fill="#fff7df" />
      <path d="M19 -10V-86" strokeWidth="3" />
      <path d="M19 -86L-1 -80L19 -74Z" fill="#ea755a" />
      <path d="M13 -71L-18 -17H13Z" fill="#ffcd75" />
      <path d="M24 -76Q54 -42 50 -17H24Z" fill="url(#paper)" />
      <path d="M25 -39H44L46 -32H25Z" fill="#728ec3" stroke="none" />
      <path d="M-63 7L-42 -4L10 22V31L-11 41L-63 15Z" fill="#b77847" />
      <path d="M-63 7L-42 -4L10 22L-11 33Z" fill="url(#gold)" />
      <path d="M-50 13l21 -10M-37 20l21 -11M-24 26l21 -11" stroke="#956439" strokeWidth="1.7" />
      {[-51, -14].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i ? 31 : 12})`}>
          <path d="M-5 -15V7Q0 12 5 7V-15Z" fill="#bb8659" />
          <ellipse cy="-15" rx="5" ry="3" fill="#ffe1a4" />
        </g>
      ))}
    </Island>
  )
}
