# L04 · Predicting the next token

Reviewed on 18 December 2026 on `Lesson-4`, based on `origin/main` at `19b4142`. The [build report](results.json) records the asset ID, platform, browser, font, viewport sizes, geometry and timing samples. The course opens at L01 on a fresh visit. L05 remains a preview.

## Try the lesson

Run `npm ci` in a clean checkout with Node 22.18+ and npm. Run `npm run dev -- --port 5174` and append `#/learn/L04/predict` to the local address. The production build also creates the offline file `build/L04.html`. Use the timeline, Back and Next or the arrow keys. With focus on the stage, R replays and Space pauses or resumes.

| Step | What to check |
|---|---|
| [Predict](predict.png) | Ask the same question twice. Predict whether the top score must win or move on without choosing. |
| [Scores](scores.png) | The model gives each token a score. The guide asks how to turn that ranking into chances and introduces softmax. |
| [Softmax](softmax.png) | Picture ten equally likely tickets. Six belong to the park, three to the café and one to the pier. Open **Show the math** for the exact scores ln(6), ln(3) and ln(1) and the conversion to probabilities. |
| Decode | [Sampling](sample.png) puts 0.72 in the café interval. [Greedy](greedy.png) picks the park. The guide introduces temperature by asking how much of an advantage the leading token should have. |
| Tune | Compare the two rules at temperatures [0.5](cool.png), [1](temperature.png) and [2](narrow.png). Select 1 to restore the baseline. **Show the math** explains how dividing the scores by temperature changes their gaps. |
| [Check](check.png) | Both results stay hidden, including in Transcript, until a choice or explicit reveal. A wrong answer explains the misconception. Try the draw again returns to Sampling. The interview asks how to measure variety and accuracy on repeated prompts. |

Decode always compares the two rules at temperature 1. Tune shows both rules at the selected temperature. The two settings persist separately across steps, reload and browser history. For example, `#/learn/L04/temperature?run=greedy_low` opens at 0.5 and Back returns to Greedy at 1. The check always uses the original inputs.

## Technical review

The [brief](../../lessons/01-llm/L04.md) supplies the unitless logits and draw. The [fixture](../../fixtures/L04.ts) uses three fictional single-token continuations, each including its leading space. There is no vocabulary filtering, live inference or provider dependency.

| L04 claim | Supporting material and scope | Counterexample and verdict |
|---|---|---|
| A decoding rule chooses a continuation from scores. | Hugging Face Transformers web edition, [Text generation](https://huggingface.co/docs/transformers/llm_tutorial) and [Generation strategies](https://huggingface.co/docs/transformers/generation_strategies), greedy search and sampling. | The highest score can lose under sampling. Draw 0.72 is in [0.60, 0.90), so sampling chooses café. Greedy takes park. Verified for this single step. |
| Positive temperature rescales the logits before softmax. | [PyTorch 2.16 Softmax](https://docs.pytorch.org/docs/2.16/generated/torch.nn.Softmax.html) and Hugging Face [TemperatureLogitsWarper](https://huggingface.co/docs/transformers/internal/generation_utils#transformers.TemperatureLogitsWarper), web edition. | At 0.5 the park covers 36/46 of the scale, enough to include 0.72. At 2 it covers about 47.3%. Greedy stays at park. The calculation uses full precision. Rounded percentages at 0.5 total 100.1%. Verified by [unit tests](../../src/distribution.test.ts) including exact endpoints. |
| Consistency alone cannot establish task accuracy. | [PyTorch 2.16 reproducibility notes](https://docs.pytorch.org/docs/2.16/notes/randomness.html) describe variability across environments. The venue comparison is an interview exercise. | A system can consistently suggest a closed park. The scoring anchor calls for repeated matched inputs and separate measures of variety and accuracy. No provider performance claim. |

## Checks and fixes

Use Python with Playwright, jsonschema and PyYAML. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. The regression commands use temporary evidence folders.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
EVIDENCE_DIR=/tmp/l04-regression-L01 python3 checks/lesson_browser.py
EVIDENCE_DIR=/tmp/l04-regression-L02 python3 checks/token_browser.py
EVIDENCE_DIR=/tmp/l04-regression-L03 python3 checks/attention_browser.py
python3 checks/distribution_browser.py
```

| Scope | Status | Observed result |
|---|---|---|
| Build and unit tests | Passed | TypeScript, Vite, offline previews and 18 tests. Invalid variants and draws are rejected. Prior progress survives adding L04. |
| Documentation and supplied study | Passed | Local structure, reference arithmetic and C04 schema checks. Both study branches completed at five sizes, with zero reads for denial and one for approval. |
| Existing site | Passed | L01, L02 and L03 browser suites. L03 links to the interactive L04. |
| [L04 browser suite](../../checks/distribution_browser.py) | Passed | 432 combinations of 6 steps, 6 saved runs, 2 themes and 6 viewports. Verified percentages, measured segment widths and draw position, keyboard and pointer input, history, feedback, replay, progress, search, Practice, storage failure and offline use. |
| Visual review | Passed for tested views | Inspected reference steps 1 and 5, Practice and the study. At 1,363 × 936 CSS pixels and default zoom, the sheet and guide begin at x 243 and x 1,068. Stage height is 657 px against the 668 px target. Reviewed [dark](dark.png), [phone](phone.png) and [phone check](phone-check.png) views. Also exercised forced colours and larger text. |
| Motion | Passed for tested views | The draw travels for 700 ms and the result fades in over 220 ms. Pausing mid-draw held the marker and clock for 1,050 ms. Two replays preserved progress. Reduced motion retained the same labels, explanations and values. The desktop and phone replay samples each reported zero long animation frames with 4× CPU slowdown. These are local lab samples. |
| Wider validation | Pending | Independent technical review, learner trials, physical devices, other browsers, screen reader review, full contrast audit, 400% browser zoom and field performance. |

**Teaching sequence.** The first review found that the calculations and temperature counter arrived before learners understood the terms. The preceding steps now introduce each concept. The [ticket example on a phone](phone-softmax.png) shows what the shares mean, and the temperature counter first appears in Tune. The math opens on request. Verified each disclosure with Enter and Space at 1,363, 390 and 320 CSS pixels and checked the hidden state on entry.

**Medium · Layout.** On Decode and Tune the controls initially wrapped into two rows. At 320 × 680 CSS pixels the lower row fell below the visible area. The controls now use the stage width, and the shorter portrait drawing leaves room above the persistent step controls. Retested both steps at 320 and 390 CSS pixels in both themes.

**Low · Playback.** The sampled reply could appear before the marker arrived and flash again on arrival. The result now stays hidden until the draw lands. The browser test checks its opacity during pause and after resume. Reduced motion shows the settled state immediately.

Next dependency is review of L04 before work on L05.
