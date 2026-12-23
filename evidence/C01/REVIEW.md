# C01 · How context shapes a reply

23 December 2026 · `Lesson-8` · [Lesson brief](../../lessons/02-context/C01.md) · [Fixture](../../fixtures/C01.ts) · [Browser results](results.json)

Open `build/C01.html` offline or run `npm run dev` and visit `#/learn/C01/overview`. Existing links to `predict` still open the prediction, now after the evidence. The review from L07 introduces context without mentioning a reschedule.

## First reading

![Opening with the initial input above later additions](overview.png)

Cover the guide. The contributor column shows that the user supplies one row of the initial input. The app supplies instructions, tool descriptions and evidence. Below the divider, the model can request a tool and the app can return a result. The subsequent reply and new message have different authors. The dashed row places omitted records and the credential vault outside the input. [Phone opening](first-phone.png) · [Dark theme](phone-overview.png)

## Interview preparation

[Interview prompt](interview.png) · A support assistant quotes an old policy after a handbook update. Give an original example, then explain how to handle a mid-chat change without logging messages. The opaque dialog hides the diagram and choices. Opening it leaves the answer and rubric closed. The learner scores the explanation separately from the lesson check.

| What a good answer explains | Where the main lesson teaches it |
|---|---|
| Different input can change the next prediction with the same trained weights. | [Context](overview.png) identifies the input. [Turns](turns.png) shows successive tokens becoming part of it. |
| A rule to cite the handbook cannot supply a missing passage. An old passage can be preloaded or carried forward in history. | [Inputs](roles.png) separates instructions, evidence and task. [Turns](turns.png) shows how the app selects history. |
| A tool description enables a request. Only a supplied result establishes what that lookup returned. | [Tools](tools.png) shows the permission decision and the two outcomes. [Reply](reply.png) lets the learner remove the invitation and keep the tool. |
| Reusing a copy saves a lookup but can preserve stale evidence. Check the revision or obtain a fresh copy. | [Turns](phone-turns.png) describes the cost of reuse. [Compare](context.png) isolates the source change. |
| A test account can reproduce a change without recording customer messages. Compare the selected revision with the current one. | [Trace](trace.png) shows versions, status and counts. Swapping the invitation and tool description demonstrates why equal token counts are inconclusive. |

## Worked application and recall

1. [Example](sources.png) establishes the old 12:00 UTC chat, the organiser’s 13:00 UTC invitation and the user’s UTC+2 offset. [Predict](predict.png) shows the actual request and separates the unsent invitation. The prediction is optional and ungraded.
2. [Compare](phone-context.png) holds the question, model and offset fixed. The same conversion gives 14:00 and 15:00. A correct computation can still use the wrong record.
3. [Build](build.png) and [Inspect](inspect.png) let the learner change four fields. In the [teaching format](expanded.png) the full draft costs 6 + 6 + 5 + 2 + 5 = 24 tokens. Removing either the invitation or the tool definition leaves 19 tokens. [Removing the offset](missing-zone.png) leaves 22. Removing the question stops the draft before sending. The builder never runs a tool.
4. [Check](check.png) starts a separate meeting. The app sends one offset and the profile changes afterwards. The timeline and transcript give the same unsolved evidence. A parcel question in Practice provides another chance for independent recall.

## Evidence and limits

The rewrite uses the linked provider guides as reviewed on 23 December 2026. The exercise makes no live requests. Model sim-1 and template lunch-v3 are fictional.

| C01 claim | Supporting scope and counterexample | Result |
|---|---|---|
| Services assemble context for a turn. | [Anthropic, 29 September 2025](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) discusses choosing inputs. [OpenAI Responses conversation state](https://developers.openai.com/api/docs/guides/conversation-state) describes manual history and chaining by previous response identifier. The visible network message alone may omit earlier inputs added by a service. | Scoped to this manual simulation. |
| Roles identify the source of a message. | [Hugging Face chat templates](https://huggingface.co/docs/transformers/chat_templating) shows system and user roles. [OpenAI message roles](https://developers.openai.com/api/docs/guides/prompt-engineering) also describes a developer role. [OWASP prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) discusses indirect instructions and access controls. | The exercise uses a system message and a user message. The attached facts are data. Permission checks stay in the app. |
| Each generated token extends the input for the next prediction. | [Hugging Face text generation](https://huggingface.co/docs/transformers/llm_tutorial) describes autoregressive generation. Across turns history can be selected again. | Scoped to the text model in this lesson. |
| Message formatting affects token count. | [Transformers chat templates](https://huggingface.co/docs/transformers/chat_templating) shows how roles become control tokens. Different model formats can produce different counts. | Arithmetic verified for the teaching format only. |
| A tool description supplies no event time. | The [OpenAI function calling guide](https://developers.openai.com/api/docs/guides/function-calling) separates tool definitions, model calls and results. The app could instead preload an authorised invitation. | All 16 combinations checked. |
| Offset conversion needs the event date. | The [IANA time zone database](https://www.iana.org/time-zones) covers changes to local time rules. A fixed offset can fail across a clock change. | Fixed offsets are inputs for the given events. |
| A restricted trace can omit sensitive input. | [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude) identifies secrets and sensitive content to exclude. Counts alone cannot prove which data arrived or establish privacy. | The trace has four allowed fields. Tests check the absence of personal values and credentials. |

## Verification

The [reference](https://designed-to-scale.vercel.app/#/request-lifecycle/1) and local study were opened at 1363 × 936. The lesson sheet begins at x = 243 and the guide at x = 1068. The 785 × 640 stage accommodates two lines of opening text. Content scenes use a title in place of arbitrary counters. The request builder keeps field and token counts.

Review found a missing arrowhead on the allowed lookup branch and insufficient separation between its heading and description. Both branches now have arrowheads and the browser suite checks text for collisions. The 12-step timeline wraps to two rows at 320 px. See the [narrow inspector](narrow.png) and [phone check](phone-check.png).

| Area | Status | Method |
|---|---|---|
| Build, catalogue and schema | Passed | TypeScript, Vite, offline previews, 48 catalogue records, 108 glossary terms and the C01 schema. Vite warns that the combined script exceeds 500 kB. The existing offline packager expects one script. |
| [Unit checks](../../src/request.test.ts) | Passed | 52 tests across the course, including field changes, row counts, unsent drafts, trace contents, deep links, independent credit and hidden answers. |
| [C01 browser suite](../../checks/request_browser.py) | Passed | Chromium on macOS, six widths, both themes, 304 layout checks and 48 expanded guide comparisons. The test pauses a moving packet for over a second, resumes, replays twice, switches variants, verifies reduced motion and tests blocked storage and offline use. The performance sample is a short lab run. |
| [Cross-lesson results](cross-lesson.json) and [L07 regression](l07-regression.json) | Passed | Compared 62 steps across eight lessons at 1363, 390 and 320 px. Tested reveal, reload, assisted and fresh answers, keyboard navigation, section recall and reset. Checked the L07 review link, C01 opening and C02 preview. |
| Independent accessibility and learner review | Pending | Automated keyboard, large text, reduced motion and forced-colour checks do not establish full accessibility. No live screen reader, manual 400% zoom, independent subject review, learner trial or delayed recall study was performed. |

To reproduce with the project dependencies and a Playwright Chromium installation, run the commands below. Set `CHROMIUM_PATH` when using a separate Chromium executable. The last two suites use temporary output to preserve previous milestone evidence.

```sh
npm run build
npm test
.venv/bin/python checks/verify.py
.venv/bin/python checks/study_browser.py
.venv/bin/python checks/request_browser.py
results=$(mktemp -d)
EVIDENCE_DIR="$results/llm" .venv/bin/python checks/fundamentals_browser.py
EVIDENCE_DIR="$results/l07" .venv/bin/python checks/selection_browser.py
```
