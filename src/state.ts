import { isLesson, lessons, type LessonId, type Variant } from './lessons.ts'

export const storageKey = 'ai-systems.v2'
export const previousKey = 'ai-systems.v1'
function emptyRecord() {
  return {
    last: '',
    viewed: [] as string[],
    attempts: 0,
    selfScore: null as number | null,
    correct: false,
    assisted: 0,
    seen: { check: false, fresh: false },
    previousSuccess: false,
  }
}
export type LessonProgress = ReturnType<typeof emptyRecord>
function lessonRecords(saved?: Partial<Record<LessonId, LessonProgress>>) {
  const ids = Object.keys(lessons) as LessonId[]
  return Object.fromEntries(ids.map((id) => [id, record(id, saved?.[id])])) as Record<
    LessonId,
    LessonProgress
  >
}
export const initial = {
  last: '#/learn/L01/predict',
  records: lessonRecords(),
  dark: false,
  large: false,
  reduced: false,
  recall: { support: null as number | null, buffering: null as number | null },
}
export type Progress = typeof initial

export function route(id: LessonId, index: number, variant?: string) {
  const { keys, guide, lesson } = lessons[id]
  const query =
    !variant || variant === lesson.variants[0].id ? '' : '?' + guide.query + '=' + variant
  return '#/learn/' + id + '/' + keys[index] + query
}
export function parse(hash: string) {
  const match = /^#\/learn\/(\w+)\/(\w+)(?:\?(\w+)=(\w+))?$/.exec(hash)
  if (!match || !isLesson(match[1])) return null
  const id = match[1]
  const data = lessons[id]
  const index = data.keys.indexOf(match[2])
  if (index < 0 || (match[3] && match[3] !== data.guide.query)) return null
  const variants: Variant[] = data.lesson.variants
  const variant = variants.find((v) => v.id === (match[4] ?? variants[0].id))
  if (!variant) return null
  return { id, data, index, primary: variant === variants[0], variant, step: variant.steps[index] }
}
export type Scene = NonNullable<ReturnType<typeof parse>>

export function metricValue({ value, unit }: { value: number; unit: string }) {
  if (unit === 'year') return value + ' year'
  if (unit === 'ms') return value / 1000 + ' s'
  if (unit === 's') return value + ' s'
  return String(value) + (unit === 'percent' ? '%' : '')
}

function record(id: LessonId, data?: LessonProgress): LessonProgress {
  if (
    !data ||
    !Array.isArray(data.viewed) ||
    !Number.isSafeInteger(data.attempts) ||
    data.attempts < 0
  )
    return emptyRecord()
  return {
    last: typeof data.last === 'string' && parse(data.last)?.id === id ? data.last : '',
    viewed: lessons[id].keys.filter((k) => data.viewed.includes(k)),
    selfScore:
      data.selfScore !== null && [0, 1, 2, 3].includes(data.selfScore) ? data.selfScore : null,
    attempts: data.attempts,
    correct: !!data.seen && data.attempts > 0 && data.correct === true,
    assisted:
      Number.isSafeInteger(data.assisted) && data.assisted >= 0 && data.assisted <= data.attempts
        ? data.assisted
        : 0,
    seen: { check: data.seen?.check === true, fresh: data.seen?.fresh === true },
    previousSuccess:
      data.previousSuccess === true || (!data.seen && data.attempts > 0 && data.correct === true),
  }
}
export function restore(raw: string | null): Progress {
  if (!raw) return initial
  try {
    const data = JSON.parse(raw)
    return {
      last: typeof data.last === 'string' && parse(data.last) ? data.last : initial.last,
      records: lessonRecords(data.records ?? { L01: data }),
      dark: data.dark === true,
      large: data.large === true,
      reduced: data.reduced === true,
      recall: { support: score(data.recall?.support), buffering: score(data.recall?.buffering) },
    }
  } catch {
    return initial
  }
}
export function updateRecord(p: Progress, id: LessonId, patch: Partial<LessonProgress>) {
  return { ...p, records: { ...p.records, [id]: { ...p.records[id], ...patch } } }
}
export function visit(progress: Progress, hash: string) {
  const scene = parse(hash)
  if (!scene) return progress
  const { id, step } = scene
  const seen = progress.records[id].viewed
  const viewed = seen.includes(step.key) ? seen : [...seen, step.key]
  return updateRecord({ ...progress, last: hash }, id, { last: hash, viewed })
}
export function complete(p: Progress, id: LessonId) {
  const { attempts, viewed } = p.records[id]
  return attempts > 0 && lessons[id].keys.every((k) => viewed.includes(k))
}

function score(value: unknown) {
  return typeof value === 'number' && [0, 1, 2, 3].includes(value) ? value : null
}

export type ProblemKind = keyof LessonProgress['seen']
export type Response = 'reveal' | 'right' | 'wrong'

// The first unaided choice on each problem can demonstrate understanding.
// Seeing feedback or a solution marks that particular problem as practice.
export function respond(progress: Progress, id: LessonId, kind: ProblemKind, response: Response) {
  const record = progress.records[id]
  const helped = record.seen[kind]
  const attempted = response !== 'reveal'
  return updateRecord(progress, id, {
    seen: { ...record.seen, [kind]: true },
    attempts: record.attempts + Number(attempted),
    assisted: record.assisted + Number(attempted && helped),
    correct: record.correct || (!helped && response === 'right'),
  })
}
