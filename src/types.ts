export interface SceneEvent {
  actor: string;
  verb: string;
  target: string;
  payload: string;
}
export interface LessonStep {
  key: string;
  heading: string;
  explanation: string;
  transcript: string;
  events: SceneEvent[];
  metrics: { name: string; value: number; unit: string }[];
  status: string;
}
export interface Lesson {
  id: string;
  section: string;
  title: string;
  objective: string;
  prerequisites: string[];
  sources: string[];
  scene: string;
  assumptions: string[];
  variants: { id: string; label: string; steps: LessonStep[] }[];
  check: {
    question: string;
    answers: { label: string; correct: boolean; feedback: string }[];
  };
  interview: { prompt: string; expected: string };
}
export interface SceneProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  variant: string;
  playback: number; // 0..1, visual only; domain state never depends on it
  reducedMotion: boolean;
}
