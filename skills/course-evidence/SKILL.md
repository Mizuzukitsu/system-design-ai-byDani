---
name: course-evidence
description: Verify a technical statement, provider contract or numerical example before adding it to an AI systems lesson. Use when reviewing new content or updating a model, tool or protocol.
---

# Check one claim at a time

1. Find the lesson ID and identify the claim that could be false. Classify it as a definition, empirical result, API contract, worked example or design recommendation.
2. Open the linked primary source in [the register](../../SOURCES.md). For versioned APIs record version, audience, model family and relevant limitations. For research distinguish the tested setting from the learner’s application.
3. Try a counterexample. A prefix cache hit may still consume input positions. An approved read may still fail. A correct model response may describe a side effect that never occurred.
4. Recalculate examples from inputs with units. Test a boundary such as an empty result, expiry or a zero denominator. Label fictional rates and workloads clearly.
5. Update the learner wording, example, transcript, test and source reference together. Remove or qualify a claim when the evidence is narrower.

Return a small table with lesson, claim, supporting reference, limitation, counterexample and verdict. Flag unsupported safety guarantees as blocking.

**Self-check** · “Two turns means two tool executions” must fail against both branches of C04.
