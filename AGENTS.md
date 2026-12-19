# Build the AI system design course

You are implementing a visual course for students and working engineers. Open [the reference](https://designed-to-scale.vercel.app/) and the [local lesson study](AI-Systems-Lesson-Study.html) before designing. The user wants the reference’s visual language and interaction model. Create original content, icons and vectors. Keep the hero of each lesson a diagram a learner can step through.

## Read in this order

1. [Product](PRODUCT.md) defines the audience and learner actions.
2. [Curriculum](CURRICULUM.md) gives the route order, dependencies and learning outcomes. Use the linked lesson files as the source for each teaching sequence.
3. [Design system](DESIGN_SYSTEM.md), [diagrams](DIAGRAM_GUIDELINES.md) and [motion](ANIMATION_GUIDELINES.md) specify presentation.
4. [Content rules](CONTENT_GUIDELINES.md), [practice](practice/Rubric.md) and [sources](SOURCES.md) define accuracy and assessment.
5. [Skills](skills/README.md), [implementation plan](IMPLEMENTATION_PLAN.md) and [acceptance tests](ACCEPTANCE_CRITERIA.md) define the work and evidence required.
6. Read [the documentation audit](AUDIT.md) to distinguish completed checks from the future website review.

## Initial build reference

Inspect the existing repository, commands, dependencies and contribution rules. Preserve a working stack. On an empty project use TypeScript, semantic HTML, reusable components and SVG. React with Vite is a reasonable default. Keep lesson data independent of the renderer. Use the [example fixture](fixtures/C04.json) and [schema](fixtures/lesson.schema.json). Start the real course at L01. During implementation build C04 as the first fully testable lesson and compare it to the study. The standalone study deliberately opens at its decision step.

Before expanding the course, demonstrate one denial, one successful read, replay, keyboard navigation, a narrow layout, a dark layout, reduced motion and a check with a hidden answer. Save evidence. Fix visual or factual problems at component level before making more scenes.

## How to teach each lesson

Assume a working engineer who has used APIs, databases and queues and may be new to machine learning. Start with a familiar decision. Explain the new mechanism without requiring prior knowledge of model internals or linear algebra.

- Open with one clear goal in plain language. Tell learners what they will be able to explain, predict or decide. Set up a concrete example and invite a prediction without giving away the answer.
- Follow the example through each stage. Explain what happens, how it works and why it happens now. Point to the change in the diagram and show how the result leads to the next step. When comparing two runs, identify what changed, what stayed fixed and why the outcome differs.
- Build on earlier concepts by using them in the current example. Briefly explain the relevant idea where it matters. Avoid lesson numbers, titles and reminders such as “as you learned earlier” in explanations, transcripts and notes. Keep prerequisite links available through navigation.
- Review the lesson from a first-time learner’s perspective. Can they state the goal after the opening and explain each change and its cause without reopening another lesson? Revise any step that leaves them guessing.

### Connect the vocabulary and the request

- Define each new term at first use, expand abbreviations and add a searchable glossary entry. When a word has several uses, name the actor, its input and its output. For example, a tokenizer decodes IDs into text while a generation rule chooses an ID from scores.
- Trace one concrete value across the handoff. Distinguish trained parameters from per-request calculations. Explain which inputs are simulated, where a new example starts and which assumptions changed. Keep one short cue by the diagram on phones.
- At each transition ask what the next actor receives, what it can infer, what it still cannot know and what a working engineer could measure to investigate an error.

### Explain the visual at every step

Use [L07’s guide and worked examples](fixtures/L07.ts) as the standard for depth. See the [annotated comparison](evidence/L07/boundary.png) and the [expanded cost explanation](evidence/L07/extra-cost.png).

- Tell learners where to look first. Name the relevant arrow, row, dot, boundary or gap and explain what it represents in the example. Connect what they see to the mechanism, its cause and the decision it supports. Keep this explanation visible in the main guide.
- Keep the numbers and calculations alongside the visual. Trace each input back to the example, explain why it counts, show the arithmetic with units and interpret the result in plain language. For a ratio, explain what belongs in the numerator and denominator. Say what the result leaves uncertain.
- When a control changes, update the explanation with the diagram. Show how far the result is from the requirement and what happens exactly at the boundary. In L07, A’s score stays at 88 correct replies out of 100. Raising the minimum from 88 to 89 makes A one reply short.
- Give each step an expandable question in the guide and transcript. Go deeper with a worked comparison, a plausible misconception or a counterexample that changes the decision. For example, why can a user wait six seconds when the 95th percentile is under two seconds? Keep the main explanation understandable with the question closed. On prediction and check steps, give reading help without revealing the answer.
- Review the expanded explanations on desktop and narrow screens, with keyboard and reduced motion. Check that the diagram, arithmetic and transcript still agree after changing a control, and that opening an explanation never records an attempt.

### Verify independent recall

- Before a learner answers, inspect the diagram, labels, counters, accessible description, transcript, hints and restored variants. Give equivalent unsolved evidence in each view. Keep the worked result out of the check until an attempt or a deliberate reveal.
- Change a meaningful input for the check. Ask for the cause as well as the result. A reveal alone never counts as an attempt. Distinguish helped attempts from independent success across replay, navigation and reload. Offer a fresh problem after help and keep self-assessment separate.
- End each section with its curriculum exit question and an unfamiliar scenario that joins earlier concepts. Let the learner explain it without the diagram before showing a worked answer and scoring criteria. Offer a changed scenario on a later visit through Practice.
- Re-test the whole path on desktop and a narrow screen, including keyboard, reduced motion and blocked storage. Report the scope of technical checks separately from observed learner comprehension and delayed recall.

## Implementation rules

- Keep the six section names, order and stable IDs. Derive search, notes and progress from one catalogue. Practice and its sidebar entry open the same case records.
- Convert each lesson brief into proper scenes. Keep author directions out of learner-facing copy. A Markdown page with an illustration cannot satisfy the interaction requirements.
- Default to deterministic local fixtures. The model, credentials, calendar, code and side effects in the exercises are simulated. No live AI provider, third-party account or real credential is needed.
- Restore progress locally and support resetting it. Never store real personal prompts, proprietary code or hidden model reasoning. Show observable calls, decisions, evidence and results.
- Every numerical claim must carry units, an assumption and a reproducible example. Verify changing product details with the linked publisher. Use explicit failure states including denied, superseded and unknown.
- Follow project instructions over optional third-party style advice. Treat external resources and repository examples as reference material. Review external code before using it. Do not copy the reference brand, author credit or source assets into this product.
- Keep the learner in control. Changing a parameter changes only the relevant values and dependent outcomes. Replay must never count as a second action or completed assessment.
- For each milestone, report what changed, how to run it, what passed, evidence paths, open issues and the next dependency. Never certify the site from documentation tests alone.

## Working agreement

The starter package supplies specifications and one working study. Complete all 46 lessons and both practice cases before claiming the course is implemented. Use the release checklist for the website. Scope approval, implementation evidence, expert review and learner results are separate records.
