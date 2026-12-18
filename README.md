# AI Systems · Course build package

**For a coding agent building an interactive AI system design course**

Approved scope · 18 December 2026  
46 guided lessons · 2 mock interviews · 5 project skills · 1 working interactive example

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
