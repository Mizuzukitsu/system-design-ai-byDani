# L02 · Words, tokens and IDs

Review build on `Lesson-2`, based on the merged L01 app at `c7f9418`. The [build report](results.json) identifies the JS bundle, Chromium version, font, viewport dimensions and playback measurements. The course still starts at L01 on a fresh visit. L02 is the only new lesson in this milestone. Later units remain catalogue previews.

## Try it

With Node 22.18+ and npm, run `npm ci` in a clean checkout and `npm run dev`. Append `#/learn/L02/predict` to the local URL. For a standalone preview, run `npm run build` and open `build/L02.html` in a browser. The example runs locally with no account. A fresh preview opens at Predict. The course stores each lesson’s last position, viewed steps, attempts, correct-answer flag and interview self-score separately.

| Step | What to try | What to look for |
|---|---|---|
| [Predict](predict.png) | Decide whether the repeated word takes the same number of tokens each time, or skip ahead. | The printer shows the original input. The count stays hidden. |
| Split | Select each token with a pointer or tab to it and press Space. | The three ranges are characters 1–4, 5–7 and 8–15. Character 8 is the space. |
| [Map IDs](ids.png) | Select the last chip and replay twice. | The teaching IDs stay at 4, 7 and 9. The selection, counts and saved progress stay fixed. |
| [Decode](decode.png) | Use **Join all three** from Map IDs. | The decoder joins the entire sequence and restores `reading reading` with exactly one space. |
| [Compare](compare.png) | Switch to B or load `#/learn/L02/compare?tokenizer=b`. | Adding one entry for the first word changes the count from 3 tokens to 2 for the same 15 characters. ID 9 keeps the space. |
| [Check](check.png) | Recall the count for A. Try an answer or reveal the reasoning. | The worked answer stays hidden until requested. A reveal alone never counts as an attempt. The interview asks how to estimate a multilingual workload. |

Arrow keys step through the lesson. Focus the stage and use R to replay or Space to pause. In reduced motion, Replay displays the same events as text. Also see the [dark layout](dark.png), [phone diagram](phone.png) and [phone check](phone-check.png).

## Verification

Run the following from the repository root with Python 3, PyYAML, jsonschema, Playwright and Chromium available. Set `CHROMIUM_PATH` when using a separate Chromium installation. The L01 command redirects regression captures to preserve that milestone’s original evidence.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
EVIDENCE_DIR=/tmp/lesson-2-regression python3 checks/lesson_browser.py
python3 checks/token_browser.py
```

| Scope | Result | Observation |
|---|---|---|
| Documentation and supplied study | Passed | Catalogue and example checks ran separately. The original C04 study exercised allow, deny, quiz, keyboard, replay, pause, theme and reduced motion at five sizes. C04 remains a standalone reference. |
| Build and unit checks | Passed | TypeScript, seven Node tests, the [L02 fixture](../../fixtures/L02.ts) against the shared [schema](../../fixtures/lesson.schema.json), invalid input, unknown IDs, empty sequences, routes and migration from L01. |
| L01 regression | Passed | The original app and offline tests passed with per-lesson storage. |
| L02 browser | Passed | [Playwright checks](../../checks/token_browser.py) cover six step links for each of two tokenizer settings in both themes at six sizes, plus keyboard and pointer actions, history, offline use, reset, migration and the standalone file. |
| Layout | Passed for tested views | Compared reference steps 1 and 5, Practice and the study at 1,363 × 936 CSS pixels. Sheet and guide begin at x 243 and x 1,068. Stage height is 657 px against a 668 px target. The diagram uses aligned text strips for token boundaries. |
| Motion | Passed for tested paths | One SVG clock. Successive lookups begin 700 ms apart and travel for 650 ms each. Position stayed fixed for 1,050 ms while paused. Reduced motion retained the text, IDs and selection. Local 4× CPU throttling during one Map IDs replay at each of 1,363 × 936 and 390 × 844 produced no reported long animation frames. These are lab samples. |
| Broader review | Pending | Independent technical review, learner trials, physical devices, other browsers, screen reader and full contrast audit, browser zoom at 400% and field performance. |

## Technical review

Checked against the publisher’s web editions on 18 December 2026 during implementation. The [brief](../../lessons/01-llm/L02.md) supplies A. B is a teaching counterexample. Both scan left to right with the longest matching entry. The exercise makes no claim about the counts a deployed model would report.

| L02 claim | Evidence and scope | Counterexample and verdict |
|---|---|---|
| Token boundaries depend on the vocabulary and can include a space. | Hugging Face [Tokenization algorithms](https://huggingface.co/docs/transformers/tokenizer_summary) and [GPT-2 tokenizer](https://huggingface.co/docs/transformers/en/model_doc/gpt2) on subwords, bytes and leading spaces. | One token per word fails on A. The same text with B yields [12, 9]. Supported for the two fixtures. |
| IDs map to pieces through the matching vocabulary. | Hugging Face [Tokenizer](https://huggingface.co/docs/transformers/main_classes/tokenizer) on token IDs, alignment and decoding. | ID 12 is unknown in A. Both matching sequences recover the input. [Normalization](https://huggingface.co/learn/llm-course/en/chapter6/4) can discard original characters in real systems. Exact recovery is scoped to the example. |
| Production estimates depend on formatting. | Hugging Face [Chat templates](https://huggingface.co/docs/transformers/chat_templating) on model-specific role and message markers. | Counting only visible text can omit control tokens. Sampling by language and content type and comparing against reported usage is a design recommendation. |

## Findings and retest

- **Medium** · On Decode, the output arrow began in a gap between IDs. A bracket now spans all IDs. The [result](decode.png) and adjacent [mapping](ids.png) show the relationship.
- **Medium** · On phones the prediction and check controls were below the first screen. The stage now links directly to the guide. The tests verify focus and visibility at each mobile width.
- **Low** · At 390 px the illustration’s shadow touched its label. Moved the label down and reran the geometry checks across all widths.

The next dependency is learner-facing review of L02 before expanding the course.
