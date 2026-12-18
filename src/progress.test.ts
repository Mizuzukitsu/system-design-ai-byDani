import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decodeProgress,
  emptyProgress,
  recordView,
  recordAnswer,
  progressStatus,
} from "./progress.ts";

test("visiting and replaying never count as an assessment or mastery", () => {
  let progress = emptyProgress();
  for (const key of ["predict", "check", "check"])
    progress = recordView(progress, "L01", key, `#/learn/L01/${key}`);
  assert.deepEqual(progressStatus(progress.lessons.L01, ["predict", "check"]), {
    viewed: 2,
    attempted: false,
    complete: false,
    demonstrated: false,
  });
  progress = recordAnswer(progress, "L01", 1, false);
  assert.deepEqual(progressStatus(progress.lessons.L01, ["predict", "check"]), {
    viewed: 2,
    attempted: true,
    complete: true,
    demonstrated: false,
  });
  progress = recordAnswer(progress, "L01", 0, true);
  assert.equal(
    progressStatus(progress.lessons.L01, ["predict", "check"]).demonstrated,
    true,
  );
});
test("a deep-linked correct answer demonstrates understanding but does not complete unseen steps", () => {
  let progress = recordView(
    emptyProgress(),
    "L01",
    "check",
    "#/learn/L01/check",
  );
  progress = recordAnswer(progress, "L01", 0, true);
  assert.deepEqual(progressStatus(progress.lessons.L01, ["predict", "check"]), {
    viewed: 1,
    attempted: true,
    complete: false,
    demonstrated: true,
  });
});
test("corrupt and incompatible storage recovers without trusting arbitrary state", () => {
  for (const raw of [
    "{",
    "null",
    "[]",
    '{"version":2}',
    '{"version":1,"lessons":null}',
  ])
    assert.deepEqual(decodeProgress(raw), emptyProgress());
  const decoded = decodeProgress(
    JSON.stringify({
      version: 1,
      lessons: {
        L01: { viewed: ["check", "check"], attempts: 0, correct: true },
        C04: { viewed: [], attempts: -1, correct: true },
      },
      lastRoute: "javascript:alert(1)",
      theme: "dark",
    }),
  );
  assert.equal(decoded.lastRoute, "#/learn/L01/predict");
  assert.equal(decoded.lessons.L01.correct, false);
  assert.equal(decoded.lessons.C04, undefined);
  assert.deepEqual(decoded.lessons.L01.viewed, ["check"]);
});
