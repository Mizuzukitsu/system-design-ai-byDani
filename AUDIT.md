# Documentation and example audit

**18 December 2026 · Scope approved by the requester**

**Disposition** · Ready for an implementation agent. This package specifies a course, including sequenced learning outcomes, working examples, independent checks, transfer questions and assessed mock interviews. The project includes one interactive reference lesson. The completed website, its accessibility conformance and its effect on learner performance require separate evidence.

## Coverage review

| Requested content | Location | Review result |
|---|---|---|
| Model, tokens, prediction, next token and sequence | L01–L05 | Covered with a frozen-weights example, toy vocabulary, causal mask, probabilities and stopping conditions |
| Inference, latency and model choice | L06–L07 | Added performance decomposition and a quality-constrained model decision |
| Context contents, prompts, messages, tool calls, turns and execution | C01–C04 | Separate proposal, permission, execution, observation and answer |
| Preloading, retrieval, dependency lookup, window management and caching | C05–C08 | Included the missing exception, pinned import, budget overflow and shared prefix examples |
| Compaction, summarisation, memory and handoffs | C09–C10 | Included correction, invalidation and ownership of unresolved work |
| Agent loop, harness, working context and MCP | A01–A03 | Includes fixed workflow alternative, state ownership and tool discovery |
| Boundaries, permissions, sandbox and human approval | A04–A06 | Separates identity, data access, execution limits and exact approval |
| Errors, stopping, recovery, streaming and cancellation | A07–A09 | Includes ambiguous effects and late events |
| Parallel tools, subagents, cost, latency, scale, verification and evals | A10–A13 | Includes dependency graph, capacity estimates and trace-to-eval exercise |
| RAG | R01–R08 | Covers ingestion through permissions, ranking, grounded answers and failure diagnosis |
| Evals | E01–E08 | Covers datasets, graders, metrics, consistency, paired changes and release safety |
| Personal Assistant and Code Review | P01–P02 | Includes prompts, staged constraints, diagrams, worked numbers, API or job contracts, failures and alternative designs |
| Visual and skill requirements | Design, diagram and animation guides, example, skills directory | Desktop reference inspected in light and dark themes. Five external skill entries reviewed and five original skills included. |

## Checks executed

| Check | Evidence | Result |
|---|---|---|
| Navigation and ordering | Documentation checker found 7, 10, 13, 8, 8 and 2 units in order. All prerequisites point backward. | Pass |
| Lesson structure | All 46 briefs have a problem, outcome, mechanism, scene, check, worked answer, interview transfer and references. Both cases have worked designs. | Pass |
| Internal references | Local Markdown targets and anchors resolved after packaging. | Pass |
| Evidence | 88 distinct source IDs. All 88 registered web destinations returned a readable page in the retrieval check. The interactive reference also needed a live browser. | Pass for availability at review time |
| Numerical fixtures | 27 independently computed expected values and the fused ranking were checked. | Pass for specified examples |
| Lesson contract | JSON Schema 2020-12 validation. Both variants have six states, matching call IDs, a single correct check answer and expected tool counts. | Pass |
| Skills | Names, folder consistency and YAML descriptions checked for five local skills. Third-party instructions were read for fit and constraints. | Pass for documentation and structure |
| Live study | Chromium 158, 1,363 × 936, 1,150 × 770, 1,024 × 768, 390 × 844 and 320 × 680. Checked both branches against fixture counts, feedback on three choices, keyboard stepping, replay, paused clock, theme, search, dialogs, reduced motion and page width. | Pass for tested paths |

Run [the documentation checker](checks/verify.py) and [the interactive study tests](checks/study_browser.py) to reproduce the local checks. The web retrieval check and visual inspection were separate review steps. An available link does not establish that every design recommendation has been independently validated.

## Findings and corrections

- At mobile width the theme control initially overlapped the Course trigger. The header now reserves a full first row for the title and theme. The navigation test passed at 320 and 390 px.
- Some message labels touched model and calendar objects in the first SVG layout. The secondary labels moved into reserved space. The six main states were rendered again and inspected. The denial branch omits the calendar route.
- The model proposal and the actual tool execution could easily be confused. Counters, call IDs and the denied branch now have a shared expected contract. The example quiz gives different feedback for confusing a proposal with a read and confusing two model turns with two reads.
- The course uses industry job descriptions to identify relevant work and interview guides to identify behaviours. The prompts and cut-offs are original. No public guide was treated as the private rubric of a target employer.
- The example intentionally uses a review toolbar, a searchable brief catalogue and one simulated lesson. Production header modes, saved progress, editable practice workspace, source updates and remaining animations are specified implementation work.

## What stronger validation would require

This was a documentation review and executable example test by the author. No independent engineer, instructor or learner cohort has certified the material. The five skills have not been compared in a performance benchmark. The website has not undergone visual regression, production telemetry, assistive-technology testing or a full WCAG assessment. The example has a separate mobile geometry chosen for this project. A pixel-perfect mobile match to the reference has not been measured.

1. **Independent subject review** · Ask a practitioner familiar with agent runtimes and one familiar with search and evaluation to inspect the relevant claims, negative paths and numerical assumptions. Record reviewer, version, corrections and unresolved disagreements.
2. **Formative pilot** · Recruit a small group from each intended audience. Ask them to predict a new tool trace, diagnose missing evidence and design a safe side effect. Record prerequisite gaps, hint use and time to a correct explanation. Rewrite recurring points of confusion.
3. **Transfer check** · Use matched unseen interview prompts before and after the course. Counterbalance which prompt comes first. Have two reviewers score anonymised attempts independently with the [same rubric](practice/Rubric.md). Record the distribution of score changes, critical misses and disagreements. Recheck with a changed problem after a delay.
4. **Release review** · Complete the [website tests](ACCEPTANCE_CRITERIA.md), document remaining limitations and repeat prior failed checks. Keep hiring outcomes separate from practice scores. Interview results also depend on experience, company and interview format.

The current evidence supports using these documents to build and evaluate a course. It cannot certify improved hiring outcomes or an industry-wide gold standard.
