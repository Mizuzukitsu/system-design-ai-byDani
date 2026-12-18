# Design system and reference measurements

## What to match

Inspect [Designed to Scale](https://designed-to-scale.vercel.app/#/request-lifecycle/5) at lesson steps 1 and 5, then [Practice](https://designed-to-scale.vercel.app/#/practice). The desktop reference was inspected on 18 December 2026 at 1,363 × 936 CSS viewport pixels. It uses a compact warm workspace, a fixed-feeling top strip, folder navigation, a central sheet with a large interactive stage and a separate reading rail. The stage shows original-looking isometric objects above a soft diamond grid. Compare with the [local example](AI-Systems-Lesson-Study.html).

The reference dimensions below are observed bounding boxes at that viewport. Type values are computed styles before page scaling. These use different coordinate frames. Tune the layout against the rendered proportions. Keep text readable at browser zoom. Never scale the whole document with CSS zoom to hit the measurements.

| Region | Approximate reference position and size | Required contents |
|---|---|---|
| Header | x 0, y 0, 1,363 × 44 | Original mark, product title, Learn, Practice, Blueprints, Cheatsheets, course search and theme |
| Navigation | First 243 px including outer gap | Folder tree, small count labels, clear active state and bottom progress |
| Lesson sheet | x 243, y 54, 814 × 871 | Breadcrumb, title, time, depth, step count and one-sentence purpose |
| Diagram stage | x 257, y 145, 786 × 668 | Metric chips top left, Replay and Pause top right, diagram with breathing room, legend bottom left |
| Timeline | x 257, y 823, 786 × 88 | Connected numbered circles and short action labels |
| Guide | x 1,068, y 54, 284 × 698 | Step count, phase chip, explanation, callout, changed values and controls |
| Objectives | x 1,068, y 763, 284 × 161 | Three to five observable learning goals |

Keep the desktop centre about 60% of the viewport, with the navigation and guide sharing the remaining width. Use a 10–14 px gutter and 12–16 px panel padding. For comparable content at this reference size, target each column boundary within 24 px and stage height within 8% of the reference. These are project tolerances. Readability and reflow take precedence.

## Visual tokens

| Role | Light | Dark |
|---|---|---|
| Page | #F4EBE0 | #0B0C11 |
| Sheet | #F9F2E8 | #111318 |
| Stage | #FAF3E9 | #0E1015 |
| Guide | #F7EFE4 | #101116 |
| Timeline | #F8F0E6 | #121419 |
| Heading and control ink | #1D1B18 | #F2F3F5 |
| Reading ink | #34302B | #D3D6DC |
| Decorative border | #DDD3C5 | #23262D |
| Primary fill | #CFE3B2 | #1A3320 |
| Primary outline | #1D1B18 | #62D26F |

Use a pale lilac callout (#EBE3F1) for the key insight. Use a pale amber or pink treatment for a constraint, blue for a mechanism and green for verified success. Choose appropriate deep fills in dark mode. Include an icon and text for every status. Keep low-contrast borders decorative. Essential controls and focus indicators need independent contrast.

Use JetBrains Mono with a local monospace fallback. The reference headline uses 30 px, weight 800 and a 1.12 line height. Step titles use 19 px, weight 800 and a 1.25 line height. Guide text is approximately 13 px with generous leading. Start production at 14 px with 1.6 line height and offer a larger reading setting. Keep functional labels at least 12 px and mobile reading text at least 16 px. Load the font locally and preserve its licence. The study embeds the Latin variable font with its OFL notice.

Use a 14 px radius for the sheet, 12 px for cards, 8 px for buttons and pill ends for compact tags. Use a restrained brown-tinted shadow and an inset highlight. The active button has a thin dark border and a hard 1.5 × 2.5 px offset shadow. Give it a pressed state. Avoid oversized hero sections, promotional gradients, floating chat widgets and decorative particles.

## Responsive behaviour proposed for this course

- At 1,200 px and wider, keep three columns while they fit. In a short viewport permit scrolling and keep navigation reachable. Never clip long guide text.
- From 800 to 1,199 px, make the course tree a labelled drawer and give the stage remaining width beside the guide. Collapse the guide below the stage if the central drawing would become illegible.
- Below 800 px, stack the header, diagram, labelled controls, explanation and objectives. Use a compact timeline with the current step name. Provide a persistent, non-obscuring step control when the diagram scrolls away. Recompose nodes into portrait geometry and provide a text view.
- At 320 px and at 400% desktop zoom, keep every control reachable without page-level horizontal scrolling. For a necessary two-dimensional diagram allow explicit zoom and a fitted overview. Supply a linear equivalent. Close drawers on Escape and return focus.

## Interaction surfaces

A standard lesson opens directly to the problem. Keep the key explanation beside the changing object. Reveal optional depth in a disclosure or reading panel with a return link. Practice uses a three-column grid of compact bordered cases at desktop, two at medium width and one on narrow screens. Show the problem, topic, difficulty and time. The blank attempt and worked solution must look visibly different.

The standalone study tests the lesson view and uses review-specific toolbar actions. Production uses the navigation above. Its proposed mobile layout still needs testing with learners. Use [accessibility and testing references](SOURCES.md#visual-design-and-browser-checks) and [acceptance criteria](ACCEPTANCE_CRITERIA.md).
