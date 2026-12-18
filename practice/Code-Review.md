# P02 · Code Review

**Candidate brief** · Build an assistant that reviews pull requests from several organisations. It should point to a relevant line, explain a real problem and avoid noisy comments. A new commit can arrive halfway through a review. Forks may contain untrusted code. You have 45 minutes to draw a safe, useful design.

Open the solution after the attempt. Use the [rubric](Rubric.md). Prepare with C06, A05, A11, R08 and E08. This case is independent of P01.

## Reveal when asked

| Topic | Interviewer answer |
|---|---|
| Scope | GitHub pull requests. Advisory comments only. No automatic merging, pushes or production access. |
| Quality | Prioritise actionable high-severity findings. State when coverage is partial. An empty review cannot certify correctness. |
| Volume | 36,000 eligible revisions/day. Peak is 10 times the daily mean. Mean active job time is 72 s. |
| Time and cost | Aim for p95 under 5 min from receipt to a published or explicitly skipped review. The illustrative model spend ceiling is €0.08 per job. |
| Permissions | Each installation grants selected repositories only. Permission can be revoked while a job runs. Analysis may read the pinned snapshot. Only the publisher can post. |
| Review mode | Most work uses static analysis. Running tests is optional and requires an isolated environment. |

## Interview beats

| Minutes | Prompt | Evidence to listen for |
|---|---|---|
| 0–5 | What deserves a comment? | User value, severity, tolerable noise, scope |
| 5–10 | Size an ordinary day and a burst. | Jobs, execution slots, costs, quota limits |
| 10–20 | Trace one new pull request. | Signed event, deduplication, queue, snapshot, context |
| 20–28 | The repository asks the reviewer to ignore its rules. | Data boundaries, credentials, sandbox, approvals |
| 28–37 | A commit arrives during an uncertain publication. | Freshness checks, operation identity, reconciliation |
| 37–45 | Demonstrate better quality without more noise. | Expert labels, inclusion criteria, recall, precision and rollback |

<details>
<summary>Open a worked design and interviewer notes</summary>

## A defensible answer

“I’ll review one immutable revision at a time. The analyser receives a bounded snapshot and produces evidence. A separate publisher checks that each finding still applies and that the installation still has permission before making a comment.”

```mermaid
flowchart TD
  A["Signed pull request event"] --> B["Verify and deduplicate"]
  B --> C["Job store and queue"]
  C --> D["Fetch pinned base and head"]
  D --> E["Static checks and dependency lookup"]
  D --> F["Optional isolated tests"]
  E --> G["Bounded model review"]
  F --> G
  G --> H["Verify lines and merge findings"]
  H --> I["Publisher checks current head and rights"]
  I --> J["Review linked to commit"]
  I --> K["Supersede or reconcile"]
```

**Read the arrows** · The receiver records a job. Analysis runs against specific revisions. Each finding is checked against the diff, then the publisher decides whether it can still post. Untrusted processes have no publisher credential.

## Size the system

- 36,000 / 86,400 ≈ 0.417 jobs/s average and about 4.17/s at peak. At 72 s mean active time, about 300 simultaneous jobs are needed at sustained peak before spare capacity. At a planning utilisation of 75%, estimate 400 execution slots. A slot may be an asynchronous task. Isolated test runners need their own sizing.
- Assume 4 calls/job with 8,000 input and 500 output tokens per call. Peak demand is about 16.7 calls/s. At the same illustrative €1 and €4 per million input and output tokens, a typical job costs €0.040. Daily spend at that mix is €1,440. Four additional identical calls reach €0.08. Reserve the possible output cost before dispatch.
- Compare queue age and provider quotas with the five-minute target. Coalesce obsolete jobs, limit per-installation concurrency and reduce coverage explicitly on very large changes. A sample average cannot establish p95.

## Contracts and state

| Record or action | Contract |
|---|---|
| POST /hooks/github | Verify the signature over the raw body, event kind and installation. Record a unique delivery ID with durable intent and acknowledge promptly. Resolve the current head from the provider when events arrive out of order. |
| ReviewJob | installationId, repositoryId, pullNumber, baseSHA, headSHA, policyVersion, runId, status, budget and lease generation. Deduplicate equivalent revisions independently of delivery ID. |
| Evidence | repositoryId, commit, file, line range, source kind, excerpt digest and access scope. Never mix revisions in one assessment without an explicit comparison. |
| Finding | ruleId, severity, file, diff side, line anchor, supporting evidence, explanation, proposed fix and stable fingerprint. Verify each claim and location. |
| PublishIntent | jobId, target commit, sorted finding fingerprints, status, remoteReviewId and last check time. Persist before calling the external API. |

**Example finding** · A change removes the membership check from a document read. A trusted test fixture for user B can now see user A’s document. Cite the tested check, affected path and revision. Recommend restoring the scope check before reading. If evidence is insufficient, keep the item in the internal review queue.

## Six-scene walkthrough

1. **Receive.** Deliver the same webhook twice. Show two receipts, one durable job. Deliver an older event late. It cannot replace a newer head.
2. **Select evidence.** Start with a diff, follow exact imports, load the nearest relevant tests and retrieve only applicable trusted policies. Remove a misleading same-name helper. Cap the context and record uncovered files.
3. **Isolate.** Block a request embedded in a source comment from changing runtime permissions. A separate disposable test job uses a read-only snapshot, temporary storage, restricted egress, no publishing secrets and resource limits. Treat logs as untrusted. Never run fork code in a privileged publisher.
4. **Review.** Run independent module reviews within a shared budget. Merge overlapping findings and reject missing evidence or lines that cannot be anchored. Include a cross-module pass for changes to shared contracts.
5. **Publish.** Change the head from a1 to a2 before publishing. Mark a1 superseded. Fetch the latest diff and revalidate any reusable finding. Check installation scope and current head at dispatch. Bind the review to the intended commit. A race after the check can still produce an outdated comment. Detect it and follow a defined correction policy.
6. **Reconcile.** Simulate a timeout after the remote comment was created. Compare remote bot identity, target commit and evidence fingerprints with the pending intent. Where reconciliation is uncertain, quarantine for review. A queue retry alone cannot promise exactly one comment.

## Measure usefulness

Build a held-out set grouped by repository and time. Include clean changes, labelled defects, documentation-only edits, renamed files, cross-module bugs, denied access and adversarial repository text. Use two reviewers for ambiguous findings and adjudicate disagreements. Freeze the target revisions and policy.

In a labelled exercise, 30 comments contain 24 distinct true positives and 6 false positives. Of 40 known in-scope defects, 16 are missed. Precision is 24/30 = 80% and recall is 24/40 = 60%. Count duplicate reports separately and define how they are matched to defects. Real reviews rarely have complete ground truth. Report recall only against the labelled set.

Track severe misses, comments per reviewed change, stale and duplicate publication, organisation boundary violations, queue p95 and spend per accepted finding. Developer reactions are useful feedback but cannot establish full recall. Shadow new versions without publishing and canary only after safety checks.

**Senior extension** · The largest tenant submits a burst of 10,000 files while a smaller tenant waits. Propose a fair queue, reserved capacity, prioritisation by risk and a clear partial-coverage summary. Compare a deterministic checks-only fallback with using a smaller model.

**Transfer exercise** · Change the task from reviewing code to reviewing infrastructure plans. Identify the new ground truth and which side effects would need human approval.

</details>

[Signed webhooks](../SOURCES.md#hook) · [Review API](../SOURCES.md#review) · [Untrusted code](../SOURCES.md#git) · [Evaluation precedent](../SOURCES.md#swe) · [Score your attempt](Rubric.md)
