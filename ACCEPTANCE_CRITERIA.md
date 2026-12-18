# Website acceptance criteria

These are tests for the implementing agent. The status of this documentation and its example is in [the audit](AUDIT.md). Each check needs a build ID, route, fixture, environment, actual result and evidence. A future test with no outcome stays pending.

## 1. Catalogue and learning flow

- [ ] There are six ordered sections, 46 distinct guided lessons and two practice cases. All lesson IDs, direct links, prerequisites, glossary entries and source links resolve. No cycles or unreachable routes occur.
- [ ] Every unit offers a complete guided example, one meaningful change, a visible consequence, an answer with reasoning and an interview follow-up. Each term is introduced before independent use.
- [ ] A learner can move from L01 to P02 without an account. Reload and history restore the right unit. Local storage disabled, invalid progress data and an unknown route each recover gracefully.
- [ ] Search works by title, abbreviation and concept. Progress distinguishes viewed, attempted and demonstrated. Reset is reversible until confirmed.

## 2. Visual fidelity

- [ ] Capture the first lesson, an intermediate multi-actor state, denial, recap, practice and a dense formula lesson in both themes. Compare with the [visual contract](DESIGN_SYSTEM.md) and the reference. Record deviations and rationale.
- [ ] At 1,363 × 936, inspect the three main columns, stage, timeline and guide against the measured targets. At widths of 320, 390, 768, 1,024 and 1,440 px check for overlapping labels, clipped text, obscured controls and unintended document scrolling.
- [ ] Each scene has deliberate geometry, readable labels, a stable legend and labels on the active path. Direction and status are understandable without colour. No decorative arrows, placeholder illustrations or generic node layouts replace the specified explanation.
- [ ] Test longest titles, narrow portrait scenes, dense graphs and a large reading setting. Review screenshot changes manually under consistent browser, font and operating system settings.

## 3. Interaction and state

- [ ] Enter every step directly. Compare with sequential navigation. Back, Next and timeline preserve the correct variant. Two replays leave metrics, attempts and completion unchanged.
- [ ] Pause mid-transition for one second. Verify a stable position, then resume. Rapid branch changes and route exits leave no stale messages, duplicate listeners or runaway timers.
- [ ] On C04 approval, two completed turns and one read are shown at Answer. On denial, two turns and zero reads are shown. Both use call_7 and show zero writes. A direct denial link never flashes a successful state.
- [ ] A08 tests before-send and after-commit crashes, unknown results and repeated approvals. A09 tests a late chunk, reconnect and cursor expiry. R06 tests revoked access. E08 tests rollout stop and reconciliation.

## 4. Accessibility

- [ ] Target WCAG 2.2 AA. Use manual keyboard checks and a screen reader as well as automation. Verify landmark order, labelled controls, heading hierarchy, focus return, visible focus, dialogs and no traps.
- [ ] Reading text meets 4.5:1 contrast, large text 3:1 and meaningful non-text controls 3:1 where applicable. Keep targets at least 24 × 24 CSS px or meet an applicable WCAG exception. Aim for 44 px on touch layouts. Test reflow at 320 CSS px and 400% zoom.
- [ ] Every interactive graph has a text equivalent and a non-drag path to the same outcome. Ensure updates are announced once per meaningful change. Keyboard shortcuts do not intercept typing or native controls.
- [ ] Reduced motion shows the same order, labels, values and outcomes without travelling objects. Timers can be paused or omitted. Test light, dark and high-contrast settings.

## 5. Technical correctness

| Fixture | Independent expected result |
|---|---|
| L04 at temperature 1 | 0.6, 0.3, 0.1. Draw 0.72 selects item 2. Greedy selects item 1. |
| L06 at 20 tokens/s | 0.8 s + 20 intervals / 20 = 1.8 s |
| C07 and C08 | 400 tokens over the example budget. A 4,000-token prefix hit still occupies part of 5,000 input positions. |
| A10 and A12 | 700 ms parallel, 1,000 ms serial. At 100/s and 4 s mean, 400 active runs. |
| R04 and R05 | Neighbour recall 1/2. Fused ranking B, C, A, D. |
| E04 and E06 | Precision 50%, recall about 66.7%. Independent identical trials give 99.2% at least once and 51.2% every time. |
| E07 | 88 to 92 passes per 100 with a breached latency limit. Hold release. |
| P01 and P02 | 100 versus about 4.17 jobs/s peak. Illustrative model spend €2,592/day and €1,440/day. |

- [ ] A qualified reviewer checks the model, context, MCP, security, RAG and evaluation claims against current primary material. Record scope, version and any caveats. Verify permissions, sandbox and confirmation diagrams independently of their captions.

## 6. Performance, privacy and learning evidence

- [ ] Load only the active scene and required assets. Measure mobile and desktop separately. Target field p75 LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. Label laboratory measurements as provisional. Record long-frame evidence for the densest scene. See [Web Vitals](SOURCES.md#speed).
- [ ] With networking disabled after initial loading, a local exercise can run without a provider. No real credentials, production actions or learner answer uploads occur. All examples use synthetic data.
- [ ] Both cases support an independent attempt, constraint change, reasoning-based scoring, a critical-miss override and a follow-up task. An alternative architecture can earn full credit.
- [ ] Conduct a small formative pilot across students, mid-level engineers and senior engineers. Observe where explanations fail. Use unseen matched tasks before and after the course, plus a delayed transfer task. Report participant counts, baseline, misses, rubric changes and reviewer agreement. Small pilots diagnose problems and cannot establish hiring success.

**Release rule** · Fix incorrect technical statements, unauthorised simulated success, broken core paths, inaccessible essential controls and misleading diagrams before release. Record remaining defects and explicit owner decisions. Treat learner effectiveness, accessibility conformance and actual hiring outcomes as separate claims requiring their own evidence.
