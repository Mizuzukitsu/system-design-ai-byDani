# L05 · From tokens to a reply

Implementation review on 19 December 2026. Branch `Lesson-5` starts at `origin/main` commit `c29ee4e`. The [build report](results.json) records the Vite asset ID, browser, platform, font, viewport sizes, geometry and playback samples.

## Try it

Run `npm ci` in a clean checkout with Node 22.18+ and npm. Start `npm run dev -- --port 5173` and open <http://localhost:5173/#/learn/L05/predict>. The production build also creates the offline file `build/L05.html`. The course still starts at L01 on a fresh visit.

Use Next, Back, the timeline or the arrow keys. Focus the diagram for R to replay and Space to pause or resume. At Finish, change the ending in the diagram or transcript. The URL keeps the selected ending on reload and when stepping back.

| Step | What to look for |
|---|---|
| [Predict](predict.png) | “What time?” is the prompt. The first reply token starts with a space to separate “At” from the question mark. Predict who supplies the rest of the reply or continue without choosing. |
| [Token 1](first.png) | An arrow identifies the space inside the first reply token. Read across the second row to see “What time? At” as the next input. |
| [Token 2](second.png) | The server now holds “ At noon”. The app has received no text. |
| [Stream](stream.png) | One text event delivers both pieces with the leading space intact. The app hides the initial space when displaying the reply. |
| [Token 3](third.png) | A second text event adds the full stop. The reply is still in progress. |
| Finish | Compare the three outcomes below. Back from the limited run shows why a third prediction was skipped. |
| [Recover](recover-finished.png) | Explore a disconnected stream. Choose what happened at the server, then look up R7 to see what the app can confirm. |
| [Check](check.png) | A new log contains two unopened messages. The transcript hides the worked example. Choosing an answer records an attempt. Revealing the reasoning alone records none. |

| Ending | Text tokens | Text events | App display | Evidence |
|---|---:|---:|---|---|
| [End token](end.png) | 3 | 2 | At noon. | The fourth prediction is END. The server confirms completion. |
| [Limit to 2](limit.png) | 2 | 1 | At noon | The server reports the length limit before punctuation. |
| [Disconnect](drop.png) | 3 observed | 2 | At noon. | After [waiting for the final status](waiting.png), the app loses contact. The text stays visible and completion is unknown. Select Disconnect again to replay it. |

### After Disconnect

Open <http://localhost:5173/#/learn/L05/recover?ending=drop>. All three scenarios leave the app with “At noon.” and Unknown. The server illustration shows the learner information the app lacks. The [return trip](returning.png) shows why the app waits for the lookup result. The preview has room for a second sentence in this separate experiment.

| What the server did | What the learner can try |
|---|---|
| [Finished](recover-finished.png) | Look up R7. The [saved reply](recover-saved.png) confirms completion without changing the displayed text. If lookup is unavailable, keep the interruption visible and offer a retry. |
| [Kept generating](recover-running.png) | Look up R7 to see [In progress](recover-waiting.png). Check again to [recover the missing sentence](recover-longer.png). The app replaces its preview with the saved answer. |
| [Cancelled](recover-cancelled.png) | Look up R7 to [confirm cancellation](recover-stopped.png). Choosing [Retry as R8](recover-retry.png) starts a separate simulated request. |

The interview asks what to do if a structured reply ends in a closing brace just before disconnection. A two-point self-score requires explaining the missing evidence and how to confirm the result. Three points also require a trade-off, failure test and alternative.

## Technical review

The [brief](../../lessons/01-llm/L05.md) and [fixture](../../fixtures/L05.ts) define the simulated stream. The original run allows five new tokens, leaving room for three text predictions and the end marker. The shorter run allows two. The app trims the leading space for display. Counters exclude the prompt, END and status events.

| L05 claim | Source and scope checked on 19 December 2026 | Counterexample and result |
|---|---|---|
| Each prediction uses the growing prefix. An end token and an output limit can both stop generation. | Hugging Face Transformers web edition, [Text generation](https://huggingface.co/docs/transformers/llm_tutorial) and [GenerationConfig](https://huggingface.co/docs/transformers/en/main_classes/text_generation). The exercise uses a causal model and counts new tokens only. | The two-token cap precludes the full stop and END. Verified the exact prefixes, including spaces, in the [unit tests](../../src/reply.test.ts). |
| Counting stream messages cannot establish the token count. | OpenAI Responses API web edition, [Streaming API responses](https://developers.openai.com/api/docs/guides/streaming-responses), sections on semantic events and reading responses. Grouping and text boundaries here are classroom choices. | Both words travel in a single message, and the final status carries no new text. Verified the fixture and rendered counts. Provider usage and retokenizing the displayed text measure different things. |
| Punctuation alone cannot establish completion. | The same streaming guide and [Responses streaming events](https://developers.openai.com/api/reference/resources/responses/streaming-events) distinguish text, success and incomplete responses. Actual recovery options depend on the service. | The completed and interrupted runs display identical punctuation. Verified that the interrupted run has no END marker or success status. |
| A dropped stream leaves the app uncertain about server state. | OpenAI’s [streaming guide](https://developers.openai.com/api/docs/guides/streaming-responses) describes missing terminal events. [Background mode](https://developers.openai.com/api/docs/guides/background) illustrates polling by response ID, cancellation and resumption. The three scenarios and saved request IDs in the [simulation](../../fixtures/disconnect.ts) are teaching assumptions. The server’s disconnect policy and available lookup IDs vary by service. | Each case starts with identical app evidence. The test checks that R7 stays provisional through the return trip, that a later lookup can replace the preview, and that only a learner-selected retry creates R8. |

## Reproduce the checks

Python requires Playwright, jsonschema and PyYAML. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. The earlier lessons use temporary evidence folders.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
for check in lesson token attention distribution; do
  EVIDENCE_DIR="/tmp/l05-regression-$check" python3 "checks/${check}_browser.py"
done
python3 checks/reply_browser.py
```

| Scope | Status | Evidence |
|---|---|---|
| Build and unit tests | Passed | TypeScript, Vite, offline previews and 26 tests. Prior progress survives adding L05. |
| Documentation and supplied study | Passed | Local links, catalogue, C04 schema, arithmetic and both study branches at five sizes. |
| Earlier lessons | Passed | Reran the browser suites for L01 through L04. The L05 suite also enters from L04’s review. |
| [L05 browser suite](../../checks/reply_browser.py) | Passed | 348 layouts across eight steps, six viewport sizes and two themes. Each size and theme covers seven steps with three endings plus eight independent recovery states. Checked navigation, keyboard, replay, history, hidden answers, progress, reset, search, Practice, storage failure, offline use, forced colours and larger text. |
| Visual review | Passed for inspected views | Compared reference steps 1 and 5, Practice and the study. At 1,363 × 936 CSS pixels and default zoom, sheet and guide start at x 243 and x 1,068. Stage height is 657 px against a target of 668 px. Inspected [dark](dark.png), [phone](phone.png), [narrow](narrow.png) and [phone check](phone-check.png) views. |
| Playback | Passed for tested paths | Paused the stream for 1,050 ms with a stationary packet and clock. Two replays preserved progress. Reduced motion retained the same settled content. Desktop and phone samples at 4× CPU slowdown recorded no long animation frames. These are local lab samples. |
| Wider validation | Pending | Independent technical review, learner trials, physical devices, other browsers, screen reader review, full contrast audit, 400% browser zoom and field performance. |

**Medium · Labels.** At 320 CSS pixels the app label extended beyond the right edge. On desktop a row number touched the model. Adjusted the artwork scale and reserved separate space for the reply. Reran the bounds checks in both themes and inspected the changed views.

**Medium · Event order.** The third token and the start of delivery initially appeared together. The SVG clock now sequences prediction and delivery. At 400 ms the full stop is hidden. At 1,300 ms the model has chosen it and the app still shows “At noon”. At 2,000 ms the app displays “At noon.” The browser suite verifies all three frames and the static equivalent.

**Learner feedback · Prompt and reply.** The original “First token” label left the token’s role unclear. The opening now labels the prompt and first reply token separately. The [first step on a phone](phone-first.png) points to the space inside the token. The server buffer and first event keep the space marker, and the app removes the leading space for display. Verified both the original payload and displayed text.

**Learner feedback · Disconnect.** A small cross was easy to miss. In the revised animation the cable stays connected while the app waits for one second, then pulls apart over 380 ms. The warning remains visible alongside the received text. The browser test paused the moving connectors for 1,050 ms, checked replay and verified the same final separation under reduced motion. The comparison uses SVG units because the reduced-motion transcript changes the available drawing height. Inspected the [320 px result](phone-drop.png) and [dark layout](dark.png).

**Learner feedback · Unknown and recovery.** The [new step on a phone](phone-recover.png) keeps the received text and Unknown visible across three server states. The app can only change its status when the return packet arrives. The first version placed the lookup button behind the mobile navigation and switched request IDs too early on retry. Shortened the portrait drawing, adjusted label spacing and synchronised each ID with its arrival. Checked both IDs at 400, 1,200 and 2,000 ms on the SVG clock. Verified the [recovered sentence in dark mode](dark-recovered.png), the reduced-motion endpoints and each recovery path on localhost at widths of 320, 390 and 1,363 CSS pixels.

The next dependency is learner-facing review of L05. L06 remains a preview.
