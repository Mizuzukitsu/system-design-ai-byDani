# L06 · Where the time goes

19 December 2026 · Branch `Lesson-6` from `origin/main` at `df6a8ff`. The [test report](results.json) identifies the build, platform, browser, font, viewport sizes and playback measurements.

See the [first-pass audit](AUDIT.md) for the teaching issues, the changes and the before-and-after screenshots. The original seven-step version is documented by the [first test report](before/results.json). The revision has nine steps.

## Try it

Run `npm run dev -- --port 5173` after installing the locked dependencies with `npm ci`. Open <http://localhost:5173/#/learn/L06/predict>. A fresh visit to the course root still opens L01. The build also writes an offline preview to `build/L06.html`.

Use the timeline, Back, Next or the arrow keys. With focus on the diagram, press R to replay or Space to pause and resume. Each step has a transcript. At Reply and Compare, the transcript offers the same choices as the drawing. The playback is slowed for reading. Use the printed times for the calculation.

| Step | Evidence and learner action |
|---|---|
| [Predict](predict.png) | Identify two parts of the wait, from Send to the first word and from there to the end of the reply. Predict whether a shorter answer starts earlier. Both choices offer feedback. |
| [Queue](wait.png) | Pressing Send starts the clock. The request waits 0.2 s for the server to become available. Nothing is visible yet. |
| [Prefill](prefill.png) | The model processes 400 input tokens in 0.6 s. The server uses the scores for possible first tokens to pick “At”. The first word appears 0.8 s after Send. |
| [KV cache](cache.png) | Hold at 0.8 s to inspect the 400 pairs saved during prefill. Each token can only see itself and earlier tokens, so adding “At” leaves the saved pairs unchanged. |
| [Decode](decode.png) | Add the entry for “At” at position 401. One gap later, at 0.85 s, “noon” appears beside “At”. |
| [Reply](reply.png) | Compare a full reply with a [short one](short.png). At the [midpoint](halfway.png) of the full reply, 11 tokens are visible after ten gaps. Each simulated 50 ms interval takes 180 ms to replay here. |
| Compare | Predict which stage will grow, then choose [Double input](double.png) or [Longer queue](queue.png). Both use the full reply. The original lane stays fixed. Choose Original to clear the comparison. |
| [Batch](batch.png) | Choose which policy meets a 1 s first-token target for one chat. Completing 30 instead of 20 replies in the same 10 s increases throughput from 2 to 3 replies/s, while this chat misses the target. |
| [Check](check.png) | Calculate visible completion time in the first run. The drawing and transcript withhold the worked answer. Revealing it records no attempt. The two distractors count the first token twice or omit the initial wait. The retry returns to the full reply. |

The interview asks how to handle peak traffic and longer prompts. A two-point self-score requires separating throughput from first-token delay and explaining a policy choice. Three points also require a trade-off, a failure test and an alternative. The score is independent of the quiz.

## Technical review

The [brief](../../lessons/01-llm/L06.md) specifies first-token delay, output count and delivery rate. The [fixture](../../fixtures/L06.ts) supplies the simulated prompt sizes, time breakdown, throughput measurements and target. No provider measurements were used.

| L06 claim | Reference checked on 19 December 2026 | Scope, counterexample and verdict |
|---|---|---|
| First visible text and the last visible token have different timestamps. | OpenAI [Latency optimization](https://developers.openai.com/api/docs/guides/latency-optimization), web edition, measurement and output speed sections | Supported. The exercise times what a reader sees. A network event could arrive earlier, or carry several tokens. This example assumes immediate, even display with negligible overhead. |
| Prefill produces the first prediction. Decoding reuses earlier keys and values. | Kwon et al., [PagedAttention](https://arxiv.org/pdf/2309.06180), v1, §2.2, and Hugging Face Transformers [How caching works](https://huggingface.co/docs/transformers/en/cache_explanation), web edition | Supported for the illustrated causal model. Reuse still requires reading the earlier entries. The key and value for “At” are added when processing that token to predict the next one. |
| Longer sequences can leave less room for concurrent requests. | Transformers [Cache strategies](https://huggingface.co/docs/transformers/en/kv_cache), web edition, default cache, and the same paper §3 | Supported for a growing full-attention cache. Sliding windows can cap growth. The diagram counts positions and makes no assumption about bytes per position. |
| Batching can improve throughput while adding queue delay. | Kwon et al., [PagedAttention](https://arxiv.org/pdf/2309.06180), v1, §§2.3–3 | Supported as a possible trade-off. Schedulers that admit new requests between steps can reduce that wait. Test each workload separately. |

| Simulated request | Input | Queue | Prefill | First visible | Later delivery | Last visible |
|---|---:|---:|---:|---:|---:|---:|
| Original | 400 tokens | 0.2 s | 0.6 s | 0.8 s | 1 s | 1.8 s |
| Short reply | 400 tokens | 0.2 s | 0.6 s | 0.8 s | 0.1 s | 0.9 s |
| Double input | 800 tokens | 0.2 s | 1 s | 1.2 s | 1 s | 2.2 s |
| Longer queue | 400 tokens | 0.6 s | 0.6 s | 1.2 s | 1 s | 2.2 s |

The short reply has three tokens and two gaps of 50 ms each. In the full reply, the 21 visible tokens include the first. The remaining 20 tokens at 20 tokens/s take 1 s, giving 0.8 s + 1 s = 1.8 s in the original run. The [unit tests](../../src/timing.test.ts) also cover a single visible token, missing output and invalid rates. The second prefill time is a separate example. There is no rule that doubling the prompt multiplies latency by a fixed factor.

## Reproduction and status

Use Node 22.18+ and Python with Playwright, PyYAML and jsonschema. Set `CHROMIUM_PATH` if Chromium is installed outside Playwright’s default location. The loop writes regression screenshots outside the earlier lessons’ saved evidence.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
for check in lesson token attention distribution reply; do
  EVIDENCE_DIR="/tmp/l06-regression-$check" python3 "checks/${check}_browser.py"
done
python3 checks/timing_browser.py
```

| Scope | Status | Result |
|---|---|---|
| Build and unit tests | Passed | 34 tests, TypeScript, Vite, catalogue generation and offline previews. |
| Documentation and supplied study | Passed | Local references, catalogue, C04 contract, calculations and both study paths at five viewport sizes. |
| Prior lessons | Passed | L01–L05 browser regressions, including the updated L05 review link. |
| [L06 browser suite](../../checks/timing_browser.py) | Passed | Schema validation and 648 reduced-motion layout checks covering nine steps, six combinations of reply length and request, six viewport sizes and two themes. Checked navigation, search, Practice, storage failure, reset, keyboard focus, feedback, forced colours, larger text and offline use. |
| Visual review | Passed for inspected frames | Inspected reference steps 1 and 5, Practice and the study at 1,363 × 936 CSS px. Sheet and guide begin at x 243 and x 1,068. Stage height is 657 px against a target of 668 px. Reviewed [dark](dark.png), [narrow](narrow.png), [phone](phone-predict.png), [cache](phone-cache.png), [decode](phone-decode.png), [check](phone-check.png), [phone reply](phone-reply.png) and [dark phone](dark-batch.png) captures. |
| Playback | Passed for tested paths | Paused the moving marker for 1,050 ms without movement and resumed it. Two replays preserved progress. Reduced motion retained the same settled labels and transcript. Verified the visible token count against the elapsed blocks at all 21 states of Reply and the first marker position across five steps. |
| Localhost | Passed | Loaded Predict in a fresh browser at widths of 1,363, 390 and 320 CSS px. Checked Queue through Reply in order, switched reply lengths, changed the prompt, reloaded, changed the queue and completed the check. |
| Performance | Open observation | With 4× CPU slowdown, a 1.2 s replay sample on the 390 px offline preview contained one 113 ms frame. The desktop sample contained none. See below. |
| Wider validation | Pending | Independent subject review, learner trials, physical devices, other browsers, screen reader review, full contrast and 400% browser zoom audits, and field performance. |

## Defects and open observations

**Medium · Layout, fixed.** The opening illustration bounds touched on desktop and a cache label overlapped the model bounds. On narrow screens the endpoint labels touched the time capsule. Moved the objects and reserved separate space for the text. Rechecked the affected states and neighbouring steps across all tested sizes and themes.

**Medium · Playback, fixed.** Chromium painted pending intervals black when SVG animation referenced a CSS variable. Set an explicit light fill. Checked each pending interval in the revised playback, including the [partial reply](halfway.png). Added contrast to the first-token and budget markers over the dark background and pale bars.

**Medium · Continuity, fixed.** The guide asked the reader to recall how attention, scoring and decoding worked. The revised guide and transcript explain each in the context of “What time?” and “Let’s meet at noon”. The browser checks scan the steps, diagrams and notes for references to earlier lessons. An optional topic link in the notes preserves navigation.

**Medium · Cache, fixed.** The cache count appeared only at the end of replay, making the save look like another operation after prefill. The 400 saved pairs and first-token marker now remain visible at 0, 450 and 1,000 ms of replay while the simulated clock stays at 0.8 s.

**Medium · Decode, fixed.** In normal motion the first word and two-word result occupied separate alternating labels. Their bounding boxes overlapped and “At” changed position on arrival of the second word. The result now reserves space once and reveals only “noon”. Checked that the first character stays fixed and both frames have clear boundaries at 450 ms and 950 ms of replay.

**Low · Slow frame, open.** In a separate 390 × 844 Chromium run at 4× CPU slowdown, replayed Compare and Reply immediately after choosing each step and again after playback settled, both on localhost and in the offline preview. One immediate localhost replay of Reply included a 110 ms frame during a route change. No further long frames appeared in the settled replays. The timing samples are short. Physical phone performance is still unverified.

The next dependency is learner-facing review of L06. L07 remains a preview.
