# Build the AI system design course

You are implementing a visual course for students and working engineers. Open [the reference](https://designed-to-scale.vercel.app/) and the [local lesson study](AI-Systems-Lesson-Study.html) before designing. The user wants the reference’s visual language and interaction model. Create original content, icons and vectors. Keep the hero of each lesson a diagram a learner can step through.

## Read in this order

1. [Product](PRODUCT.md) defines the audience and learner actions.
2. [Curriculum](CURRICULUM.md) gives the route order, dependencies and learning outcomes. Use the linked lesson files as the source for each teaching sequence.
3. [Design system](DESIGN_SYSTEM.md), [diagrams](DIAGRAM_GUIDELINES.md) and [motion](ANIMATION_GUIDELINES.md) specify presentation.
4. [Content rules](CONTENT_GUIDELINES.md), [practice](practice/Rubric.md) and [sources](SOURCES.md) define accuracy and assessment.
5. [Skills](skills/README.md), [implementation plan](IMPLEMENTATION_PLAN.md) and [acceptance tests](ACCEPTANCE_CRITERIA.md) define the work and evidence required.
6. Read [the documentation audit](AUDIT.md) to distinguish completed checks from the future website review.

## First implementation task

Inspect the existing repository, commands, dependencies and contribution rules. Preserve a working stack. On an empty project use TypeScript, semantic HTML, reusable components and SVG. React with Vite is a reasonable default. Keep lesson data independent of the renderer. Use the [example fixture](fixtures/C04.json) and [schema](fixtures/lesson.schema.json). Start the real course at L01. During implementation build C04 as the first fully testable lesson and compare it to the study. The standalone study deliberately opens at its decision step.

Before expanding the course, demonstrate one denial, one successful read, replay, keyboard navigation, a narrow layout, a dark layout, reduced motion and a check with a hidden answer. Save evidence. Fix visual or factual problems at component level before making more scenes.

## How to teach each lesson

- Open with one clear goal in plain language. Tell learners what they will be able to explain, predict or decide. Set up a concrete example and invite a prediction without giving away the answer.
- Follow the example through each stage. Explain what happens, how it works and why it happens now. Point to the change in the diagram and show how the result leads to the next step. When comparing two runs, identify what changed, what stayed fixed and why the outcome differs.
- Build on earlier concepts by using them in the current example. Briefly explain the relevant idea where it matters. Avoid lesson numbers, titles and reminders such as “as you learned earlier” in explanations, transcripts and notes. Keep prerequisite links available through navigation.
- Review the lesson from a first-time learner’s perspective. Can they state the goal after the opening and explain each change and its cause without reopening another lesson? Revise any step that leaves them guessing.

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
