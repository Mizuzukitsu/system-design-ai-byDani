# L06 · What happens between Send and “At noon”?

**First-pass audit · 19 December 2026**

Start at <http://localhost:5173/#/learn/L06/predict>. If the lesson opens on Compare, choose Predict to follow the request from the beginning.

The first version asked the learner to keep track of three things at once. The model was doing work, the app was revealing text, and the diagram was changing scale. A marker could move even when the time it represented stayed exactly the same. The revised lesson follows **one request on one clock** until you can explain the first two tokens. Then you can change one thing and see which part of the clock moves.

## Follow one request

What makes a reply slow to start or slow to finish? You share a chat about meeting at a café and ask “What time?” The app displays each token as soon as the server sends it. The example uses simulated times and ignores network and display overhead.

| Time after Send | What do I see? | What is happening? |
|---|---|---|
| [0 to 0.2 s](wait.png) | No reply | The server is busy. The request waits for a turn. |
| [0.2 to 0.8 s](prefill.png) | Blank until “At” appears | The model processes 400 input tokens. It uses “What time?” and the clue “Let’s meet at noon” to score possible first tokens. The server uses those scores to pick “At”. |
| [Still 0.8 s](cache.png) | “At” | During prefill the model saved a key and value for each input token. Each token can only use information from itself and earlier tokens. Adding “At” leaves those 400 pairs unchanged, so the model can reuse them. |
| [0.85 s](decode.png) | “At noon” | “At” joins the input. The model uses the saved data, adds a new entry for “At” and predicts “noon”. One more token took one 50 ms interval. |
| [Next tokens](halfway.png) | The reply grows | Repeat that step. Each new token fills one block. The highlighted “At” was already there when the first gap began. |

**Try the prediction.** On [Reply](reply.png), choose [Short reply](short.png). The model stops after the full stop in “At noon.” Fewer blocks follow the diamond. The wait for a turn and the work of reading the same chat still came first.

## Where the first version lost the thread

The comparisons below use the [first build](before/results.json) and the [revised build](results.json). Each row gives the path to reproduce the issue and the expected behaviour now.

| Priority and path | What could cause confusion | Change and evidence |
|---|---|---|
| High · Predict → Prefill | The earlier opening required learners to remember how a previous example delivered tokens, then combined two reasons for a blank screen in [one step](before/prefill.png). | [Predict](predict.png) opens with the goal of distinguishing a slow start from a slow finish. [Queue](wait.png) shows waiting for a turn. [Prefill](prefill.png) shows what the model does once it gets one. |
| High · Prefill → Decode → KV cache | [Decode](before/decode.png) jumped to 21 tokens. [Cache](before/cache.png) then returned to the second token. It was easy to read the close-up as extra work after the reply. | [Cache](cache.png) now holds the clock at 0.8 s. [Decode](decode.png) advances it once. [Reply](halfway.png) repeats that operation with the text and gaps in sync. |
| High · Prefill → Decode → Compare | The 0.8 s diamond moved across the screen when the chart rescaled. The reader had no fixed point for judging a delay. | The original diamond now holds its position. Only a changed request gets a different first-token position. See [Prefill](prefill.png), [Decode](decode.png) and [Compare](double.png). |
| High · Predict → Compare | The opening question asked about a shorter reply, but the available experiments changed the prompt or queue. The original prediction could never be tested directly. | [Short reply](short.png) and [Full reply](reply.png) keep the input, queue and rate fixed. Compare explicitly returns to the full reply for both runs. |
| Medium · Compare → Double input → Longer queue | Both variations yielded 1.2 s. The reader had to infer the cause by comparing [a larger input](before/double.png) with [a longer queue](before/queue.png). | Predict which stage will grow. [More input](double.png) adds 0.4 s of prefill. [A busier server](queue.png) adds 0.4 s of waiting. The diagram outlines the changed stage and names the cause. |
| Medium · Batch → Check | [Batch](before/batch.png) switched from one person's wait to a whole server's output. A learner could pass the arithmetic check without distinguishing them. | [Batch](batch.png) asks which policy meets a first-token target for this chat and explains the server-wide trade-off. [Check](check.png) returns to the original request and lets the learner revisit the gaps. |
| Medium · Phone walkthrough | On a 390 × 844 screen the guide started at y = 764 px on Prefill and y = 824 px on Compare. The reason for a change could sit below the visible diagram. | Each step now puts a short explanation above the drawing. Inspect [cache](phone-cache.png), [decode](phone-decode.png) and [reply](phone-reply.png) without scrolling to the guide. |

### How the clock was checked

At a viewport width of 1,363 CSS px, the original marker’s left edge moved from x = 940 to 608 to 559 px across Prefill, Decode and Compare. At 390 px it moved from 332 to 170 to 145 px. The revised measurements are 559 px throughout on desktop and 144 px throughout on the phone. The [browser checks](../../checks/timing_browser.py) compare the original marker across five steps, both reply lengths, three request choices and two themes at six viewport sizes. They also sample all 21 states of the streaming reply.

### What still needs a first-time reader

After one pass, can a learner say why the screen was blank, why looking inside the cache added no time, and why a shorter answer can finish earlier while starting at the same time? Can they explain why two requests with the same first-token delay might need different fixes?

These are the remaining learner checks. The findings come from a walkthrough and browser measurements. No independent learner trial has established how well the revision teaches these ideas. The [technical review](REVIEW.md) records assumptions, test results and outstanding checks.
