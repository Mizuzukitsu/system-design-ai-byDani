import {
  matchKeys,
  matches,
  outputs,
  query,
  checkWords,
  prefix,
  rows,
  vector,
  type Row,
} from '../fixtures/L03'
import { Label, Model, Paint, Packet } from './Artwork'
import { Loan, River } from './ContextArt'
import type { Scene } from './state'

const ink = '#27221f'
type Props = {
  scene: Scene
  small: boolean
  reduced: boolean
  select: (position: number) => void
  vectors: boolean
  replay: boolean
}

const colors: Record<string, [string, string]> = {
  river: ['sky', 'blue'],
  savings: ['butter', 'gold'],
  bank: ['lilac', 'violet'],
}
function Tile({
  x,
  word,
  position,
  active,
  masked,
  value,
  onSelect,
  context,
  delay,
  quiz,
  simple,
}: {
  x: number
  word: string
  position?: number
  active?: boolean
  masked?: boolean
  value?: string
  onSelect?: () => void
  context?: string
  delay?: number
  quiz?: boolean
  simple?: boolean
}) {
  const [face, side] = colors[word] ?? ['paper', 'paper']
  const height = value || (masked && !simple) ? 66 : 54
  const label = position
    ? [context, 'word ' + position, masked ? 'hidden' : word, value].filter(Boolean).join(', ')
    : 'Look up “bank” in “' + context + ' bank”'
  return (
    <g transform={`translate(${x} 0)`} className="tokenTile" data-word={word} data-masked={masked}>
      <g opacity={delay === undefined ? 1 : 0}>
        {delay !== undefined && (
          <animate
            key={delay}
            attributeName="opacity"
            values="0;1"
            begin={delay + 's'}
            dur=".24s"
            fill="freeze"
          />
        )}
        <g stroke={ink} strokeWidth="2">
          {position && (
            <>
              <circle
                cy={-height / 2 - 22}
                r="14"
                fill={active ? 'var(--mint)' : 'var(--neutral)'}
              />
              <text y={-height / 2 - 16} fill={ink} stroke="none" fontWeight="800" fontSize="17">
                {position}
              </text>
            </>
          )}
          <rect
            x="-52"
            y={-height / 2 + 6}
            width="104"
            height={height + 2}
            rx="10"
            fill={`url(#${side})`}
          />
          <rect
            x="-52"
            y={-height / 2}
            width="104"
            height={height}
            rx="10"
            fill={`url(#${face})`}
          />
          {masked && (
            <rect x="-52" y={-height / 2} width="104" height={height} rx="10" fill="url(#hatch)" />
          )}
          {active && (
            <rect x="-47" y={-height / 2 + 5} width="94" height={height - 10} rx="6" fill="none" />
          )}
        </g>
        {masked && !quiz ? (
          <g fill="var(--neutral)" stroke={ink} strokeWidth="2.5" strokeLinecap="round">
            <path d="M-8 -3V-8a8 8 0 0 1 16 0V-3" fill="none" />
            <rect x="-13" y="-4" width="26" height="20" rx="4" />
            <path d="M0 4V9" strokeWidth="3.5" />
          </g>
        ) : (
          <text
            y={value ? -3 : 7}
            fontSize={word.length > 6 ? 17 : word.length > 5 ? 19 : 21}
            fontWeight="800"
            fill={ink}
          >
            {masked ? '?' : word}
          </text>
        )}
        {value && (
          <text y="20" fontSize="17" fontWeight="650" fill={ink}>
            {value}
          </text>
        )}
        {simple && (
          <text y="67" fontSize="16" fontWeight={active ? 800 : 600} fill="var(--read)">
            {active ? '↑ Now' : masked ? (quiz ? 'Later' : 'Masked') : 'Earlier'}
          </text>
        )}
      </g>
      {onSelect && (
        <foreignObject x="-52" y={-height / 2} width="104" height={height}>
          <button
            className="tokenButton"
            onClick={onSelect}
            aria-label={label}
            aria-pressed={position ? !!active : undefined}
          />
        </foreignObject>
      )}
    </g>
  )
}

function Arrow({ path, travel, order = 0 }: { path: string; travel: boolean; order?: number }) {
  return (
    <g aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2.3"
        markerEnd="url(#direction)"
      />
      {travel && <Packet path={path} color={order % 3} order={order} />}
    </g>
  )
}

function Mix({ row, reduced, pitch }: { row: Row; reduced: boolean; pitch: number }) {
  return (
    <>
      {row.tokens.map(({ word, weight, masked }, i) => {
        const x = (i - (row.tokens.length - 1) / 2) * pitch
        if (masked)
          return (
            <g key={word} data-stop={i + 1}>
              <path d={`M${x} 47v18m-10 0h20`} fill="none" stroke="var(--ink)" strokeWidth="3" />
              <Label x={x} y={91} text="× Masked" size={15} fill="#ffd6ca" />
            </g>
          )
        // Keep a lone arrow clear of the two adjacent mask labels.
        const end = x * (weight === 100 ? 0.72 : 0.32)
        return (
          <g key={word} data-source={word}>
            <Arrow path={`M${x} 47L${end} 123`} travel={!reduced} order={i} />
            <Label x={(x + end) / 2} y={84} text={weight + '%'} size={16} />
          </g>
        )
      })}
      <g data-output={row.selected.word}>
        <Label
          x={0}
          y={149}
          text={row.selected.word + ' → ' + vector(row.output)}
          size={19}
          fill="var(--mint)"
        />
      </g>
    </>
  )
}
function Lookup({ row, position, reduced }: { row: Row; position: boolean; reduced: boolean }) {
  const { id, embedding, value, offset } = row.selected
  return position ? (
    <>
      <Arrow path="M61 42V73" travel={!reduced} />
      <Label
        x={0}
        y={100}
        text={vector(embedding) + ' + ' + vector(offset) + ' = ' + vector(value)}
        size={18}
      />
    </>
  ) : (
    <>
      <Arrow path="M61 42V60" travel={!reduced} />
      <Label x={61} y={84} text={'ID ' + id} size={18} />
      <Arrow path="M61 110V125" travel={!reduced} order={1} />
      <Label x={61} y={150} text={vector(embedding)} fill="var(--violet)" size={20} />
    </>
  )
}

// A covered slot has no word or value in the visual or accessible label.
function ReadingRow({
  words,
  row,
  pitch,
  scene,
  reduced,
  replay,
  select,
  vectors,
}: Props & {
  words: string[]
  row?: Row
  pitch: number
}) {
  const position = Number(scene.variant.id)
  const visible = prefix(words, position)
  const detailed = !!row && vectors
  return (
    <>
      {words.map((_, i) => {
        const current = i + 1 === position
        const hidden = i >= visible.length
        const animate = !reduced && !hidden && !detailed && (replay || current)
        return (
          <Tile
            key={i}
            x={(i - 1) * pitch}
            word={visible[i] ?? ''}
            position={i + 1}
            active={current}
            masked={hidden}
            context={row ? row.clue + ' row' : 'Sentence'}
            quiz={!row}
            simple={!detailed}
            value={row && detailed && !hidden ? vector(row.tokens[i].value) : undefined}
            delay={animate ? (replay ? i * 0.85 : 0) : undefined}
            onSelect={() => select(i + 1)}
          />
        )
      })}
      {row && detailed && <Mix row={row} reduced={reduced} pitch={pitch} />}
    </>
  )
}
function Question(props: Props) {
  const { small, scene } = props
  const caption = [
    'Start with the first word',
    'What can you see at “bank”?',
    'Could “bank” use “flooded”?',
  ][Number(scene.variant.id) - 1]
  return (
    <g transform={`translate(${small ? 185 : 380} 0)`}>
      <g
        transform={small ? 'translate(0 68) scale(.76)' : 'translate(0 100) scale(1.05)'}
        data-art=""
      >
        <Model locked={false} />
      </g>
      <g transform={small ? 'translate(0 222)' : 'translate(0 286)'}>
        <ReadingRow {...props} words={checkWords} pitch={small ? 118 : 142} />
      </g>
      <Label x={0} y={small ? 332 : 414} text={caption} size={small ? 17 : 20} />
    </g>
  )
}

// Reuse the same rows, position and shares in Match, Attend and Score.
function TraceColumns({
  small,
  reduced,
  scoring,
}: {
  small: boolean
  reduced: boolean
  scoring: boolean
}) {
  const traces = rows('attend', '2')
  return (
    <>
      {traces.map(({ clue, tokens }, i) => {
        const x = small ? 185 : i ? 565 : 195
        const y = small ? 24 + i * (scoring ? 218 : 248) : 191
        const { output, scores } = outputs[i]
        return (
          <g key={clue} transform={`translate(${x} ${y})`}>
            {!small && (
              <g data-art="" transform="translate(0 -99) scale(.86)">
                {i ? <Loan /> : <River />}
              </g>
            )}
            <Label
              x={0}
              y={0}
              text={clue + ' bank'}
              fill={i ? 'var(--apricot)' : 'var(--sky)'}
              size={19}
            />
            <Label
              x={0}
              y={46}
              text={scoring ? 'bank → ' + vector(output) : 'bank · query ' + query}
              fill={scoring ? 'var(--mint)' : 'var(--violet)'}
              size={17}
            />
            {tokens.map(({ word, weight }, j) => {
              const dx = j ? 85 : -85
              return (
                <g key={word}>
                  <Arrow
                    path={`M${dx / 2} 70L${dx} ${scoring ? 130 : 91}`}
                    travel={!reduced}
                    order={j}
                  />
                  {scoring ? (
                    <g data-next-score={scores[j].word}>
                      <Label
                        x={dx}
                        y={157}
                        text={scores[j].word + ' · ' + scores[j].score}
                        size={18}
                        fill={
                          scores[j].score > scores[1 - j].score ? 'var(--mint)' : 'var(--neutral)'
                        }
                      />
                    </g>
                  ) : (
                    <>
                      <Label x={dx} y={114} text={word + ' · key ' + matchKeys[j]} size={15} />
                      <text data-label="" x={dx} y={156} fontSize={17}>
                        {query} × {matchKeys[j]} = {matches[j]}
                      </text>
                      <g data-share={word}>
                        <Label x={dx} y={184} text={weight + '%'} size={16} fill="var(--mint)" />
                      </g>
                    </>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </>
  )
}

export function AttentionDiagram(props: Props) {
  const { scene, small, reduced, select, vectors } = props
  const { step, variant } = scene
  const key = step.key
  const predict = key === 'predict'
  const embed = key === 'embed'
  const position = key === 'position'
  const mask = key === 'mask'
  const reading = mask && !vectors
  const mixing = key === 'attend' || (mask && vectors)
  const pitch = key === 'mask' ? 116 : 122
  const caption = {
    predict: 'Select either “bank” to look inside',
    embed: 'Same token ID, same embedding',
    position: 'Embedding + position signal',
    match: 'Equal matches give equal shares',
    attend: 'Each arrow supplies half',
    score: 'Next-token scores · Toy rule',
    mask: vectors
      ? 'Illustrative arrows · One head'
      : [
          'Only the first word is visible',
          '“bank” can use the word before it',
          'All three words are visible now',
        ][Number(variant.id) - 1],
    check: '',
  }[key]
  const layout = reading ? 'read' : predict || embed ? key : 'numbers'
  const { tileY, scale, artY } = {
    read: { tileY: small ? 68 : 285, scale: 1.06, artY: 110 },
    predict: { tileY: small ? 164 : 330, scale: small ? 0.7 : 1.36, artY: small ? 70 : 174 },
    embed: { tileY: small ? 32 : 224, scale: 1.08, artY: 104 },
    numbers: { tileY: small ? 72 : 243, scale: 0.91, artY: 92 },
  }[layout]
  const rowSpacing = reading ? 162 : mixing ? 253 : 212
  const captionY = small
    ? key === 'match'
      ? 514
      : reading
        ? 340
        : mixing
          ? 526
          : 440
    : reading
      ? 433
      : 465
  return (
    <>
      <title id="picture-title">
        {step.heading} ·{' '}
        {key === 'check' ? 'A new phrase' : mask ? 'Two phrases' : 'River bank and savings bank'}
      </title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <defs>
        <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 9L9 0" stroke={ink} strokeWidth="2" opacity=".17" />
        </pattern>
      </defs>
      <g textAnchor="middle" fill="var(--read)">
        {key === 'check' ? (
          <Question {...props} />
        ) : key === 'score' || key === 'match' ? (
          <TraceColumns small={small} reduced={reduced} scoring={key === 'score'} />
        ) : (
          rows(key, variant.id).map((row, i) => {
            const cx = small ? 185 : i ? 565 : 195
            const top = small ? i * rowSpacing : 0
            return (
              <g key={row.clue} id={row.clue} transform={`translate(${cx} ${top})`}>
                {(!small || predict) && (
                  <g transform={`translate(0 ${artY}) scale(${scale})`} data-art="">
                    {i ? <Loan /> : <River />}
                  </g>
                )}
                <g transform={`translate(0 ${tileY})`}>
                  {mask ? (
                    <ReadingRow
                      {...props}
                      row={row}
                      words={row.tokens.map((t) => t.word)}
                      pitch={pitch}
                    />
                  ) : (
                    <>
                      {row.tokens.map((token, j) => {
                        const active = token === row.selected
                        const interactive = predict && active
                        return (
                          <Tile
                            key={token.word}
                            x={(j - (row.tokens.length - 1) / 2) * pitch}
                            word={token.word}
                            context={row.clue}
                            active={active}
                            masked={mixing && token.masked}
                            position={position || mixing ? j + 1 : undefined}
                            value={mixing ? vector(token.value) : undefined}
                            onSelect={interactive ? () => select(j + 1) : undefined}
                          />
                        )
                      })}
                      {predict && !reduced && (
                        <animate attributeName="opacity" values=".4;1" dur=".24s" />
                      )}
                      {(embed || position) && (
                        <Lookup row={row} position={position} reduced={reduced} />
                      )}
                      {mixing && <Mix row={row} reduced={reduced} pitch={pitch} />}
                    </>
                  )}
                </g>
              </g>
            )
          })
        )}
        {caption && (
          <text
            x={small ? 185 : 380}
            y={captionY}
            fontWeight="700"
            fontSize={small ? 16 : 18}
            data-label=""
          >
            {caption}
          </text>
        )}
      </g>
    </>
  )
}
