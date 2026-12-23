# Writing and teaching standard

## A lesson is a sequence of questions

A learner should be able to predict what happens, inspect what actually happened and use the idea in a changed scenario. Each unit file is a brief for that experience. Write the final learner copy from it. Keep detailed production notes behind an optional disclosure.

| Beat | Required content | Example from C04 |
|---|---|---|
| Problem | One plausible task with a missing fact | “Are you free at 14:00?” |
| Intuition | One sentence defining who does what | “The assistant can ask to look. The calendar service holds the answer.” |
| Mechanism | Reveal one event at a time and explain its consequence | The model returns an operation with call_7. No calendar read has happened. |
| Worked example | Give the input, decision, observation and output | Authorised free/busy lookup reports a free slot |
| Counterexample | Change one input or constraint | A denied read provides no evidence about availability |
| Design decision | Compare two valid choices using the same requirement | Let the application report a denial directly or use a second model turn |
| Production consequence | Connect the decision to one measurable failure or cost | A second turn adds latency. The app must prevent a fabricated answer. |
| Independent check | Hide the result until the learner commits or reveals | “How many reads were made when access was denied?” |
| Interview transfer | Require the learner to defend a design under a new constraint | “What changes when the user asks to book that slot?” |

Use as many small steps as the mechanism needs. Four to eight is a useful starting range. The table describes teaching functions. Combine compatible beats to keep the visual path short.

## Introducing a new topic

At the start of a section, connect a familiar mechanism to a problem it leaves open. Define the new idea in the first view and show what goes wrong when it is missing or out of date. Use the same example to introduce each part, explain what it contributes and show the decision the learner will be able to make. Keep this explanation available with the optional reading closed.

## Editorial rules

- Begin with an observable action. Use short sentences with a named actor. Define a term before using its abbreviation. Offer one concrete example before a formula or a general rule.
- Keep the main guide to a brief title, one or two short paragraphs and one callout. Put labels at the object they describe. Put deeper detail, implementation options and sources one action away.
- Say “The model proposes a read. The harness checks access. The calendar service returns a result.” Avoid wording that implies the model has credentials, knows the entire database or has executed a side effect by describing it.
- Explain which parts are simplified. Label fictional token IDs, latency and prices as examples. State measurement units, denominators, independence assumptions and what the numbers cannot show.
- Introduce counterexamples that change the answer. Reject absolute rules such as always using a vector database, always adding subagents or trusting every schema-valid result.
- Each check needs a correct answer, a reason, a plausible misconception and feedback. For free-response prompts show a short rubric and allow self-scoring. A text match alone cannot grade a design argument.
- Explain the connection to the next topic in one sentence. For example, “Now that we can see a tool result enter the conversation, we can decide which information to load in advance.”
- Use simple English throughout. Keep specialist wording accurate in the depth panel. Offer contextual definitions for p95, token, embedding, trace, idempotency, grounding, retrieval, isolation, scope, revision and outbox.

## Learning progression

Use a worked trace, then remove one label or decision, then ask for a fresh explanation without the diagram. Bring an earlier concept back inside a later task. Use A04 to revisit C02, A08 to revisit A06, R06 to revisit A04, E04 to revisit R08 and P02 to revisit C06. Offer one short retry after a delay. A learner may skip a quiz and keep reading.

## Scoring a lesson

| Score | Evidence | Feedback action |
|---|---|---|
| 0 | Wrong actor, unsupported fact or unsafe effect | Replay the smallest failing step and name the missing check |
| 1 | Correct result with an incomplete explanation | Ask which input or constraint caused the result |
| 2 | Correct outcome and mechanism under the stated assumptions | Offer the changed constraint |
| 3 | Explains a viable alternative, measurable trade-off and failure boundary | Ask for a counterexample or a test that would change the decision |

A self-score is labelled as such. Keep lesson progress distinct from case interview scoring. Use [the interview scorecard](practice/Rubric.md) for a mock.

## Publication check

For each material claim attach the relevant source, version and scope. Consult the [evidence register](SOURCES.md). One author should be able to trace the mechanics and another reader should be able to explain them unaided. Use [learning research](SOURCES.md#learning-and-technical-writing) for the principles behind worked examples, active recall, segmenting and placing labels beside their objects.
