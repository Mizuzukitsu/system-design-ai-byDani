// Both clues sit on the same diamond, with the top face centred on the origin.
const top =
  'M-104 -5L-11 -51Q0 -56 11 -51L104 -5Q114 0 104 5L11 51Q0 56 -11 51L-104 5Q-114 0 -104 -5Z'
function Base({ river }: { river: boolean }) {
  return (
    <>
      <path
        d={top}
        transform="translate(0 26) scale(1.02)"
        filter="url(#shadow)"
        fill="#52331e"
        opacity=".25"
        stroke="none"
      />
      <path
        d="M-109 0V17Q-109 21 -104 23L-11 69Q0 74 11 69L104 23Q109 21 109 17V0Z"
        fill={river ? '#caa988' : 'url(#gold)'}
      />
      <path d="M0 53V71L9 69 103 23Q108 21 108 17V1Z" fill="#573513" opacity=".18" stroke="none" />
      <path d={top} fill={river ? 'url(#green)' : 'url(#butter)'} />
      <path d="M-103 2L-10 48Q0 53 10 48L103 2" stroke="#fff" opacity=".68" fill="none" />
    </>
  )
}
function Pine({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="5" rx="17" ry="6" fill="#34572e" opacity=".3" stroke="none" />
      <rect x="-3.5" y="-19" width="7" height="20" rx="2" fill="#be8b58" />
      <path d="M0 -63L-22 -19Q-20 -9 0 -9T22 -19Z" fill="#53977a" />
      <path d="M0 -75L-18 -35Q-18 -28 0 -27T18 -35Z" fill="#79bd88" />
      <path d="M0 -83L-13 -53Q-12 -47 0 -47T13 -53Z" fill="#b9dd94" />
      <path
        d="M0 -79L11 -53L5 -50L16 -35L9 -30L20 -19Q19 -14 0 -11Z"
        fill="#184737"
        opacity=".22"
        stroke="none"
      />
    </g>
  )
}
export function River() {
  return (
    <g
      stroke="#27221f"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <Base river />
      <path
        d="M-67 -23C-53 4 16 -18 1 11Q-6 28 27 43L63 25Q38 16 45 4C62 -26 -17 -16 -25 -44Z"
        fill="url(#blue)"
      />
      <path d="M27 43V61L63 43V25Z" fill="#639bcc" />
      <path
        d="M-49 -22Q-42 -17 -28 -17M-8 -8Q21 -9 14 6M33 5Q25 16 42 23M13 18L18 23M36 42v8M52 34v5"
        fill="none"
        stroke="#e9fbff"
        strokeWidth="3"
      />
      <Pine x={9} y={-28} scale={0.83} />
      <Pine x={52} y={-6} scale={0.64} />
      <Pine x={-64} y={4} scale={0.68} />
      <Pine x={-37} y={20} scale={0.95} />
      <path d="M-21 25Q-14 8 -4 23Q-4 30 -21 25ZM55 9Q63 -6 73 7Q69 13 55 9Z" fill="#ece1ce" />
      <path
        d="M-16 4l-3 -5M-13 3l2 -6M80 0l-2 -5M83 0l3 -4M2 42l-3 -6M5 41l2 -6"
        stroke="#416446"
      />
    </g>
  )
}
function Coins({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(0 ${-i * 9})`}>
          <path d="M-22 -9V0C-22 14 22 14 22 0V-9" fill="url(#gold)" />
          <path d="M-15 -1V6M-10 1V8M12 0V7M17 -2V5" stroke="#a06c2f" strokeWidth="1.5" />
          <ellipse cy="-9" rx="22" ry="10.5" fill="#ffdb78" />
          <ellipse cy="-9" rx="16" ry="7" fill="#ffe9a9" stroke="#c38b3b" strokeWidth="1.5" />
          <path d="M-5 -9L0 -12L5 -9L0 -6Z" fill="#a16b20" stroke="#a16b20" />
        </g>
      ))}
    </g>
  )
}
export function Loan() {
  return (
    <g
      stroke="#27221f"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <Base river={false} />
      <path d="M-84 -1L-14 -36L38 -10L-32 26Z" fill="#d3b57d" stroke="none" />
      <path d="M-84 -8L-14 -43L38 -17L-32 18Z" fill="#d0bfa5" transform="translate(0 5)" />
      <path d="M-84 -8L-14 -43L38 -17L-32 18Z" fill="url(#paper)" />
      <path d="M-62 -9L-17 -31M-53 -4L-23 -19M-43 1L-13 -14" stroke="#8f8177" strokeWidth="3" />
      <path d="M-35 8L-22 1" stroke="#446dbc" strokeWidth="3" />
      <path d="M-5 5L6 24L11 17L21 18L10 -1Z" fill="#c37363" />
      <ellipse cx="4" cy="-2" rx="14" ry="8" fill="#eb9481" />
      <path d="M-2 -2L3 1L10 -5" fill="none" stroke="#fff5ea" />
      <Coins x={43} y={-6} count={6} />
      <Coins x={62} y={10} count={3} />
      <Coins x={24} y={25} count={2} />
    </g>
  )
}
