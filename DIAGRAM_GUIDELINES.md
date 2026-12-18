# Diagrams that teach one decision at a time

## Choose a representation

Keep a common ink, texture, typography and control system. Choose geometry that explains the fact being taught. Use purpose-built SVG and HTML for interactive teaching. The Mermaid graphs in the practice documents are topology references for authors.

| Mechanism | Representation | Learner action | Visible consequence |
|---|---|---|---|
| Tokens and generation | Aligned token tiles, prefix strip and probability bars | Choose greedy or sample | One token joins the prefix and the next distribution changes |
| Attention | Two aligned token rows and a masked connection diagram | Select a position | Only accessible earlier and current positions can contribute |
| Context budget | Segmented horizontal bar with a numeric table | Add a tool result | Meter crosses a labelled limit and names the overflow |
| Caching | Two aligned request strips with a shared leading region | Move a changing field | Potential reuse changes while occupied input stays visible |
| Tool execution and MCP | Isometric actors with routed messages | Block or allow an action | A rejected path stops at policy with zero executions |
| Sandbox and permissions | Nested boundaries with a separate enforcement point | Change a worker permission | Reachable resources change and blocked requests stay visible |
| Recovery and streaming | Ordered swimlanes with revision and operation IDs | Inject a crash or correction | Replay, stale events and uncertain writes are distinguishable |
| Concurrency | Horizontal duration lanes on the same axis | Add a dependency | Critical path and total duration change together |
| RAG | Source stack, ranked rows, context and claim | Remove or reorder evidence | The first stage losing a required fact is identified |
| Evals | Paired outcome matrix, labelled counts or a trial tree | Adjust threshold or trial count | Denominators, assumptions and observed failures remain visible |
| Interviews | Progressive isometric system, then a blank editable view | Draw, change a constraint, compare | Highlight which responsibility or guarantee changed |

## Scene contract

1. **Orient.** Show only the actors necessary to answer the first question. Give every node a stable semantic ID. Reserve room for later actors.
2. **Predict.** Ask what will move or change. Let the learner proceed without selecting an answer.
3. **Run.** Trigger one event. The active line names the payload or operation. The guide names the producer, recipient and resulting state. Show the related measurement.
4. **Change one assumption.** Replay from a known state. Keep unaffected nodes still. Compare the old and new results in words and numbers.
5. **Explain.** Let the learner answer from the final state. Hide the worked answer until requested. Offer a compact transcript and a more difficult transfer question.

## Drawing construction

Use a broad viewBox such as 760 × 440 and a separate portrait layout. For an isometric grid, project cells with x = originX + (i − j) × 22 and y = originY + (i + j) × 11. Fade the grid towards its perimeter. Use a neutral laptop for the learner, blue stacked server for a harness, lavender network for the model, amber service for a tool and a cylinder for durable state. Give blocks a light top, two shaded sides, rounded ink outlines and a soft grounded shadow. Keep icons crisp at normal zoom and avoid rotation of text.

Route messages through edge ports outside object silhouettes. Separate events in time or use offset return lanes. Arrowheads show direction, labels show meaning and distinct shapes or patterns reinforce colour. Use an amber dot for a request, green return marker for a result and a stop mark for denial. A permission decision must never appear to originate in the model. Distinguish tool proposal, authorisation, execution and confirmed effect.

For a complex system show a small overview first. Aim for two to five active objects per explanation. Reveal additional detail on demand and keep a visible way back. Split the drawing if labels collide. Place text in upright, high-contrast capsules with reserved bounds. Keep a minimum proposed 8 px gap between unrelated label and node bounds. Measure rendered text after fonts settle. Allow line breaks or a detail view for long identifiers. Route edges around label boxes. Never make a learner infer a connection through an overlapping object.

## Worked case for C04

| State | Visible event | Model turns completed | Calendar reads |
|---|---|---|---|
| Ask | Question enters the harness | 0 | 0 |
| Propose | Model returns call_7 | 1 | 0 |
| Check | Trusted code decides allow or deny | 1 | 0 |
| Execute or block | One tool dispatched or recorded denial | 1 | 1 or 0 |
| Return | Observation paired with call_7 is sent back | 1 | 1 or 0 |
| Answer | Model reports a supported result or inability to check | 2 | 1 or 0 |

The example represents an application-managed tool. A provider-managed API may hide execution inside its own service. Use the same naming in the [fixture](fixtures/C04.json), transcript, guide and tests.

## Accessible equivalent

Expose a meaningful figure title, a short description and a step-by-step text equivalent with the same data. The stage must remain useful when frozen. Provide a DOM list or table for interactive hotspots, including the same actions. Announce a short state change once through a polite live region. Exclude decorative grid lines and moving dots from the accessibility tree. Always include a non-drag control. See [W3C complex images](SOURCES.md#alt).
