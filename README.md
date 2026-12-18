# AI Systems · Course build package

**For a coding agent building an interactive AI system design course**

Approved scope · 18 December 2026  
46 guided lessons · 2 mock interviews · 5 project skills · 1 working interactive example

## Run the Lesson 01 implementation

The app now implements **L01 · What does a model learn?**, with the supplied C04 fixture integrated as the shared-shell verification lesson. The remaining lessons and practice cases are explicitly labelled source briefs, not completed interactive lessons.

Use Node.js 22.18 or newer:

```sh
npm ci
npm run dev -- --port 5173
```

For the production preview:

```sh
npm run build
npm run preview -- --port 4173 --strictPort
```

Open `http://127.0.0.1:4173/#/learn/L01/predict`. Saved-profile comparison: `#/learn/L01/profile?variant=saved`. No model account, credentials or backend is required.

`npm test` checks progress boundaries. The documentation checker also validates the L01 fixture and profile-isolation invariants. Browser results and screenshots are in [the milestone evidence](2026-12-18-lesson-01.md).

The build derives navigation from the curriculum and extracts the licensed local font from the original study. Generated `public/`, `dist/` and `src/catalogue.json` are not committed.

## Start here

Open [the lesson study](AI-Systems-Lesson-Study.html) in a browser. It works offline. It opens at the access decision so you can switch between allowing and denying a calendar read. Select **Lesson** to start from the question. Use the course folders to inspect every unit, or search for a concept. The other units are lesson briefs. The reference links need internet access.

For the build, give the coding agent this entire directory and point it to [AGENTS.md](AGENTS.md). If an existing repository already has agent instructions, keep its existing file and reference these instructions from a project documentation directory.

## Suggested first message to the implementation agent

> Read AGENTS.md in this course package, then inspect the repository. Build the C04 example end to end using the supplied fixture. Match the reference’s visual proportions and create original isometric SVG objects. Demonstrate both permission paths, a narrow screen, keyboard access, reduced motion and replay without duplicate actions. Compare the result against the acceptance criteria. Fix the shared components before expanding to all units in curriculum order. Keep the final course entry at L01. Report implementation evidence and unresolved issues at each milestone.

## What to open

| Purpose | Starting point |
|---|---|
| Audience, routes and course behaviour | [Product](PRODUCT.md) |
| Full sequence and entry by experience | [Curriculum](CURRICULUM.md) |
| Terminology and writing quality | [Glossary](GLOSSARY.md) · [Teaching standard](CONTENT_GUIDELINES.md) |
| Appearance and motion | [Design system](DESIGN_SYSTEM.md) · [Diagrams](DIAGRAM_GUIDELINES.md) · [Animation](ANIMATION_GUIDELINES.md) |
| Cases with worked solutions | [Personal Assistant](practice/Personal-Assistant.md) · [Code Review](practice/Code-Review.md) · [Rubric](practice/Rubric.md) |
| Agent skills and outside guidance | [Skills review](skills/README.md) |
| Machine-readable example | [Lesson schema](fixtures/lesson.schema.json) · [C04 fixture](fixtures/C04.json) |
| Build and test | [Implementation plan](IMPLEMENTATION_PLAN.md) · [Acceptance criteria](ACCEPTANCE_CRITERIA.md) |
| Evidence and limitations | [Source register](SOURCES.md) · [Documentation audit](AUDIT.md) |

## Reproduce the checks

Use Python 3 with PyYAML and jsonschema for the documentation checker. The second command also requires Python Playwright and a Chromium installation. Set CHROMIUM_PATH to the browser executable if necessary. Run from the package root.

```sh
python3 checks/verify.py
python3 checks/study_browser.py
```

These checks inspect local files and run the standalone study. Keep a separate suite for the site that the agent builds. The project includes original teaching content and vectors, a Latin JetBrains Mono font subset with its licence in the example, and links to public references. The example uses simulated actions and does not call a live calendar or model.
