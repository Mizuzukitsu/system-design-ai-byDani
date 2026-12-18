import { isLesson, lessons, type LessonId } from './lessons.ts'

export const storageKey = 'ai-systems.v2'
export const previousKey = 'ai-systems.v1'
function emptyRecord() {
  return {
    last: '',
    viewed: [] as string[],
    attempts: 0,
    selfScore: null as number | null,
    correct: false,
  }
}
export type LessonProgress = ReturnType<typeof emptyRecord>
export const initial = {
  last: '#/learn/L01/predict',
  records: { L01: emptyRecord(), L02: emptyRecord() },
  dark: false,
  large: false,
  reduced: false,
}
export type Progress = typeof initial

export function route(id: LessonId, index: number, primary = true) {
  const { keys, guide, lesson } = lessons[id]
  const query = primary ? '' : '?' + guide.query + '=' + lesson.variants[1].id
  return '#/learn/' + id + '/' + keys[index] + query
}
export function parse(hash: string) {
  const match = /^#\/learn\/(\w+)\/(\w+)(?:\?(\w+)=(\w+))?$/.exec(hash)
  if (!match || !isLesson(match[1])) return null
  const id = match[1]
  const data = lessons[id]
  const index = data.keys.indexOf(match[2])
  if (index < 0 || (match[3] && match[3] !== data.guide.query)) return null
  const variants = data.lesson.variants
  const variant = match[4] ? variants.find((v) => v.id === match[4]) : variants[0]
  if (!variant) return null
  return { id, data, index, primary: variant === variants[0], variant, step: variant.steps[index] }
}
export type Scene = NonNullable<ReturnType<typeof parse>>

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
    correct: data.attempts > 0 && data.correct === true,
  }
}
export function restore(raw: string | null): Progress {
  if (!raw) return initial
  try {
    const data = JSON.parse(raw)
    return {
      last: typeof data.last === 'string' && parse(data.last) ? data.last : initial.last,
      records: {
        L01: record('L01', data.records?.L01 ?? data),
        L02: record('L02', data.records?.L02),
      },
      dark: data.dark === true,
      large: data.large === true,
      reduced: data.reduced === true,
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
