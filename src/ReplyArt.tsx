import { Island } from './PlaceArt'

// Keep the café desk recognisable when it becomes the small receiving end of the stream.
export function CafeDesk() {
  return (
    <Island face="url(#butter)" side="url(#gold)">
      <path d="M-67 4L-9 -25L42 1L-16 31Z" fill="#784c2a" stroke="none" opacity=".22" />
      <path d="M-66 -5L-9 -34L39 -10V-4L-18 25L-66 1Z" fill="#b3a896" />
      <path d="M-66 -5L-9 -34L39 -10L-18 19Z" fill="url(#paper)" />
      <g transform="translate(-56 -5) matrix(1 -.5 1 .5 0 0)" strokeWidth="1.1">
        <rect width="47" height="22" rx="2" fill="#b7c8d6" />
        <path d="M0 7H47M0 14H47M8 0V22M16 0V14M24 0V14M32 0V14M40 0V22" />
        <rect x="14" y="26" width="19" height="10" rx="2" fill="#dfd8cc" />
      </g>
      <g transform="translate(-66 -5) skewY(-26.565)">
        <rect x="-4" y="-49" width="60" height="48" rx="4" fill="#ad9d89" />
        <rect y="-47" width="60" height="48" rx="4" fill="#51483f" />
        <rect x="4" y="-42" width="52" height="39" rx="1" fill="url(#paper)" strokeWidth="1.3" />
        <path
          d="M13 -34H46Q49 -34 49 -31V-18Q49 -15 46 -15H26L18 -9V-15H13Q10 -15 10 -18V-31Q10 -34 13 -34Z"
          fill="url(#lilac)"
          strokeWidth="1.6"
        />
        {[20, 29, 38].map((x) => (
          <circle key={x} cx={x} cy="-25" r="2" fill="#27221f" stroke="none" />
        ))}
      </g>
      <g transform="translate(49 4)">
        <ellipse rx="19" ry="9" fill="#a76b3b" opacity=".35" stroke="none" />
        <path d="M10 -19C25 -26 23 -6 11 -7" fill="none" strokeWidth="4.5" />
        <path d="M10 -19C25 -26 23 -6 11 -7" fill="none" stroke="#fff8eb" />
        <path d="M-14 -22V-6Q-14 5 0 5T14 -6V-22Z" fill="url(#sky)" />
        <ellipse cy="-22" rx="14" ry="7" fill="#fff5df" />
        <ellipse cy="-21" rx="10" ry="4" stroke="none" fill="#944924" />
        <path d="M-4 -33C-10 -40 -1 -43 -5 -50M5 -33Q1 -37 6 -43" fill="none" stroke="#a16d44" />
      </g>
    </Island>
  )
}

export function Server() {
  return (
    <Island face="url(#sky)" side="url(#blue)">
      {[0, -23, -46].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M-53 -25V-5L0 22L53 -5V-25Z" fill="url(#blue)" />
          <path d="M0 2V22L53 -5V-25Z" fill="#84a9d8" />
          <path d="M-53 -25L0 -52L53 -25L0 2Z" fill="url(#sky)" />
          <g transform="translate(-43 -10) skewY(26.565)">
            <circle r="3" fill="#c6ef95" />
            <circle cx="10" r="3" fill="#fff4c9" />
            <path d="M23 0H34" strokeWidth="3" />
          </g>
          <path d="M18 -1V6M26 -5V2M34 -9V-2M42 -13V-6" stroke="#365784" />
        </g>
      ))}
    </Island>
  )
}

export const breakAt = 1
export const pullTime = 0.38

// The recovery view starts after the cable has already separated.
export function Cable({
  small,
  reduced,
  port,
  y,
}: {
  small: boolean
  reduced: boolean
  port: number
  y: number
}) {
  const gap = small ? 36 : 52
  const ink = '#27221f'
  return (
    <g transform={`translate(0 ${y})`} stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={`M${port} 0H${gap + 17}`} stroke="var(--ink)" strokeWidth="5">
            {!reduced && (
              <animate
                attributeName="d"
                values={`M${port} 0H17;M${port} 0H17;M${port} 0H${gap + 17}`}
                keyTimes={`0;${breakAt / (breakAt + pullTime)};1`}
                dur={breakAt + pullTime + 's'}
              />
            )}
          </path>
          <g data-plug={side} transform={`translate(${gap} 0)`}>
            {!reduced && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values={`0 0;0 0;${gap} 0`}
                keyTimes={`0;${breakAt / (breakAt + pullTime)};1`}
                dur={breakAt + pullTime + 's'}
              />
            )}
            {side === 1 && <path d="M0 -7H-11V-3H0M0 3H-11V7H0" fill="url(#gold)" />}
            <rect x="14" y="-6" width="13" height="12" rx="3" fill="url(#blue)" />
            <path d="M0 -12H12Q19 -12 19 -5V5Q19 12 12 12H0Z" fill="url(#sky)" />
            <path d="M7 -6V6M12 -6V6" opacity=".6" />
          </g>
        </g>
      ))}
      <g data-break="">
        <circle r={small ? 14 : 18} fill="#ff957e" />
        <path d="M-6 -6L6 6M6 -6L-6 6" strokeLinecap="round" strokeWidth="4" />
        {!reduced && (
          <animate attributeName="opacity" values="0;0;1" keyTimes="0;.9;1" dur="1.55s" />
        )}
      </g>
    </g>
  )
}
