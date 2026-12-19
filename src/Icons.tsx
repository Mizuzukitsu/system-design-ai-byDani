const paths = {
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6V12L16 14',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  target: 'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12 21 3 M18 3v3h3',
  grid: 'M3 4H21V20H3Z M3 9H21 M10 9V20 M14 14H17 M14 17H16',
  pages: 'M4 3H12V11H4Z M16 3H20V11 M4 15V21H9 M13 15H20V21H13Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15 21 21',
  moon: 'M20 15A9 9 0 0 1 9 3 9 9 0 1 0 20 15Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1V3M12 21V23M1 12H3M21 12H23M4 4 6 6M18 18 20 20M4 20 6 18M18 6 20 4',
  right: 'M9 5 16 12 9 19',
  arrow: 'M4 12H20M13 5 20 12 13 19',
  close: 'M5 5 19 19 M19 5 5 19',
  doc: 'M5 2H14L19 7V22H5Z M14 2V7H19',
  replay: 'M3 4V10H9M3 10A9 9 0 1 1 4 16',
  pause: 'M5 4H9V20H5Z M15 4H19V20H15Z',
  play: 'M6 3 20 12 6 21Z',
  check: 'M4 12 10 18 21 6',
  list: 'M3 5H5M3 12H5M3 19H5M9 5H21M9 12H21M9 19H21',
  levels: 'M4 19V16M9 19V12M14 19V8M19 19V4',
  bulb: 'M9 17V15A7 7 0 1 1 15 15V17Z M10 21H14',
  chat: 'M3 4H21V17H10L5 21V17H3Z M8 9H16 M8 12H13',
  lock: 'M8 10V7A4 4 0 1 1 16 7V10 M5 10H19V21H5Z M12 14V17',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21V19Q4 14 12 14T20 19V21Z',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11V17 M12 7V7.5',
  menu: 'M3 5H21M3 12H21M3 19H21',
  keyboard: 'M2 5H22V19H2Z M6 10H7 M11 10H12 M16 10H17 M8 15H16',
  settings:
    'M3 7H7M11 7H21M3 17H13M17 17H21M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 16, turn = 0 }: { name: IconName; size?: number; turn?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: 'rotate(' + turn + 'deg)' }}
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Mark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      aria-hidden="true"
      stroke="#26211e"
      strokeWidth="1.65"
      strokeLinejoin="round"
    >
      {['#aad4ed', '#cbb9ec', '#f5cd91'].map((color, i) => (
        <g key={color} transform={'translate(16 ' + (23 - i * 7) + ')'}>
          <path d="M-13 -2V2L0 8L13 2V-2Z" fill={color} />
          <path d="M-13 -2L0 -8L13 -2L0 4Z" fill={color} />
        </g>
      ))}
    </svg>
  )
}
export function Folder({ color }: { color: string }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="16"
      viewBox="0 0 20 16"
      fill={color}
      stroke="rgba(38,28,21,.32)"
      strokeWidth=".7"
    >
      <path d="M1 13V3Q1 1 3 1H8L10 3H17Q19 3 19 5V13Q19 15 17 15H3Q1 15 1 13" />
      <path d="M1 5H19" />
      <path d="M2 4V2H8L10 4Z" fill="white" opacity=".35" stroke="none" />
    </svg>
  )
}
