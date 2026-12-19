// The model and trays share a 2:1 projection. Coordinates are local to each actor.
const ink = '#27221f'
export function Paint() {
  const ramps = {
    lilac: ['#f8f2ff', '#d7c1f6'],
    violet: ['#dac6f6', '#b798e0', '#9876c5'],
    sky: ['#effaff', '#bedfff'],
    blue: ['#cde8ff', '#92bfeb', '#719cd1'],
    butter: ['#fff8df', '#ffe0a2'],
    gold: ['#ffe6b1', '#fac774', '#dda355'],
    paper: ['#fffdf7', '#f7eedf'],
    green: ['#ddf0c3', '#91bc85'],
  }
  return (
    <defs>
      {Object.entries(ramps).map(([id, colors]) => (
        <linearGradient key={id} id={id} x2="95%" y2="35%">
          {colors.map((c, i) => (
            <stop key={c} offset={i / (colors.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      ))}
      <filter id="shadow" x="-35%" y="-70%" width="170%" height="250%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <marker
        id="direction"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="5"
        markerHeight="5"
        orient="auto-start-reverse"
      >
        <path d="M0 0L10 5 0 10 2 5Z" fill="var(--ink)" />
      </marker>
    </defs>
  )
}

const diamond =
  'M-88 -6 L-12 -44 Q0 -50 12 -44 L88 -6 Q100 0 88 6 L12 44 Q0 50 -12 44 L-88 6 Q-100 0 -88 -6Z'
function Shadow({ y }: { y: number }) {
  return (
    <path
      d={diamond}
      transform={'translate(0 ' + y + ') scale(1.05)'}
      stroke="none"
      fill="#604424"
      opacity=".22"
      filter="url(#shadow)"
    />
  )
}
function Layer({ y }: { y: number }) {
  return (
    <g transform={'translate(0 ' + y + ')'}>
      <path
        d="M-94 0V15Q-94 19 -88 22L-12 60Q0 66 12 60L88 22Q94 19 94 15V0Z"
        fill="url(#violet)"
      />
      <path d="M0 47V62L10 60 88 21Q93 19 93 15V1Z" fill="#66418c" opacity=".16" stroke="none" />
      <path d={diamond} fill="url(#lilac)" />
      <path d="M-87 2L-10 41Q0 46 10 41L87 2" fill="none" stroke="#fff" opacity=".75" />
      <g transform="translate(-79 18) skewY(26.56)" strokeWidth="1.25">
        <circle r="2.6" fill="#d5efae" />
        <circle cx="9" r="2.6" fill="#fff3cd" />
        <path d="M22 0H43" stroke="#6e5795" strokeWidth="2.6" />
      </g>
      <path d="M53 28V34 M59 25V31 M65 22V28 M71 19V25 M77 16V22" stroke="#5d4478" />
    </g>
  )
}
const nodes = [
  [-53, 0],
  [-32, -11],
  [-32, 11],
  [0, -25],
  [0, 0],
  [0, 25],
  [32, -11],
  [32, 11],
  [53, 0],
]
export function Model({ locked = true }: { locked?: boolean }) {
  return (
    <g stroke={ink} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      <Shadow y={53} />
      <Layer y={30} />
      <Layer y={10} />
      <Layer y={-10} />
      <g transform="translate(0 -10)" strokeWidth="2">
        <path
          d="M-53 0L0 -25 53 0 0 25Z M-32 -11L32 11V-11L-32 11V-11 M0 -25V25 M-53 0H53"
          fill="none"
          stroke="#58446d"
        />
        {nodes.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === 4 ? 8 : 5.6}
            fill={i === 4 ? '#a783da' : i === 0 || i === 8 ? '#d4bdf5' : '#fffaf0'}
          />
        ))}
      </g>
      {locked && (
        <g transform="translate(70 43)">
          <circle r="20" cy="2" fill={ink} />
          <circle r="20" fill="#fcf7ed" />
          <path d="M-5 -2V-6A5 5 0 0 1 5 -6V-2" fill="none" />
          <rect x="-9" y="-2" width="18" height="13" rx="3" fill="#c6a9ee" />
          <path d="M0 3V6" strokeWidth="2.8" />
        </g>
      )}
    </g>
  )
}

export function Tray({ blue, filled }: { blue: boolean; filled: boolean }) {
  const side = blue ? 'url(#blue)' : 'url(#gold)'
  const top = blue ? 'url(#sky)' : 'url(#butter)'
  const deep = blue ? '#709acc' : '#d1974b'
  return (
    <g stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
      <Shadow y={37} />
      <path d={diamond} fill={top} />
      <path d={diamond} transform="scale(.84)" fill={side} strokeWidth="1.7" />
      <path d="M-78 0L-8 -37Q0 -41 8 -37L78 0 0 39Z" fill={deep} opacity=".35" stroke="none" />
      <path d="M-65 6L-7 -23Q0 -27 7 -23L65 6L0 39Z" fill={top} strokeWidth="1.4" />
      {filled && (
        <g transform="translate(0 -17)">
          <path d="M-67 0L0 -34 67 0V5L0 39 -67 5Z" fill="#e1d8ca" />
          <path d="M-67 0L0 -34 67 0 0 34Z" fill="url(#paper)" />
          <path
            d="M-45 0L-25 -10 M-32 6L10 -15 M-19 12L23 -9 M-6 18L18 6"
            stroke={deep}
            strokeWidth="3.7"
          />
        </g>
      )}
      <path
        d="M-94 0V29Q-94 34 -87 37L-12 75Q0 81 12 75L87 37Q94 34 94 29V0Q94 3 88 6L12 44Q0 50 -12 44L-25 37.5L-29 44Q-31 48 -37 45L-66 30Q-70 28 -71 23L-73 13.5L-88 6Q-94 3 -94 0Z"
        fill={side}
      />
      <path
        d="M0 48V77L10 74L87 36Q93 33 93 29V4L88 7L11 46Z"
        stroke="none"
        fill={deep}
        opacity=".39"
      />
      <path
        d="M-89 11L-77 17 M-21 45L-11 50Q0 55 11 50L87 12"
        fill="none"
        stroke="#fff"
        opacity=".74"
        strokeWidth="2.4"
      />
      <g transform="translate(29 44) skewY(-26.56)" strokeWidth="1.7">
        <rect width="38" height="14" rx="3" fill="#fffaef" />
        <path d="M9 7H29" />
      </g>
    </g>
  )
}
export function Profile() {
  return (
    <g stroke={ink} strokeWidth="2">
      <ellipse
        rx="39"
        ry="15"
        cy="26"
        fill="#674c31"
        opacity=".18"
        filter="url(#shadow)"
        stroke="none"
      />
      <path d="M-33 -19V19A33 13 0 0 0 33 19V-19Z" fill="url(#green)" />
      <path d="M-33 3A33 13 0 0 0 33 3" fill="none" />
      <ellipse cy="-19" rx="33" ry="13" fill="#e6f4ce" />
      <circle r="16" cx="23" cy="13" fill="#fffaf0" />
      <circle r="4" cx="23" cy="8" fill="#cee7ae" />
      <path d="M15 22Q15 11 23 14Q31 11 31 22Z" fill="#cee7ae" />
    </g>
  )
}

// A paper feed and a single output slot keep the split hidden until the learner steps forward.
export function Tokenizer() {
  return (
    <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <Shadow y={49} />
      <path
        d="M-94 -5V34Q-94 40 -86 44L-10 82Q0 87 10 82L86 44Q94 40 94 34V-5Z"
        fill="url(#violet)"
      />
      <path d="M0 39V84L10 81L86 43Q93 39 93 34V-4Z" fill="#624592" opacity=".22" stroke="none" />
      <path d="M-94 22Q-94 28 -86 32L-10 70Q0 75 10 70L86 32Q94 28 94 22" fill="none" />
      <path d={diamond} transform="translate(0 -5)" fill="url(#lilac)" />
      <path d="M-87 -3L-9 36Q0 40 9 36L87 -3" fill="none" stroke="#fff" />
      <path d="M-65 -21L-56 -26 13 9 4 14Z" fill="#53465e" />
      <path d="M-60 -22V-66Q-60 -83 -43 -76L10 -50Q-1 -53 -1 -36V8Z" fill="url(#paper)" />
      <path
        d="M-47 -78L11 -49Q21 -44 21 -34L11 -29Q11 -40 2 -43L-60 -73Q-56 -81 -47 -78Z"
        fill="#ede3d9"
      />
      <g transform="translate(-49 -54) skewY(26.56)" stroke="#9579bf" strokeWidth="3.5">
        <path d="M0 0H35M0 10H22M0 20H32" />
      </g>
      <g transform="translate(31 -17) skewY(26.56)" strokeWidth="1.5">
        <rect x="-5" y="-8" width="38" height="16" rx="8" fill="#b69ad3" />
        <circle cx="4" r="4" fill="#bcec90" />
        <circle cx="15" r="4" fill="#ffe1a0" />
        <circle cx="25" r="3" fill="#fffcf2" />
      </g>
      <path d="M-79 13L-14 45V54L-79 22Z" fill="#473657" />
      <path
        d="M-71 21L-22 45Q-25 55 -41 60L-68 70 -117 46 -92 37Q-76 31 -71 21Z"
        fill="url(#paper)"
      />
      <path d="M-107 44L-68 63M-96 40L-57 59" stroke="#b49ad7" strokeWidth="3" />
      <g transform="translate(21 44) skewY(-26.56)" strokeWidth="2">
        <rect width="32" height="14" rx="3" fill="#fcf7ed" />
        <path d="M7 7H25" stroke="#8971b0" strokeWidth="4" />
        <path d="M44 3V11M49 3V11M54 3V11M59 3V11" stroke="#4b355e" />
      </g>
    </g>
  )
}

const packetColors = ['#ffb04e', '#8fc877', '#c8a9eb']
const packetDuration = 0.85
const packetInterval = 0.9
export function packetArrival(order: number) {
  return order * packetInterval + packetDuration
}
export function Packet({ path, color, order }: { path: string; color: number; order: number }) {
  const begin = order * packetInterval + 's'
  return (
    <g opacity="0" aria-hidden="true">
      <circle r="7" stroke="var(--ink)" strokeWidth="2" fill={packetColors[color]} />
      <animateMotion begin={begin} dur={packetDuration + 's'} path={path} fill="freeze" />
      <animate
        attributeName="opacity"
        values="0;1;1;0"
        keyTimes="0;0.05;0.95;1"
        begin={begin}
        dur={packetDuration + 's'}
      />
    </g>
  )
}

export function Label({
  x,
  y,
  text,
  children,
  fill = 'var(--neutral)',
  size = 17,
  padding = 16,
}: {
  x: number
  y: number
  text: string
  children?: React.ReactNode
  fill?: string
  size?: number
  padding?: number
}) {
  const width = Math.ceil(text.length * size * 0.61) + padding * 2
  return (
    <g transform={`translate(${x} ${y})`} data-label="">
      <rect x={-width / 2 + 1} y="-15" width={width} height="35" rx="17.5" fill={ink} />
      <rect
        x={-width / 2}
        y="-17"
        width={width}
        height="35"
        rx="17.5"
        stroke={ink}
        strokeWidth="2"
        fill={fill}
      />
      <text y="6" textAnchor="middle" fill={ink} fontSize={size} fontWeight="750">
        {children ?? text}
      </text>
    </g>
  )
}
