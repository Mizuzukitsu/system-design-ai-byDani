# P01 · Personal Assistant

**Candidate brief** · Design an assistant that works in a mobile app and a messaging channel. A user asks, “Find half an hour with Jo tomorrow afternoon.” The answer streams into the app. Before it finishes the user changes the day. The assistant must book the right meeting only after approval. Draw the request, event and action paths. Explain what happens if the worker crashes.

Try this in 45 minutes. Keep the solution closed while you draw. Use the same [rubric](Rubric.md) in both cases. Prepare with A09, A12, R07 and E08.

## Reveal when the candidate asks

| Question | Interviewer answer |
|---|---|
| Identity | Accounts are explicitly linked. A phone number alone cannot establish access. Both channels see one ordered conversation. |
| Scope | One organiser and a known contact with shared free/busy access. One calendar provider. The app streams. The other channel accepts final messages only. |
| Time | Store the selected instant and IANA time zone. Clarify ambiguity around local date changes or time changes. |
| Workload | 60,000 daily users, 12 user messages each, 12 times mean at peak. One run per message for sizing. |
| Targets | At peak p95 acknowledgement within 250 ms and p95 first meaningful update within 2 s. Measure final action time separately from human waiting. |
| Action | The provider accepts a stable client-assigned event ID and allows lookup. An error after a write can be ambiguous. |
| Privacy | Users may read only their own linked conversations and authorised calendar information. Keep personal content out of default logs. |

## Interview beats

| Minutes | Prompt | Evidence to listen for |
|---|---|---|
| 0–5 | What could “tomorrow” or “Jo” mean? | Identity, scope, user time zone, consent, ambiguity |
| 5–10 | How many requests and model calls? | Units, peak factor, assumptions about tool use |
| 10–20 | Trace the first question. | API, durable order, isolation, two model turns and a read |
| 20–30 | Change the day after a proposal is shown. | Version, cancel, late events, invalidated approval |
| 30–38 | The provider saved an event but the response vanished. | Intent record, same operation ID, reconcile before retry |
| 38–45 | What must pass before launch? | Safety gates, task outcomes, tail latency, cost and rollback |

<details>
<summary>Open a worked design and interviewer notes</summary>

## A defensible answer

“I’ll make the conversation service responsible for ordering and the action service responsible for calendar writes. A model can propose a time. The server checks availability, the user confirms an exact invitation, and the action service verifies that the approval still matches the latest plan.”

Start with a modular backend, a database and a durable worker queue. The labels below describe responsibilities. Separate deployments are justified by measured scale or trust boundaries. A Go gateway and a Python worker are one possible pairing.

```mermaid
flowchart TD
  A["App or message adapter"] --> B["Gateway and identity"]
  B --> C["Conversation store and outbox"]
  C --> D["Run worker"]
  D --> E["Model"]
  E --> D
  D --> F["Tool policy and calendar adapter"]
  F --> G["Calendar provider"]
  F --> C
  D --> C
  C --> H["Event replay and channel delivery"]
  H --> A
  B --> I["Approve current plan"]
  I --> F
```

**Read the arrows** · The gateway links the actor and accepts a command. An outbox is a database table of messages saved with the business change and delivered later. A worker builds a scoped model request, checks a proposed read and supplies the returned slots. It saves events for replay. Only a separate, valid approval permits the write path.

## Estimate the load

- 60,000 × 12 = 720,000 messages/day. Divide by 86,400 s/day for 8.33/s average, then multiply by 12 for 100/s peak.
- Assume 4 s mean active execution excluding time waiting for a user. At a sustained peak, about 400 runs are active. A 6 s mean raises that to 600. Measure connection lifetime separately.
- Two model calls/run gives 200 calls/s. At 1,200 input and 150 output tokens per call, plan for 240,000 input and 30,000 output tokens/s. If 25% of runs need one extra model call, calls/s become 225.
- At illustrative rates of €1 per million input and €4 per million output, the two-call baseline costs €0.0036/run or €2,592/day at the stated daily volume. Add tools, storage, retries and hosting separately. Real rates and token distributions must be measured.

## Contracts to draw

| Operation | Minimum contract |
|---|---|
| POST /conversations/{id}/messages | Authenticate, check membership and accept clientMessageId, text, baseRevision and local time zone. Return messageId, runId and revision. A repeated key with different content conflicts. |
| GET /conversations/{id}/events | Authorised one-way SSE stream. Each event carries cursor, runId, revision, kind and payload. Resume with Last-Event-ID. If expired, send a snapshot and high-water cursor. |
| POST /runs/{id}/cancel | Idempotently request cancellation. Persist status and fence the revision. Report any action that may already have committed. |
| POST /plans/{id}/decisions | Accept decisionId, version and approve or decline. Bind identity from the verified session. Retrieve the exact saved action, scope, expiry and digest on the server. |
| Gateway to worker | StartRun carries runId, tenant-bound identity reference, conversationId, revision, deadline and budgets. AppendEvent carries runId, sequence, revision and a typed event. Reject stale or duplicate appends. |

Use an internal authenticated channel. Never accept tenant authority from the language model. Deduplicate incoming channel webhooks by provider delivery ID. Use a pending event table or equivalent transactional mechanism to avoid losing the job after acknowledging the input.

**Data to persist** · Conversation membership and active revision. Messages unique by conversation and client ID. Events unique by run and sequence with a separate conversation cursor. A plan with a version, exact attendees, start, end and time zone. Approval with actor, digest, expiry and consumed state. Action with stable operation ID, provider event ID, status and reconciliation history. Include tenant in keys and authorisation checks.

## Six-scene walkthrough

1. **Ask.** Show the message adapter and app converging on one authorised conversation. Display one message ID and revision 8.
2. **Read.** Show an authorised free/busy query, its result and a proposed slot. The calendar write count stays zero. Answer a policy question through permission-filtered retrieval only if needed.
3. **Correct.** Create revision 9. Mark the previous proposal obsolete and request cancellation. Deliver a late revision-8 token. The live answer stays on revision 9.
4. **Approve.** Show the exact invite and provider effects. Try stale approval, then current approval. Claim the decision and record durable intent in one transaction. Recheck rights and availability before dispatch. Free/busy reads alone cannot prevent races with another writer. Use a provider reservation or conditional write if supported, otherwise report conflicts.
5. **Recover.** Drop the provider response after commit. Mark the action uncertain. Query by the same event identity and compare the intended payload. On a match, confirm it. If absence is inconclusive, reconcile with bounded delay and escalate. A second click must never invent a new operation.
6. **Reconnect.** Resume from the saved cursor, deduplicate events and send one final message to the other channel. If a correction races with an already committed write, show the existing event and request approval for a change.

## Trade-offs and evaluation

SSE plus command requests supports a one-way stream and independent corrections. Bidirectional audio or rapid client events may justify WebSockets. Either transport needs durable identifiers, cancellation and reconnection rules. Keep conversation history separate from the model window. Include the current plan and pending action state even after compaction.

Test ambiguous contacts, account unlinking, daylight-saving changes, corrections, denied reads, retries, expired permissions and replayed approvals. Grade exact final calendar state, wrong-recipient count, duplicate count, cross-user exposure, legitimate refusal rate, p95 delivery time and spend per verified booking. In these exercises a single confirmed forbidden write blocks rollout.

**Senior extension** · The provider no longer supports a stable external ID. A local uniqueness constraint cannot determine whether a remote write succeeded. Explain the reduced guarantee, use a trustworthy reconciliation channel where available and expose unresolved status to a human. Do not promise exactly-once delivery.

**Transfer exercise** · Change the task to sending a document to a team. Explain which checks remain, which rights must be revalidated and what a sent message cannot undo.

</details>

[Streaming contract](../SOURCES.md#sse) · [Calendar event IDs](../SOURCES.md#cal) · [Action controls](../SOURCES.md#auth) · [Durable state](../SOURCES.md#checkpoint) · [Next case](Code-Review.md)
