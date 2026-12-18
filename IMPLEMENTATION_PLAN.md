# Implementation plan

Deliver the course in small, working milestones. Open the checklist in [acceptance criteria](ACCEPTANCE_CRITERIA.md) and attach evidence as each milestone lands.

## 1. Establish the data and the shell

Inspect the existing app. If starting empty, prefer a static client with TypeScript, semantic HTML and SVG. React with Vite is a suggested choice. Avoid a dependency on an inference API or a database for a simulated course. Use client-side routing with a static-host fallback, local content files and browser progress storage.

Create a catalogue with stable IDs, section, order, title, outcome, prerequisites, source IDs, route and assessment type. Parse the [curriculum](CURRICULUM.md) once at build time or generate a checked manifest and make it the single runtime source for navigation. Validate the dependency graph before rendering. Keep author notes out of the learner bundle.

| Module | Responsibility | Contract |
|---|---|---|
| Catalogue and router | Load sections and resolve deep links | Valid route or recoverable missing unit with a link back |
| Course shell | Header, tree, stage, timeline, guide and objectives | Active ID, variant, step and progress selectors |
| Lesson reducer | Deterministic state transitions | Accept select, advance, back, change variant, replay, pause, answer and reset |
| Scene renderer | Draw the current state and execute optional motion | Read-only scene, local playback position, semantic event list and text alternative |
| Guide and assessment | Explain events, test predictions, offer follow-up | Render the same data fields as the stage. Reveal feedback only after a choice or explicit reveal. |
| Progress store | Version, restore, reset and recover | Record viewed steps, attempts, optional self-score, preferences and last valid route |
| Practice workspace | Timed or untimed prompts, drawing or outline, scorecard | Preserve attempt separately from the model solution. Keep progress local. |

**Exit** · At first visit L01 opens. All 48 catalogue records resolve to an identified source brief. During development, clearly identify unfinished routes. No unfinished routes may ship.

## 2. Prove a single complete lesson

Implement C04 from [the JSON fixture](fixtures/C04.json). Validate it with [the example schema](fixtures/lesson.schema.json). Start with a pure state transition. The current view is selected by lesson, variant and step. Resolve a semantic event to a visual route through stable actor IDs. Metrics count completed turns at each settled step. The motion clock cannot increment domain counters.

- Both branches share Ask and Propose. Changing the decision returns to Check and invalidates subsequent observations. Preserve the same question and call ID.
- Replay restarts visual time only. An expired animation callback has no authority to alter current state. Returning directly to Answer must produce the same result as stepping through.
- Keep the denial packet on the harness-to-model path and never draw it as data from the calendar.
- Supply the transcript, control labels, worked answer and senior follow-up from data. Test visual and keyboard parity.

**Exit** · Demonstrate all twelve branch states and the failure recovery checks. Compare at the reference viewport and on mobile. Check the first five acceptance groups.

## 3. Add the other representations

Build one example per distinctive layout before scaling production. Use L04 for distribution bars, C07 for budget arithmetic, A08 for uncertain effects, A10 for critical paths, R05 for ranking and E07 for paired outcomes. These expose layout and data issues that one service diagram cannot catch.

Extend the example schema with a discriminated payload for each scene family. For metrics that require decimal or signed values, use a number with explicit units and display rounding. Keep integer checks on counts. Put formulas in tested functions. Check for duplicate step IDs, unmatched event endpoints, missing feedback and stale references at build time. Never make a credential-bearing call from an exercise.

**Exit** · Each layout supports a changed input, reset, keyboard operation and a transcript. Recalculate all fixture examples before expansion.

## 4. Author the full course

Build in curriculum order, using [the local skills](skills/README.md) for each lesson. Each unit must teach the mechanism, exercise a choice, explain the consequence, reveal one failure mode and support an interview follow-up. Cross-link prerequisite definitions.

Maintain a glossary and an index of sources. Generate review questions from the checked units. Use curated short explanations in the cheatsheets. Keep the arithmetic functions shared between a lesson and its corresponding practice exercise. Source pages open with descriptive links and preserve the learner’s place.

**Exit** · All 46 guided lessons have complete start, changed and answer states. Run one continuous pass through every section as a new learner and one pass starting from deep links.

## 5. Build the two mock interviews

Separate candidate prompts, interviewer disclosures, optional hints and worked answers. Each attempt begins blank. Provide a locally saved text outline or editable diagram with add, connect, relabel, delete, undo and keyboard alternatives. Offer a visible timer that can be paused or disabled. Reveal the changed constraint on schedule or manually. An expired timer ends the timed segment without deleting work.

Use the same case data in Practice and Blueprints. Let the learner compare their diagram with the reference reasoning by responsibility. Support the eight-row rubric and a follow-up session. Label self-assessments. Never send diagrams or interview answers to a server by default.

**Exit** · Complete both cases without a mouse. Demonstrate a valid alternative design, a critical miss, a scored debrief and a repeat attempt with a different constraint.

## 6. Review and release

Run documentation checks from this package with Python 3, PyYAML and jsonschema installed, using `python3 checks/verify.py`. The checker reads local files only. It tests this documentation package. Add separate application tests for routing, playback, accessibility and performance.

Record renderer version, browser version, fonts and platform for visual comparisons. Review the same states at the same viewport and zoom. Store review evidence alongside the site. Document the release decision and known limitations. Launch only after the agreed site acceptance criteria have evidence. A learner trial and independent subject review are needed before describing the course as validated.
