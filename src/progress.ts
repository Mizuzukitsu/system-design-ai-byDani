export const STORAGE_KEY = "ai-systems.progress.v1";
export interface LessonProgress {
  viewed: string[];
  attempts: number;
  correct: boolean;
  lastAnswer?: number;
}
export interface Progress {
  version: 1;
  lastRoute: string;
  lessons: Record<string, LessonProgress>;
  theme: "light" | "dark";
  motion: "system" | "reduced";
  largeText: boolean;
}
export function emptyProgress(): Progress {
  return {
    version: 1,
    lastRoute: "#/learn/L01/predict",
    lessons: {},
    theme: "light",
    motion: "system",
    largeText: false,
  };
}
export function decodeProgress(raw: string | null): Progress {
  const empty = emptyProgress();
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw);
    if (
      !value ||
      value.version !== 1 ||
      typeof value.lessons !== "object" ||
      value.lessons === null
    )
      return empty;
    for (const id of ["L01", "C04"]) {
      const p = value.lessons[id];
      if (
        !p ||
        !Array.isArray(p.viewed) ||
        !p.viewed.every((s: unknown) => typeof s === "string") ||
        !Number.isSafeInteger(p.attempts) ||
        p.attempts < 0 ||
        typeof p.correct !== "boolean"
      )
        continue;
      empty.lessons[id] = {
        viewed: [...new Set<string>(p.viewed)],
        attempts: p.attempts,
        correct: p.correct && p.attempts > 0,
        ...(Number.isInteger(p.lastAnswer) &&
        p.lastAnswer >= 0 &&
        p.lastAnswer < 3
          ? { lastAnswer: p.lastAnswer }
          : {}),
      };
    }
    if (
      typeof value.lastRoute === "string" &&
      /^#\/learn\/(L01|C04)\/[a-z-]+(?:\?variant=[a-z]+)?$/.test(
        value.lastRoute,
      )
    )
      empty.lastRoute = value.lastRoute;
    if (value.theme === "dark") empty.theme = "dark";
    if (value.motion === "reduced") empty.motion = "reduced";
    empty.largeText = value.largeText === true;
    return empty;
  } catch {
    return empty;
  }
}
export function recordView(
  progress: Progress,
  id: string,
  key: string,
  route: string,
): Progress {
  const old = progress.lessons[id] ?? {
    viewed: [],
    attempts: 0,
    correct: false,
  };
  return {
    ...progress,
    lastRoute: route,
    lessons: {
      ...progress.lessons,
      [id]: {
        ...old,
        viewed: old.viewed.includes(key) ? old.viewed : [...old.viewed, key],
      },
    },
  };
}
export function recordAnswer(
  progress: Progress,
  id: string,
  answer: number,
  correct: boolean,
): Progress {
  const old = progress.lessons[id] ?? {
    viewed: [],
    attempts: 0,
    correct: false,
  };
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [id]: {
        ...old,
        attempts: old.attempts + 1,
        correct: old.correct || correct,
        lastAnswer: answer,
      },
    },
  };
}
export function progressStatus(
  record: LessonProgress | undefined,
  keys: string[],
) {
  return {
    viewed: keys.filter((k) => record?.viewed.includes(k)).length,
    attempted: (record?.attempts ?? 0) > 0,
    complete:
      keys.every((k) => record?.viewed.includes(k)) &&
      (record?.attempts ?? 0) > 0,
    demonstrated: record?.correct ?? false,
  };
}
