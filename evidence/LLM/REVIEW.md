# LLM Fundamentals · Re-audit

19 December 2026 · Branch `LLM-lesson-improvements` · Working tree based on `bae8ed0` · Build `index-3tViwFex.js` and `index-Bkpoukik.css`

**No blocking content or interaction defects remain in the tested paths.** The most important change is visible in L03. A learner can now follow the same token from a table lookup to two different predictions and explain why the result changed. Whether learners can do that unprompted on a later visit still needs a pilot.

The review assumes a mid-level engineer familiar with SaaS requests, databases, logs, queues and costs. The course supplies the machine learning vocabulary and the arithmetic. [AGENTS.md](../../AGENTS.md) now defines that audience, the standards for each step and the checks for unaided recall. The seven [lesson briefs](../../lessons/01-llm/L01.md), diagrams, transcripts and [glossary](../../GLOSSARY.md) use the same examples. The build compares each published question with its brief.

## What changed for learners

| Earlier finding | Retest and evidence |
|---|---|
| A phone user could advance before finding the prediction. | The [opening at 390 px](390-L01-predict.png) has a Predict link above the navigation. It moves keyboard focus to the question. |
| Two checks exposed their own evidence or answer. | [L01](390-L01-check.png) shows an old nickname in a new reply with no profile arrow or update counts. [L02](390-L02-check.png) gives an unsolved three-word message. Its [transcript](1363-L02-transcript.png) gives the same vocabulary and rule. All seven check transcripts isolate the current problem. |
| Only 7 of 48 steps had a worked question in both views. | All 50 now have one, including two new steps in L03. Opening a question leaves attempts unchanged. The browser test compared all paragraphs in both views, including the changing mask calculation. |
| A correct answer after a reveal looked independent. | A reveal records exposure without adding an attempt. A later choice on that problem counts as helped, including after reload. A first choice on a [different problem](390-L03-fresh.png) can independently succeed. Every lesson has one. Past correct answers with unknown help history are retained as earlier results. |
| A learner could finish without connecting the request to its service behaviour. | L07 Review and Practice open [LLM recall](1363-recall.png). The first case asks the curriculum exit question and tests a longer ticket history. Once scored, reopening recall defaults to buffering. Both cases have worked answers and separate self-scores. Learners can return at their own pace. |

## L03 · What changes, why it changes and how to check it

Open `#/learn/L03/predict`. Compare a river bank with a savings bank. The prediction is about starting numbers alone. The following trace uses invented, unitless values.

1. **Look up and position.** ID 17 retrieves the same learned row `[2, 2]`. Adding the position signal `[0, 2]` gives `[2, 4]` both times. This stage cannot explain the difference.
2. **[Match](1363-L03-match.png).** One head compares the query from “bank” to two keys. In this example all three numbers are 1. Both products equal 1 and the scaling divisor is √1. Softmax gives each position half. The [phone view](390-L03-match.png) keeps both equations visible.
3. **[Attend](390-L03-attend.png).** Keep the shares fixed. The river value `[8, 0]` and bank value `[2, 4]` average to `[5, 2]`. The savings value `[0, 8]` changes the average to `[1, 6]`. The values carry the difference even with identical attention weights.
4. **[Score](1363-L03-score.png).** The toy output mapping reads the first entry for “eroded” and the second for “closed”. The leader switches. A full Transformer processes outputs from multiple heads and layers before scoring the vocabulary. The diagram deliberately skips those operations. A decoding rule still has to choose an ID.
5. **Mask and reuse.** Select the third position, then move back to the second. Position 3 can use all three words. The earlier position still cannot read the later clue. That restriction permits reusing earlier keys and values. The mask applies during parallel prompt processing too.

The primary check asks about a later word in “the bank flooded”. The new password example tests whether the learner can calculate a change caused by values alone. Ask for the reasoning aloud. A correct selection by itself provides limited evidence about the explanation.

## Technical checks

The [source register](../../SOURCES.md#model-mechanics) distinguishes model mechanisms from illustrative numbers and service contracts. Each example below passed under the stated assumptions.

| Lesson | Result and reason | Scope or counterexample |
|---|---|---|
| L01 | A profile changes the prompt. Updating learned weights is a separate [training operation](https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation). | A stale message or a guess could produce Jo. Inspect what reached the model before diagnosing a training change. |
| L02 | A produces IDs 4, 7, 9. B adds a longer entry and produces 12, 9. The new input needs 4, 7, 9, 9 under A. [Tokenizer decoding](https://huggingface.co/docs/tokenizers/api/decoders) restores this exact text. | Longest match is the local rule. Real counts depend on the tokenizer and [message formatting](https://huggingface.co/docs/transformers/chat_templating). |
| L03 | The calculation above follows [scaled dot-product attention](https://arxiv.org/pdf/1706.03762) with one-dimensional queries and keys. For position 3 the supplied 25%, 25%, 50% mix gives `[4, 3]` and `[2, 5]`. | A bidirectional model has different visibility. An individual share cannot establish the cause of the final answer. |
| L04 | At temperature 1, exp(ln(6)) = 6. Six of ten temporary tickets give park 60%. The [rounded score](390-L04-softmax.png) is 1.79. Exactly 0.60 begins the café range. [Greedy selection](https://huggingface.co/docs/transformers/en/generation_strategies) still gives park. | The trained parameters stay fixed. A new draw may change a sampled token. Scores cannot verify opening hours. |
| L05 | Three text tokens become two delivered text events. END is a fourth choice. A [lost connection](phone-recover.png) leaves the app uncertain even after punctuation. | [Text and completion events](https://developers.openai.com/api/docs/guides/streaming-responses) serve different purposes. Lookup by R7 is a simulated service feature. |
| L06 | The [cache](phone-cache.png) covers 400 positions when “At” is chosen. Processing it adds position 401. With immediate delivery, 0.8 s + 20 gaps ÷ 20 gaps/s = 1.8 s. The 11-token check has 10 gaps and finishes at 1.3 s. | [Keys and values are stored per layer](https://huggingface.co/docs/transformers/en/cache_explanation). Position count alone cannot give bytes. Buffering can separate first generation from first display. |
| L07 | A costs €2 ÷ 88 ≈ €0.0227 per success. B costs €4 ÷ 96 ≈ €0.0417. Adding a [uniform 0.6 s wait](390-L07-check.png) leaves A seven successes short of 95 and pushes B’s p95 to 2.1 s. Neither qualifies. | The 95th sorted observation is used for 100 replies. A uniform shift preserves the order. [Evaluation on fresh cases](https://developers.openai.com/api/docs/guides/evaluation-best-practices) is needed before deployment. |

## Findings during retesting

| Severity | Reproduction and observation | Resolution |
|---|---|---|
| High | In the light theme, the savings label inherited a dark fill on Match and Score. During independent practice the previous answer also remained visible through the dialog background. | Checked the label fill in both themes and required an opaque background on fresh problems and recall. Reopened each after a worked answer. |
| Medium | At 390 px L03 shares crowded the second phrase. L04’s full formulas ran together. At 320 px the Recover action could sit under the navigation. | Increased vertical separation, showed rounded scores beside the bars with exact maths in the expansion, and shortened the recovery cue. Rechecked neighbouring steps and the recovery variants. |
| Medium | Switching nickname inclusion in Compare could leave that step. | Both the guide and transcript keep Compare selected. The highlighted row changes. |

## Verification and limits

| Area | Status | What ran |
|---|---|---|
| Build and documentation | Pass | TypeScript, Vite, offline lesson files, catalogue, local links, fixtures and reference calculations. The catalogue has 97 terms. All 48 unit records retain source IDs. Only implemented lessons need source URLs in the runtime bundle. |
| Unit tests | Pass | 45 of 45. The [new tests](../../src/fundamentals.test.ts) cover both problems per lesson, numeric boundaries, mask visibility, reloads, older records and self-scores. |
| [Seven lesson runs](lessons.json) | Pass | Chromium 159.0.8154.6 on macOS, light and dark, keyboard and pointer. The six viewport sizes were 1363 × 936, 1440 × 900, 1024 × 768, 768 × 1024, 390 × 844 and 320 × 680 CSS pixels. The runs include movement and replay, reduced motion, larger reading text and forced-colour checks. L03 covered 288 combinations of step, position, size and theme. |
| [Cross-lesson results](results.json) | Pass | [Offline audit](../../checks/fundamentals_browser.py) from `#/learn/L01/predict`. At 1363 and 320 px in light mode and 390 px in dark mode, keyboard and reduced motion. 150 guide-to-transcript comparisons, 21 reveal and reload sequences, 21 fresh problems and six recall cases. Progress reset worked. A separate blocked-storage run retained help status in the current session. |
| Independent review and accessibility | Pending | No independent instructor review, live screen reader session, manual 400% browser zoom, other browser engines or full accessibility conformance audit. Automated checks and selected screenshot reviews cover the paths above. |
| Learner comprehension and delayed recall | Pending | The exercises are ready. No participant results were collected. The second case is available on return after self-scoring the first. No elapsed delay is enforced. |

### How to reproduce

Run `npm run build` and open `build/L03.html` for the standalone lesson. Alternatively, run `npm run dev` and use the local address with `#/learn/L03/match`. Test with a fresh browser profile to avoid changing your own progress.

With the repository dependencies, Python environment and Playwright Chromium installed, run the following from the repository root. Set `CHROMIUM_PATH` when using a separate Chromium executable. The temporary directory keeps existing images intact.

```sh
npm run build
npm test
.venv/bin/python -B checks/verify.py
results=$(mktemp -d)
for suite in lesson token attention distribution reply timing selection fundamentals
do
  EVIDENCE_DIR="$results/$suite" .venv/bin/python -B "checks/${suite}_browser.py" || exit 1
done
```

### Suggested learner pilot

Invite engineers who have shipped SaaS features and are new to model internals. Keep the notes below separate from course progress. Use fictional examples only.

1. Ask each participant to predict when the two copies of “bank” will diverge. After Attend, hide the diagram and ask what stayed fixed, what changed and why equal shares gave different results. Record the first explanation verbatim and any term that required a hint.
2. Open the fresh password problem. Ask the participant to calculate the result before selecting an option. Record whether they distinguished the starting embedding, the head output and the next-token score.
3. At section end, ask for a diagnosis of the ticket-history case before opening the worked answer. Score one point each for tracing the request, separating the clocks and proposing a discriminating measurement with a trade-off.
4. On a later visit, try the buffering case without reopening the lesson. Record the time since the first session, the predicted visible start, the proposed test and any assistance. Compare explanations across visits and keep first responses separate from attempts after help.
