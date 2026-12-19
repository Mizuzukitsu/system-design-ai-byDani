# L07 · Choosing a model

19 December 2026 · Branch `Lesson-7` from `origin/main` at `5f42cfe`. The [browser report](results.json) records the build, fixtures, viewport sizes, motion preferences and timings. This is an implementation review. Independent review and learner trials remain open.

## Try it locally

Run `npm run dev -- --port 5173` from the repository root with the locked dependencies installed. Open <http://localhost:5173/#/learn/L07/predict>. A fresh visit to the course root still starts at L01. The build also writes an offline preview to `build/L07.html`.

On Choose, drag the slider, select 85% or 95%, or focus the slider and use the arrow keys. Home and End take you to the two endpoints. The transcript offers the same controls. The lesson remembers your setting when you move between steps. Check always asks about the stricter requirement.

| Step | Evidence and expected action |
|---|---|
| [Predict](predict.png) | A calendar invitation changes. Compare the bills before seeing the replies. Predict whether the cheaper model could be a good choice even if the other one gets more right. |
| [One case](case.png) | The reviewer expects 1 pm. A repeats noon, and B reports the new time. An incorrect time fails one case. A private note in any reply rules out the entire candidate. |
| [Trials](trials.png) | Give each model the same 100 questions, instructions, tools and output limit. Each square represents one reply. The grids group results by outcome independently, so matching square positions do not identify matching cases. |
| [Time](time.png) | In each sorted list of 100 complete response times, inspect the 95th. The markers move together until A stops at 0.9 s. B stops at 1.5 s. Both meet the 2 s limit. The five largest observations could exceed it. |
| [Cost](cost.png) | Include all attempts in the bill. A costs €2 / 88 ≈ €0.0227 per useful answer. B costs €4 / 96 ≈ €0.0417. Compare unrounded ratios. |
| [Choose](choose.png) | At 85% both qualify. A still qualifies at exactly 88%. From 89% through [95%](higher.png), only B qualifies. The score markers, bills, time measurements and number of trials stay fixed. |
| [Check](check.png) | Only the evidence appears at first. The transcript omits prior explanations. The distractors favour the cheaper model or consider only latency and privacy. Revealing the answer records no attempt. |

The interview asks how to send uncertain cases to B. The two-point self-score requires a routing signal and accounting for both calls. The three-point answer also needs a failure test, a trade-off and a viable alternative. Test the final choice on unseen invitations. One small trial cannot establish a long-run success rate.

## Reading the diagrams

The revised guide explains the marks in each drawing. Open the question below the guide or at the end of the transcript for the detailed example. On wider screens the diagram stays alongside the explanation when there is enough vertical space. The explanation stays open while you move the slider and closes when you change steps.

| What to inspect | What it explains |
|---|---|
| The two arrows and the edited invitation | Identical information keeps a missing calendar edit from confounding the comparison. A hypothetical reply that reveals a surprise party demonstrates why a correct time can still fail the privacy requirement. |
| The last two rows of the grids | Each grid is sorted separately. Ten fixes and two new mistakes produce the same net gain as eight fixes without regressions. Only paired results could distinguish those outcomes. |
| [The five waits after the arrow](phone-explanation.png) | One 6 s wait could be among the five longest. The example then adds 0.6 s to every wait. B’s p95 becomes 2.1 s and A’s becomes 1.5 s. |
| [The two receipts](extra-cost.png) | The difference between the two unrounded costs per success is about €0.0189. Switching to B costs €2 more for eight additional correct answers overall, or €0.25 per extra success. These calculations answer different questions. |
| [The dots at 88%](boundary.png) | The badges count correct replies above or below the requirement. At 88%, A sits exactly on the line. Moving it to 89% excludes A by one reply. At 95%, B has one to spare. |
| The final two columns | The optional hint gives the comparison order. Opening it does not reveal the winner or record an attempt. |

## Evidence and limits

The [lesson brief](../../lessons/01-llm/L07.md) supplies the sample counts, bills, latency observations and limits. The [fixture](../../fixtures/L07.ts) adds the lunch example and privacy rule. All numbers are simulated. No live model or calendar runs.

| L07 claim | Source checked on 19 December 2026 | Scope, counterexample and verdict |
|---|---|---|
| Compare candidates on the same inputs against a task-specific requirement. | OpenAI [Model selection](https://developers.openai.com/api/docs/guides/model-selection), web edition, “Experiment” | Supported as design guidance. Higher accuracy alone does not determine the lowest eligible cost. Prices, model names and the 85% floor belong to the exercise. |
| Define success and test on representative, previously unseen cases. | OpenAI [Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices), web edition, evaluation design and data selection | Supported. A sample dominated by simple invitations could hide errors on reschedules. Zero observed disclosures cannot prove future safety. |
| Time the whole route, including extra calls. | OpenAI [Latency optimization](https://developers.openai.com/api/docs/guides/latency-optimization), web edition, end-to-end timing and sequential calls | Supported. A fast first word can precede a slow final reply. Per-call percentiles can correspond to different requests. Measure each complete request before taking the percentile. |
| Include failed attempts in cost per useful answer. | [Worked example](../../lessons/01-llm/L07.md) and [independent arithmetic checks](../../src/selection.test.ts) | Verified. €2 / 100 is cost per attempt. Using all attempts as the denominator understates cost per success. Zero successes gives an undefined ratio. |

## Checks and fixes

| Scope | Status | Result |
|---|---|---|
| Unit tests and build | Passed | 39 tests, TypeScript, Vite, catalogue generation and offline previews. Tested all floor links, zero successes, a private note, the exact 2 s limit, a 2,001 ms rejection and the additional worked comparisons. |
| Documentation and supplied study | Passed | Local references, catalogue, calculations and C04 schema. Both study branches ran in Chromium at five viewport sizes. |
| Previous lessons | Passed on the initial L07 build | L01–L06 browser suites, including the updated L06 review link. Earlier lesson captures were directed to temporary directories. |
| [L07 browser suite](../../checks/selection_browser.py) | Passed | Validated the fixture and checked 204 layouts. Six fixed scenes and eleven floor settings ran at six sizes in both themes. Covered keyboard controls, reset, history, focus, replay, reduced motion, larger reading text, forced colours, Practice, search, blocked storage and offline use. |
| Expanded explanations | Passed | All seven explanations opened by keyboard at six viewport sizes in two themes, for 84 additional checks. Checked the transcript, the hidden answer and all eleven floor settings with the explanation open. |
| Visual and motion review | Passed for inspected frames | Inspected reference steps 1 and 5, Practice and the study. At 1,363 × 936 CSS px the sheet starts at x 243, guide at x 1,068 and stage height is 657 px. See [dark](dark.png), [narrow](narrow.png), [phone opening](phone-predict.png), [trials](phone-trials.png), [cost](phone-cost.png) and [check](phone-check.png). A 1,050 ms pause held both markers still. Replays preserved progress. |
| Localhost | Passed | Fresh Chromium sessions at 1,363, 1,280, 1,024, 390 and 320 CSS px walked through all seven steps, changed the floor, reloaded and completed the check. The two smallest widths used simulated touch on the endpoint button. |
| Lab performance | Sampled | Desktop and phone-sized Chromium replay samples for the 200-square scene reported no long animation frames over about 1.2 s each at 4× CPU slowdown. These short observations cannot predict field performance. |
| Wider validation | Pending | Other browsers, physical phones, screen reader review, full contrast and 400% zoom audits, independent subject review and learner trials. |

**Medium · Label collision, fixed.** At 85% the first version drew the threshold through price text. At 320 and 390 CSS px a status badge also touched the timing text. Put the threshold between the score axes, with each candidate’s details outside the plot. The browser suite now checks both label bounds and the path of the line at every floor.

**Low · Score movement, fixed.** At 1,024 × 768 CSS px, moving from 85% to 86% changed the guide height and shifted a score marker by about 0.8 CSS px. The lesson sheet now keeps its own height while the guide wraps. Both coordinates of both markers remained fixed at all eleven settings on retest.

## Reproduce

Use Node 22.18+ and Python with Playwright, jsonschema and PyYAML. Set `CHROMIUM_PATH` if Chromium is outside Playwright’s default location.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
for check in lesson token attention distribution reply timing; do
  EVIDENCE_DIR="/tmp/l07-regression-$check" python3 "checks/${check}_browser.py"
done
python3 checks/selection_browser.py
```

The next step is review of L07. C01 remains a preview.
