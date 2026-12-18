# Skills and selection review

The project ships five standalone skills with YAML front matter following the [Agent Skills specification](../SOURCES.md#skills). An agent can read them directly from this folder. If the chosen tool supports project skill discovery, register each folder in its documented project location. Keep a single source of truth. No personal settings need to change.

| Local instruction | When to use it | Required evidence |
|---|---|---|
| [course-evidence](course-evidence/SKILL.md) | Before writing or changing a technical claim | Claim, source scope, version and correction test |
| [teach-concept](teach-concept/SKILL.md) | When turning a brief into a lesson | Prediction, worked trace, misconception and transfer |
| [diagram-motion](diagram-motion/SKILL.md) | Before building or revising a diagram | Scene states, timing, static equivalent and replay check |
| [interview-calibration](interview-calibration/SKILL.md) | When creating or marking practice | Prompt, changed constraint, defensible alternatives and scoring evidence |
| [course-review](course-review/SKILL.md) | At the end of a lesson or milestone | Reproducible findings, fixes, retest status and evidence |

## External references reviewed

These five are selected for specific tasks. A ranking of all public skills would require comparative trials. Publisher identity, actual instruction content, applicability and limits informed this selection. The linked upstream files remain separate. Use the local guidance if a dependency is unavailable.

| Public skill | Decision and fit | Limits and local check |
|---|---|---|
| [Anthropic frontend-design](../SOURCES.md#front) | Use for a visual critique of hierarchy, typography and visual consistency. | The brief already sets the visual direction. Reject suggestions that replace the reference style. Compare a real lesson with the reference at equal viewport sizes. |
| [Emil Kowalski emil-design-eng](../SOURCES.md#polish) | Use for pressed states, easing, interruption and restraint. | Interaction polish cannot validate an educational sequence. Match every motion to an event. Verify reduced motion separately. |
| [Vercel web-design-guidelines](../SOURCES.md#web) | Use for review of controls, focus, forms, layout and performance. The skill refers to supporting guidelines. | Check the [public guidelines](../SOURCES.md#vercel) and the bundled version in the selected upstream revision. Apply WCAG and manual keyboard tests separately. |
| [Anthropic webapp-testing](../SOURCES.md#browser) | Use its Playwright workflow for local interaction and screenshot checks. | Requires a running app and browser. Adapt to the repository’s test runner. A screenshot cannot verify learning or factual accuracy. |
| [Vercel React best practices](../SOURCES.md#react) | Conditional. Use to inspect unnecessary rerenders, waterfalls and bundle costs when React is already present. | Skip for other stacks. Measure the result with a recorded trace and the same workload. |

## Upstream review procedure

1. Confirm origin in [Anthropic’s repository](https://github.com/anthropics/skills), [Emil Kowalski’s repository](https://github.com/emilkowalski/skills) or [Vercel’s repository](https://github.com/vercel-labs/agent-skills). Public instructions were examined on 18 December 2026. A moving main branch can change.
2. Before importing an external skill, record the exact revision, relevant licence, required tools and supporting files. Inspect scripts, file access and network requirements. Use the least powerful local workflow that achieves the check.
3. Review changes before upgrading. No third-party skill code or installation is required by this package. The public skill entry points and publisher guidance were reviewed. External helper scripts and every historical release were outside that review.
4. The course-specific gaps are how to map a claim to evidence, teach a mechanism, keep an animated trace truthful and grade alternative architectures. The five included instructions cover these tasks. Test them with an implementation agent before describing them as field-validated.
