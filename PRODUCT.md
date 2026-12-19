# Product brief

**Working title** · AI Systems. The first screen is an active lesson. A learner with ten minutes can understand one mechanism, change one assumption and leave with a question they can answer aloud. A longer session connects those mechanisms into a design under constraints.

## People and tasks

| Learner | First task | Success evidence |
|---|---|---|
| Student with basic programming knowledge | Follow one example with unfamiliar terms defined where they occur | Predict the next state and explain the result in their own words |
| Mid-level engineer | Trace data and control flow, size a workload and handle a failure | Draw a viable design and justify the main trade-off without prompts |
| Senior engineer | Reconcile conflicting requirements and revise a design after a failure | Describe limits, alternatives, operational evidence and a safe downgrade |

The focus is application and agent system design. Training a foundation model, deep GPU kernel engineering and company-specific question prediction are outside the core path. Introduce inference details when they affect a design decision. Write in simple English.

## Navigation and routes

- **Learn** opens the most recent valid step or L01 on first visit. Use /learn/{id}/{step} with stable step keys. A URL may carry a validated teaching variant. Refresh, back, forward and shared links restore the same scenario. Support direct loading on a static host using redirects or equivalent hash routes.
- **Left menu** lists LLM, Context Engineering, Agents & Harnesses, RAG, Evals and Practice examples. Show per-section progress and colour-coded folders. Expand the active unit and retain the learner’s place. Never disable later lessons.
- **Practice** groups short diagnosis, estimation and concept questions drawn from lesson checks, followed by Personal Assistant and Code Review. Each case supports a guided walkthrough and an optional timed attempt starting with a blank diagram. Offer a text outline for keyboard users. Include a pause and an untimed mode.
- **Blueprints** opens the two worked designs and a step-by-step evolution of each. Hide solutions during a mock interview unless the learner deliberately reveals them. Link every component back to the relevant lesson.
- **Cheatsheets** derives six quick references from course material. Include model terms, context budgeting, the tool execution checklist, retrieval diagnosis, evaluation formulas and the interview checklist. Each entry links to an example and its caveat.
- **Search** opens with a button or Ctrl/Command+K. Search titles, aliases, glossary and questions. Match “MCP”, “context window”, “time to first token”, “RAG” and “idempotency”. Make results keyboard accessible. Escape closes and restores focus. Offer a helpful empty state.

## Progress and feedback

Track last position, viewed steps, questions attempted and mastery separately. A visited lesson is in progress. Complete a lesson when its essential steps have been viewed and its check has been attempted. Record independent success only for a correct first choice before feedback on that problem. Keep helped attempts, reveals and self-scores distinct. Offer a fresh problem after help and on a later visit through Practice. Never infer mastery from elapsed time.

When a learner returns, offer the last incomplete lesson and one missed concept. Explain why a wrong choice is tempting and make the relevant scene replayable. Save only learner preferences and local progress under a versioned key. If browser storage is blocked, continue in memory and disclose that progress ends with the session. Confirm a requested reset before discarding records.

## Why these features belong together

The same calendar request goes from a model input to a safe action and a measured outcome. The same code change moves from symbol resolution to isolated review and verification. Learners see both examples again under time pressure. This gives them practice explaining a mechanism in a new setting.

Use the evidence in [research and public roles](SOURCES.md#interview-calibration). The hiring rubric and times are course design choices. The product cannot guarantee a hiring result.
