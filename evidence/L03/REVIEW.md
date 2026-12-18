# L03 · How context changes meaning

Review on `Lesson-3`, starting from `origin/main` at `7746d3f`. The [build report](results.json) records the generated JavaScript file, fixture, Chromium version, platform, font, viewport sizes and measurements. The app still starts at L01 on a fresh visit. L04 remains a catalogue preview.

## Try it

Run `npm ci` in a clean checkout with Node 22.18+ and npm. Run `npm run dev` and append `#/learn/L03/predict` to the local address. The build also produces a self-contained `build/L03.html`. Use the timeline, Back and Next, or the arrow keys. Focus the stage to replay with R or pause with Space.

| Scene | Action and result |
|---|---|
| [Predict](predict.png) | Compare “river bank” and “loan bank”. Predict whether “bank” starts with the same numbers. The explanation stays hidden until a choice or the next step. |
| [Look up](embed.png) | Select either “bank” or choose Next. Both tokens use ID 17 and embedding `[2, 2]`. |
| [Position](position.png) | Both copies occur second. Adding `[0, 2]` to each embedding gives `[2, 4]`. |
| [Attend](attend.png) | With equal weights, averaging the two entries component by component gives `[5, 2]` with “river” and `[1, 6]` with “loan”. |
| [Mask](mask.png) | Start with [one visible word](first.png) in each phrase. Reveal “bank”, then [“nearby”](dark.png). Step back and see which word disappears. [Show vectors](vectors.png) adds one head’s calculations for the visible words. |
| [Check](check.png) | Reveal the new sentence. Pause at [“the bank”](check-prefix.png), then reveal the final word and answer from memory. Skip to question opens the full sentence directly. Reading, replaying and revealing the reasoning leave attempts unchanged. |

Open `#/learn/L03/mask` or `#/learn/L03/check` to start at word 1. Use **Reveal next word**, **Previous word** and **Start over**. Selecting a tile or a position in Transcript jumps straight to it. The URL adds `?position=2` or `?position=3` so history and reload restore that word. Moving between the two exercises starts the new example at word 1. Mask starts with the vectors hidden. Check stays word-only.

On a [phone](phone.png), both phrases stack above the word controls. Use Answer after revealing the last word to reach the [question](phone-check.png).

## Technical scope

Reviewed 18 December 2026 against the [brief](../../lessons/01-llm/L03.md) and [fixture](../../fixtures/L03.ts). Each example word is one token. All IDs, unitless vector entries and percentage weights are synthetic.

| Claim | Evidence and scope | Counterexample and verdict |
|---|---|---|
| The same token ID in the same model can start with one embedding and produce different representations. | [Vaswani et al., v7, sections 3.1–3.5](https://arxiv.org/html/1706.03762v7) and [Google ML Crash Course, web edition](https://developers.google.com/machine-learning/crash-course/llm/transformers). | Changing the tokenizer or embedding table breaks the shared lookup assumption. Supported for the fixed vocabulary. The displayed mix is one head’s output. Other heads and position-wise transformations are omitted from the calculation. |
| A causal decoder position can use itself and the visible prefix. | [Decoder self-attention, sections 3.1 and 3.2.3](https://arxiv.org/html/1706.03762v7). The exercise uses full causal attention. | Bidirectional attention has a different boundary. At position 2, the third token has zero weight. At position 3 the example weights are 25%, 25% and 50%, giving `[4, 3]` and `[2, 5]`. Verified by [unit tests](../../src/attention.test.ts). |
| One attention map alone cannot establish what caused an answer. | [Jain and Wallace, NAACL 2019](https://aclanthology.org/N19-1357/) reported similar predictions under different attention distributions in their tested models. | The paper does not test this toy head. The interview asks for matched prompts and a measured output difference. This tests input sensitivity and leaves head attribution unresolved. |

## Reproduce the checks

Use Python with Playwright, jsonschema and PyYAML. Set `CHROMIUM_PATH` when using a non-default Chromium executable. The two regression commands keep earlier evidence intact.

```sh
npm test
npm run build
python3 checks/verify.py
python3 checks/study_browser.py
EVIDENCE_DIR=/tmp/l03-regression-L01 python3 checks/lesson_browser.py
EVIDENCE_DIR=/tmp/l03-regression-L02 python3 checks/token_browser.py
python3 checks/attention_browser.py
```

| Scope | Result | Observations |
|---|---|---|
| Documentation and supplied study | Passed | Catalogue, sources, local links, arithmetic and C04 contract. The separate HTML study exercised the successful and denied paths at five sizes. |
| Build and regression | Passed | TypeScript, Vite, 12 Node tests, the shared fixture schema, L01 and L02 browser suites. |
| [L03 browser tests](../../checks/attention_browser.py) | Passed | Six steps × three selections × two themes × six sizes. Checked word visibility, accessible labels, optional vectors and answer timing. Tested direct links, history, keyboard and pointer input, search, Practice, assessment, interview, progress isolation, reset, storage failure, offline mode and the standalone file. |
| Visual checks | Passed for tested views | Inspected the reference at steps 1 and 5, Practice and the supplied study. At 1,363 × 936 CSS pixels and default zoom, the sheet and guide begin at x 243 and x 1,068. Stage height is 657 px against a 668 px target. Checked label bounds and page width after fonts loaded. Also tried larger text and forced colours. |
| Motion | Passed for tested paths | On the shared SVG clock each word fades in over 240 ms. Replay starts successive visible words 850 ms apart. Vector markers travel for 850 ms with starts 900 ms apart. The clock and marker held still for 1,050 ms on pause. Two replays preserved progress. Reduced motion retained the same text and results. One replay at position 3 with 4× CPU throttling at each of desktop and phone sizes reported no long animation frames. These are local lab samples. |
| Wider verification | Pending | Independent technical review, learner trials, physical devices, other browsers, screen reader and full contrast checks, 400% browser zoom and field performance. |

## Findings and retest

- **Teaching sequence** · The original Mask exposed the later word and all vectors immediately. Check showed the entire sentence immediately too. Both exercises now let the learner uncover one word at a time. The transcript describes the current view. At word 2 the third word stays out of the diagram, accessible labels and feedback.
- **Medium** · On replay the last tile could keep its previous animation and appear alongside the first word. Reset the animation when its delay changes and rewind the clock after rendering. Both scenes now show one, two and three words respectively at 400 ms, 1,300 ms and 2,100 ms on a paused replay of the full phrase.
- **Medium** · At 320 × 680 CSS pixels, the new word controls first appeared partly below the fold. A shorter portrait layout keeps them fully visible at both tested phone sizes. The optional vector view scrolls to accommodate the extra arrows.

- **Medium** · At position 1 the 100% label overlapped the adjacent mask. Moved the single arrow and label left. Rechecked all three positions and both themes.
- **Medium** · On phones the first lookup result almost touched the second row. Shortened the lookup paths and separated the rows. Rechecked the narrow layouts down to 320 CSS pixels.
- **Medium** · Closing Transcript and immediately pressing Enter on L02’s Join button could reopen the dialog. A delayed focus callback could take focus away from the newly selected button. Restoring focus when the dialog unmounts passed 12 immediate retries and the earlier lesson suites.

The next dependency is review of L03 before continuing the course.
