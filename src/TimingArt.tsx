import { Island } from './PlaceArt'

const ink = '#27221f'

// An unnumbered dial marks the wait. The labelled lanes carry the measured times.
export function Stopwatch({ reduced }: { reduced: boolean }) {
  return (
    <g stroke={ink} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <ellipse
        cx="4"
        cy="82"
        rx="76"
        ry="15"
        fill="#604424"
        opacity=".23"
        filter="url(#shadow)"
        stroke="none"
      />
      <path d="M-8 -74V-96H8V-74M46 -59L61 -76L73 -65L58 -48" fill="url(#paper)" />
      <rect x="-18" y="-104" width="36" height="14" rx="4" fill="url(#gold)" />
      <path d="M-10 -99V-95M-4 -99V-95M2 -99V-95M8 -99V-95" strokeWidth="1.7" />
      <rect
        x="-14"
        y="-100"
        width="28"
        height="13"
        rx="4"
        transform="rotate(44)"
        fill="url(#blue)"
      />
      <circle cx="7" cy="3" r="81" fill="url(#gold)" />
      <circle r="81" fill="url(#butter)" />
      <circle r="70" fill="url(#paper)" />
      <path d="M0 -51A51 51 0 0 1 36 36L0 0Z" fill="url(#lilac)" stroke="none" />
      {Array.from({ length: 30 }, (_, i) => (
        <path
          key={i}
          d={i % 5 ? 'M0 -64V-60' : 'M0 -64V-55'}
          transform={`rotate(${i * 12})`}
          strokeWidth={i % 5 ? 1.7 : 3.5}
        />
      ))}
      <g transform="rotate(135)">
        <path d="M-4 14V-6L0 -47L4 -6V14Z" fill="#ac86da" />
        {!reduced && (
          <animateTransform attributeName="transform" type="rotate" from="0" to="135" dur=".8s" />
        )}
      </g>
      <circle r="7" fill="url(#gold)" />
      <path d="M-73 -14A74 74 0 0 1 -31 -68" fill="none" stroke="#fff" strokeWidth="3" />
    </g>
  )
}

export function Memory() {
  return (
    <Island face="url(#sky)" side="url(#blue)">
      {[-19, 5].map((y) => (
        <g key={y} transform={`translate(-41 ${y + 22}) skewY(-26.565)`}>
          <path d="M-5 0L4 -5H86L90 0L86 4H-4Z" fill="#65738a" />
          <path d="M0 0V-48L-5 -51V-3Z" fill="#467953" />
          <path d="M0 -48L-5 -51H76L81 -48Z" fill="#def2c4" />
          <rect y="-48" width="81" height="48" rx="2" fill="url(#green)" />
          {[7, 25, 43, 61].map((x) => (
            <g key={x}>
              <rect x={x} y="-39" width="13" height="22" rx="2" fill="#4a4756" />
              <path d={`M${x} -9v7m6 -7v7m6 -7v7`} stroke="#fdd374" strokeWidth="3.5" />
            </g>
          ))}
        </g>
      ))}
    </Island>
  )
}
