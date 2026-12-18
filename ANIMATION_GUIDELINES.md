# Motion and playback

Movement should answer a question such as “Did this call reach the calendar?” Use it to expose ordering, dependency or causality. Keep static views for comparisons where movement adds no information.

## Playback model

Derive the frame from lesson ID, step, variant and local playback time. Derive counters and explanation from the same semantic state. Separate a scenario event from its visual replay. Use authored keyframes or SVG path motion driven by one cancellable clock. A lightweight CSS transition is enough for simple feedback. Use a motion library only for a demonstrated need.

| Transition | Starting range | Behaviour |
|---|---|---|
| Button press or selection | 80–140 ms | Reduce offset shadow and move by one pixel |
| Panel or callout | 140–220 ms | Short ease-out with fixed layout bounds |
| New actor | 180–260 ms | Fade and settle by at most 6 px |
| Message moving along a route | 600–950 ms | Linear travel between labelled endpoints |
| Numeric change | 160–240 ms | Highlight the changed value. Show exact final text immediately |
| Failure | Immediate stop then 160 ms | Preserve the blocked boundary with an icon and explanation |

These timings are initial design values. Validate them at ordinary reading speed. Keep labels stable. Avoid perpetual ambient motion and do not advance to the next explanation automatically.

## C04 choreography

When the learner selects Propose, reveal a request from harness to model. After arrival, return a labelled proposal to the harness. Show one completed turn at the settled state. On Check, highlight the policy decision. On Execute, a successful read traverses the calendar route once. A denial leaves that line unused. On Return, send the matching result or denial to the model. On Answer, route the final response to the user. Each step remains available for inspection.

## Controls and cancellation

- Back and Next select adjacent states. Timeline buttons jump directly. Replay restarts only the active scene. Pause freezes the clock, including traffic, while keeping controls available. Resume continues at the same instant.
- Changing a branch cancels old work, clears dependent observations and returns to the decision. Recompute the trace. Ignore callbacks whose scene version has expired. Never create duplicate timers on rapid navigation.
- Arrow keys step only when the target is outside editable fields, dialogs and competing composite controls. R replays and Space toggles playback when the stage has focus. Preserve native button behaviour. Provide visible controls and documented shortcuts.
- Honour the operating system motion preference and a user override. In reduced mode, replace travel and scale with immediate endpoints, numbered arrows and a textual change. Replaying must still expose the complete order. React to live preference changes. Keep every exercise solvable without movement.
- Stop background playback when the document is hidden. Remove listeners, timers and pending transitions on unmount. Prefer transforms and opacity. Check for layout work and long frames in a performance recording.

## Verification

Record the same branch in normal and reduced modes. Compare final labels, counts and explanatory text. Pause at mid-travel and confirm that a second capture after one second shows unchanged positions. Use rapid back, forward, branch, replay and route changes. Check for stale packets, conflicting statuses or focus jumps. Test one slow device. See [motion guidance](SOURCES.md#motion), [reduced motion](SOURCES.md#reduce) and [interaction design](SOURCES.md#polish).
