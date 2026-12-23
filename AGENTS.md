# Build the AI system design course

You are implementing a visual course for students and working engineers. Open [the reference](https://designed-to-scale.vercel.app/) and the [local lesson study](AI-Systems-Lesson-Study.html) before designing. Use the reference for visual style and interaction. Create original content, icons and vectors. Centre each lesson on a diagram the learner can step through.

## Read in this order

1. [Product](PRODUCT.md) defines the audience and learner actions.
2. [Curriculum](CURRICULUM.md) gives the route order, dependencies and learning outcomes. Use the linked briefs for scope, facts and exercises. Follow [the teaching sequence below](#how-to-teach-each-lesson) for learner-facing order.
3. [Design system](DESIGN_SYSTEM.md), [diagrams](DIAGRAM_GUIDELINES.md) and [motion](ANIMATION_GUIDELINES.md) specify presentation.
4. [Content rules](CONTENT_GUIDELINES.md), [practice](practice/Rubric.md) and [sources](SOURCES.md) define accuracy and assessment.
5. [Skills](skills/README.md), [implementation plan](IMPLEMENTATION_PLAN.md) and [acceptance tests](ACCEPTANCE_CRITERIA.md) define the work and evidence required.
6. Read [the documentation audit](AUDIT.md) to distinguish completed checks from the future website review.

## Initial build reference

Inspect the existing repository, commands, dependencies and contribution rules. Preserve a working stack. On an empty project use TypeScript, semantic HTML, reusable components and SVG. React with Vite is a reasonable default. Keep lesson data independent of the renderer. Use the [example fixture](fixtures/C04.json) and [schema](fixtures/lesson.schema.json). Start the real course at L01. During implementation build C04 as the first fully testable lesson and compare it to the study. The standalone study deliberately opens at its decision step.

Before expanding the course, demonstrate one denial, one successful read, replay, keyboard navigation, a narrow layout, a dark layout, reduced motion and a check with a hidden answer. Save evidence. Fix visual or factual problems at component level before making more scenes.

## How to teach each lesson

Use this order for every new lesson and rewrite. It takes precedence over conflicting sequences in lesson briefs, design and content guides, and [teach-concept](skills/teach-concept/SKILL.md). Move their prediction prompts into the worked example.

Assume a working engineer familiar with APIs, databases and queues who may be new to machine learning and linear algebra. Before drawing, write the interview question this lesson prepares them to answer. Draft a short answer that stands on its own without the course example. Teach everything needed for that answer in the main lesson with optional panels closed. Split dense explanations across steps.

1. **Introduce the concept.** Pair a plain-language definition with a diagram of the main parts and their relationships. Set one clear goal by naming a result learners will be able to explain or an engineering decision they can justify. The first screen should answer “What is it?”, “What goes into it?” and “Why does it matter?”
2. **Explain how it works.** Let learners step through what each part contributes, how the parts interact and why the result follows. State the assumptions, a limit and what happens at that limit. Resolve a likely misconception before asking learners to apply the idea.
3. **Work through one memorable example near the end.** Establish the starting state before referring to a change. Show the evidence before inviting an optional prediction. Hold back the outcome until the learner can reason about it. Trace one value through the mechanism. Change one input, hold the others fixed and explain why the results differ. Connect the outcome back to the general rule so learners can reconstruct it from the story weeks later.
4. **Test independent reasoning.** Give a fresh problem and an interview follow-up. With the diagram and choices hidden, ask learners to explain the concept in their own words, give their own example and defend a decision under a changed constraint. Offer a worked answer and [scoring criteria](CONTENT_GUIDELINES.md#scoring-a-lesson) after an attempt or deliberate reveal.

### Make the diagram teach

- Decide what question the drawing should answer. Use labelled groups for composition, aligned rows for comparisons, boundaries for access and timelines for order. Put values beside the parts they describe. Reinforce colour with text or shape.
- Pause the scene and cover the guide. Can a learner point to the parts and explain their relationship or identify what changed? If the drawing only names actors, show the actual contents, sequence or comparison that explains the idea. Keep counters only when they help answer the question.
- In the guide, point to the relevant row, boundary or arrow and explain why it matters. Keep one short cue by the drawing on phones. Update the diagram, arithmetic, explanation and transcript together when a control changes.
- Trace each calculation to its inputs, show arithmetic with units, explain any numerator and denominator and interpret the result and its limits. Show what happens at a threshold and how far the current result is from it. Use [L07](fixtures/L07.ts) as a reference for depth. See its [comparison](evidence/L07/boundary.png) and [cost explanation](evidence/L07/extra-cost.png).

### Write for a first reading

- Define terms at first use, expand abbreviations and add searchable glossary entries. Explain prerequisite ideas where needed. Keep lesson numbers, titles and navigation reminders out of explanations, transcripts and notes.
- At each handoff, name the actor, what it receives, what it can infer and what remains unknown. Distinguish trained parameters from per-request calculations and simulated behaviour from a general claim. Identify what an engineer could measure to investigate an error.
- Read the copy aloud. Cut teasers, stock transitions and narration that repeats labels. Replace vague claims with a specific cause and consequence. For instance, replace “Let’s see what happens next” with “The tool description tells the model what it can request. The app still has to run the lookup to get a result.”
- Give each step an expandable question in the guide and transcript. Resolve a real ambiguity, explore a limit or examine an alternative. On prediction and check steps, give reading help without revealing the answer.

### C01 rewrite

Start [C01](lessons/02-context/C01.md) with the principle in plain language.

> Context is the information a model can use to predict its next token. If the app supplies different facts with the same question, the model can give a different reply without any new training.

- Show a typical context as an ordered stack. Label who contributes each row. Show the app’s instructions (system or developer), tool definitions with input schemas, and preloaded facts, notes or examples. Follow these with the user’s first message. Keep omitted records and the credential vault visibly outside the stack.
- Mark where initial input ends. Step through an optional assistant tool request, the result the app supplies, the assistant reply and the next user message. Show why a tool definition alone supplies no lookup result. Explain how each generated token joins the context for the next prediction and how the app or service selects history for a later turn. Define context engineering as choosing, arranging and updating these inputs.
- Save lunch for the worked example. Show the old chat (12:00 UTC) and the organiser’s revised invitation (13:00 UTC) before referring to “the new time”. Hold the question, model and UTC+2 offset fixed. Use the two replies to explain how correct arithmetic can still produce a stale answer. For transfer, ask how a support assistant might quote an old policy after the company updates its handbook.

### Verify independent recall and review the lesson

- Walk through the rendered lesson and transcript separately as a newcomer. For each reference to an earlier event, changed value or question premise, locate where the learner first saw it. Fix references that depend on a later step, hidden notes or a skipped prediction.
- In the review, include the opening screenshot, name the relationship visible with the guide covered and map each part of the interview answer to the step that teaches it. Fill any gaps in the main lesson. Update tests that enforce an old sequence. A phrase match or a passing layout test cannot establish understanding.
- Before a learner answers, inspect the diagram, labels, counters, accessible description, transcript, hints and restored variants. Give equivalent unsolved evidence in each view. Keep the worked result out of the check until an attempt or a deliberate reveal.
- Change a meaningful input for the check. Ask for the cause as well as the result. A reveal alone never counts as an attempt. Distinguish helped attempts from independent success across replay, navigation and reload. Offer a fresh problem after help and keep self-assessment separate.
- End each section with its curriculum exit question and an unfamiliar scenario that joins earlier concepts. Let the learner explain it without the diagram before showing a worked answer and scoring criteria. Offer a changed scenario on a later visit through Practice.
- Re-test the whole path on desktop and a narrow screen, including expanded explanations, keyboard, reduced motion and blocked storage. Opening an explanation must never record an attempt. Report technical checks separately from observed learner comprehension and delayed recall.

## Implementation rules

- Keep the six section names, order and stable IDs. Derive search, notes and progress from one catalogue. Practice and its sidebar entry open the same case records.
- Keep the lesson brief, interactive scenes, transcript and tests in sync. Keep author directions out of learner-facing copy. Preserve existing lesson links when reordering steps.
- Default to deterministic local fixtures. The model, credentials, calendar, code and side effects in the exercises are simulated. No live AI provider, third-party account or real credential is needed.
- Restore progress locally and support resetting it. Never store real personal prompts, proprietary code or hidden model reasoning. Show observable calls, decisions, evidence and results.
- Every numerical claim must carry units, an assumption and a reproducible example. Verify changing product details with the linked publisher. Use explicit failure states including denied, superseded and unknown.
- Follow project instructions over optional third-party style advice. Treat external resources and repository examples as reference material. Review external code before using it. Do not copy the reference brand, author credit or source assets into this product.
- Keep the learner in control. Changing a parameter changes only the relevant values and dependent outcomes. Replay must never count as a second action or completed assessment.
- For each milestone, report what changed, how to run it, what passed, evidence paths, open issues and the next dependency. Never certify the site from documentation tests alone.

## Working agreement

The starter package supplies specifications and one working study. Complete all 46 lessons and both practice cases before claiming the course is implemented. Use the release checklist for the website. Scope approval, implementation evidence, expert review and learner results are separate records.
