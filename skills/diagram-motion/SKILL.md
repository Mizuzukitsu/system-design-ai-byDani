---
name: diagram-motion
description: Plan or review an interactive technical diagram, its motion and accessible equivalent for a lesson or practice case. Use for new scenes, changed event order and visual regressions.
---

# Match the diagram to the trace

1. Read [diagram guidance](../../DIAGRAM_GUIDELINES.md) and [motion guidance](../../ANIMATION_GUIDELINES.md). Choose object geometry for services, aligned strips for context, duration lanes for time and a matrix for paired outcomes.
2. Write stable IDs, start and end state, directed events, labels, units and changed values. Define the denied or incomplete path before animating success.
3. Draw the final static states in wide and narrow layouts. Check label bounds, icon meaning, reading order, direction, colour-independent cues and a matching transcript. Keep fixed objects in place.
4. Add one cancellable motion sequence. Tie commentary and counters to the same trace. Cancel it on navigation, branch changes or unmount. Implement a static equivalent.
5. Replay twice. Seek backwards during travel. Resume after pausing. Switch permission while a result is in flight. Compare settled DOM and accessible text with the original trace.

Return a scene-state table, viewport evidence, reduced-motion comparison and any collisions or discrepancies. Use [C04](../../fixtures/C04.json) as a contract example.

**Self-check** · A denied read with a packet entering the calendar is a blocking diagram error even if the answer text is correct.
