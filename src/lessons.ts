import L01 from "../fixtures/L01.json";
import C04 from "../fixtures/C04.json";
import type { Lesson } from "./types";

export const lessons: Record<string, Lesson> = { L01, C04 };

export const stepLabels: Record<string, string[]> = {
  L01: ["Predict", "Request A", "Request B", "Profile", "Compare", "Check"],
  C04: ["Ask", "Propose", "Check", "Execute", "Return", "Answer"],
};
