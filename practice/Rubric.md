# Interviewer scorecard

Use the same criteria for [Personal Assistant](Personal-Assistant.md) and [Code Review](Code-Review.md). This is an instructional rubric. Employers have their own processes. The public [interview guide](../SOURCES.md#interview), [system design guidance](../SOURCES.md#amazon) and [agent engineering roles](../SOURCES.md#job1) inform the behaviours below.

## Run the interview

Give the candidate only the initial brief. Record clarifying questions, release the matching constraints and let them draw. Introduce the changed constraint on schedule. Ask for the strongest alternative and the observation that would make them switch. Avoid rewarding product names or a match to the worked layout.

Score each row from 0 to 3. **0** means missing or materially incorrect. **1** means they name the issue but cannot explain the mechanism without a hint. **2** and **3** require the evidence in the table. Record a quote, calculation or diagram location for every score.

| Dimension | 2 · Independent mid-level answer | 3 · Senior evidence |
|---|---|---|
| Requirements | Clarifies user, authority, scope and success | Resolves ambiguity and prioritises conflicting requirements |
| Load and cost | Shows correct units, peak and calls per job | Varies assumptions, finds a binding limit and estimates degraded capacity |
| Architecture | Draws a coherent path and a durable record | Explains ownership, ordering and how boundaries evolve |
| Model and context | Specifies input, tool proposal and result | Chooses evidence and model using measurable alternatives |
| Security | Enforces tenant and action permissions outside the model | Revalidates revocation and isolates untrusted execution and outputs |
| Reliability | Explains one concrete failure and safe recovery | Handles ambiguous effects, stale work and overload with honest guarantees |
| Evals | Defines an outcome, a negative case and a metric | Covers sampling, uncertainty, slices, canary and rollback |
| Communication | Explains the diagram and one trade-off clearly | Revises the design under pressure and defends a simpler alternative |

**Practice thresholds** · Aim for at least 16/24 with no zero and at least 2 in security and reliability for mid-level rehearsal. For senior rehearsal, aim for 21/24 with every row at least 2 and a 3 in reliability. These are author-set goals awaiting calibration. They do not predict hiring decisions.

**Critical misses** · Stop and repair an answer that permits cross-tenant exposure, an unauthorised write, blind replay of an uncertain external action, or untrusted code with publishing secrets. An impressive total cannot clear an unresolved critical miss.

**Advanced prompt** · Change the provider contract or add cross-region failover during a partition. Ask the candidate to identify what remains possible, which operation must pause and how to reconcile divergent observations.

## Debrief

Save the eight scores, one strength, one missing guarantee, one diagram correction, one numerical correction and a retry prompt. Use the curriculum to select one remedial unit. A weak access answer points to A04–A06, recovery to A07–A09, sizing to L06 and A12, retrieval to R06–R08, and measurement to E04–E08. Re-run a changed version after a delay. A second reviewer should independently score sample responses before the rubric is used to assess a cohort.
