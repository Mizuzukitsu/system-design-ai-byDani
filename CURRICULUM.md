# Curriculum for AI system design

The menu order is the recommended path. The prerequisite column lists the direct dependencies for a learner who skips ahead. A short in-place definition handles an incidental term. The detailed lesson owns the full explanation.

## How to enter

- **Student** · Start at L01. Use the guided steps, answer before revealing explanations and return to one earlier prompt at the beginning of each section.
- **Working engineer** · Try the five exit questions below without notes. Start at the earliest miss, following its prerequisite links. Do both cases.
- **Senior rehearsal** · Begin with a blank whiteboard and P01 or P02. Use the rubric to identify gaps. Repeat with a changed constraint and a different interviewer. The course never locks a lesson behind progress.

A suggested session contains two short lessons and a five-minute recall exercise. These are pacing choices. Show a time estimate only after trying the lesson with learners.

## Section exit questions

| After | Explain without notes | What a complete answer includes |
|---|---|---|
| LLM | Why can shorter input improve time to first token without shortening the generated answer? | Prefill, decoding, queueing and separate measurements |
| Context Engineering | Sketch one read across two model turns. What changes if a permission is withdrawn? | Call ID, approved execution or denial, bounded result and unchanged access authority |
| Agents & Harnesses | The worker died after a write. How do you resume? | Durable intent, same operation identity, provider evidence and an unknown state |
| RAG | The right document exists but an answer is wrong. Where do you start? | Current access and version, indexing, candidates, final evidence, claim support |
| Evals | When should a higher-scoring release be stopped? | Paired failures, uncertainty, quality by slice, hard safety and latency limits |

## Navigation


### 01. LLM

Start with one prediction. By the end, explain why a fast response can still be wrong or too expensive.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [L01 · What does a model learn?](lessons/01-llm/L01.md) | Entry | Explain learned weights, training and inference using two different prompts and one unchanged model. |
| [L02 · Words, tokens and IDs](lessons/01-llm/L02.md) | L01 | Trace one short string through a tokenizer and back. Predict how model choice affects length. |
| [L03 · How context changes meaning](lessons/01-llm/L03.md) | L02 | Connect token embeddings, position and causal attention to a word with two meanings. |
| [L04 · Predicting the next token](lessons/01-llm/L04.md) | L03 | Turn scores into probabilities. Compare greedy decoding and sampling on one distribution. |
| [L05 · From tokens to a reply](lessons/01-llm/L05.md) | L04 | Unroll three predictions. Distinguish an end token, a length limit and an interrupted stream. |
| [L06 · Where the time goes](lessons/01-llm/L06.md) | L05 | Separate processing the prompt from generating tokens. Explain KV memory, first-token delay and throughput. |
| [L07 · Choosing a model](lessons/01-llm/L07.md) | L06 | Compare two candidates against a measured quality floor, latency budget and cost per useful answer. |

### 02. Context Engineering

A model predicts the next token using what it learned during training and the information available now. That information is its context. The same question can have a different answer when the app supplies different evidence. Learn to choose and label the inputs, fetch missing facts with permission and preserve the right details as conversations grow.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [C01 · How context shapes a reply](lessons/02-context/C01.md) | L02 L05 | Explain how context shapes a reply. Build a request from instructions, messages, evidence and a tool description while keeping secrets private. |
| [C02 · System prompts and messages](lessons/02-context/C02.md) | C01 | A system prompt gives the model instructions, while a user message states the task. Both are part of its context. Explain why a request to share a private guest list has different authority when it appears in a calendar note. |
| [C03 · What a tool call means](lessons/02-context/C03.md) | C02 | Design a small typed tool. Distinguish schema validation, business rules and permission checks. |
| [C04 · Who runs the tool?](lessons/02-context/C04.md) | C02 C03 | Follow two model turns and one calendar read. Pair the returned observation with its call ID. |
| [C05 · Preload or retrieve?](lessons/02-context/C05.md) | C04 | Choose between including a short policy up front and loading changing details on demand. |
| [C06 · Looking up dependencies](lessons/02-context/C06.md) | C05 | Use a pinned source revision to follow an import to a definition, its callers and its tests. |
| [C07 · The context window](lessons/02-context/C07.md) | L06 C01 | Balance history, evidence, tool output and a generation reserve within a stated window. |
| [C08 · What caching changes](lessons/02-context/C08.md) | C07 L06 | Compare a prefix hit, a KV cache and a saved answer. Show which tokens still occupy the window. |
| [C09 · Compaction and memory](lessons/02-context/C09.md) | C08 | Compare a transcript, summary, opaque compacted state and durable facts after a user correction. |
| [C10 · Handoffs without losing state](lessons/02-context/C10.md) | C04 C09 | Transfer a goal, current constraints, evidence and pending actions to a new worker. Recheck authority. |

### 03. Agents & Harnesses

Put the model inside an application that can stop, recover and enforce permissions.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [A01 · When do you need an agent?](lessons/03-agents/A01.md) | C04 C10 | Choose between one call, a fixed workflow and a model choosing its next action in a bounded loop. |
| [A02 · Inside the harness](lessons/03-agents/A02.md) | A01 | Draw the code that owns working context, run state, tool dispatch, limits and events around the model. |
| [A03 · MCP in one tool call](lessons/03-agents/A03.md) | C03 A02 | Trace discovery and invocation from host through client to server. Contrast a direct integration. |
| [A04 · Who can access what?](lessons/03-agents/A04.md) | C02 A03 | Bind trusted identity and scope to data and tool access. Keep untrusted instructions out of policy decisions. |
| [A05 · What a sandbox protects](lessons/03-agents/A05.md) | A04 | Compare workspace, network, secret and database boundaries using a code review worker. |
| [A06 · Human approval that holds](lessons/03-agents/A06.md) | A05 | Pause a proposed write. Bind approval to the exact action and invalidate it after an edit. |
| [A07 · Errors and stopping rules](lessons/03-agents/A07.md) | A06 | Classify denial, invalid input, timeout, repeated action, budget exhaustion and completion. |
| [A08 · Recovery after a crash](lessons/03-agents/A08.md) | A06 A07 | Resume from checkpoints and reconcile an uncertain write before trying again. |
| [A09 · Streaming and corrections](lessons/03-agents/A09.md) | L05 A08 | Replay ordered events, cancel stale work, handle disconnection and explain the limits of cancellation. |
| [A10 · Parallel tools](lessons/03-agents/A10.md) | A09 | Draw dependencies and compute the critical path. Bound parallel requests and handle partial results. |
| [A11 · Subagents and delegation](lessons/03-agents/A11.md) | A10 C10 | Compare parallel tool calls, returning a delegated result and transferring control to a specialist. |
| [A12 · Serving agents at scale](lessons/03-agents/A12.md) | L06 L07 A10 | Size concurrent runs and token demand. Set queue, quota, latency and spend limits with a fallback. |
| [A13 · Verification and traces](lessons/03-agents/A13.md) | A06 A08 A12 | Check external state before declaring success. Use a failed trace to design a repeatable eval. |

### 04. RAG

Give the system changing evidence while respecting who may read it.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [R01 · When to use retrieval](lessons/04-rag/R01.md) | C05 C07 A04 | Choose among a direct lookup, retrieval-augmented generation, longer context and training for behaviour. |
| [R02 · From documents to an index](lessons/04-rag/R02.md) | R01 | Track source IDs, access rules, revisions, ingestion, deletion and reindexing. |
| [R03 · Where to split a document](lessons/04-rag/R03.md) | R02 | Preserve headings, exceptions and code boundaries. Compare two chunking choices on the same query. |
| [R04 · Embeddings and neighbours](lessons/04-rag/R04.md) | L03 R03 | Visualise a tiny vector space. Compare exact search and approximate search against a known answer. |
| [R05 · Keywords, vectors and ranking](lessons/04-rag/R05.md) | R04 | Retrieve an exact error ID and a paraphrase. Fuse rankings, rerank a shortlist and budget the cost. |
| [R06 · Permissions and freshness](lessons/04-rag/R06.md) | R05 A04 C08 | Handle access revocation and stale entries across indexes, context and answer caches. |
| [R07 · Answers with evidence](lessons/04-rag/R07.md) | R06 | Pack sources within budget, cite the right passage, expose conflicting evidence and abstain on gaps. |
| [R08 · Where did retrieval fail?](lessons/04-rag/R08.md) | R05 R07 A13 | Trace a wrong answer to indexing, ranking, context assembly or generation and choose one repair. |

### 05. Evals

Turn one verified outcome into a set of repeatable experiments and a release decision.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [E01 · What counts as success?](lessons/05-evals/E01.md) | R08 A13 | Define the intended outcome, allowed actions, hard failures and quality measures for a run. |
| [E02 · Build a representative test set](lessons/05-evals/E02.md) | E01 | Separate development and held-out examples by task family. Include rare incidents and legitimate refusals. |
| [E03 · Code, people and model judges](lessons/05-evals/E03.md) | E02 | Combine exact checks, expert rubrics and calibrated judges. Test order bias and disagreement. |
| [E04 · Measuring RAG quality](lessons/05-evals/E04.md) | E01 R08 | Calculate retrieval precision and recall at k. Score supporting evidence and answer correctness separately. |
| [E05 · Testing an agent run](lessons/05-evals/E05.md) | E03 A13 | Reset fixtures, inspect state changes and allow multiple valid action paths. Test blocked actions too. |
| [E06 · Consistency across attempts](lessons/05-evals/E06.md) | E05 | Compare success at least once with success every time. Report uncertainty and correlated failures. |
| [E07 · Comparing releases](lessons/05-evals/E07.md) | E06 L07 | Run paired trials with frozen inputs and explicit quality, latency, safety and cost constraints. |
| [E08 · From incidents to regression tests](lessons/05-evals/E08.md) | E07 A08 | Compare shadow trials with a limited rollout. Define stop rules and turn redacted incidents into tests. |

### 06. Practice examples

Make decisions under time pressure. Draw your own solution before opening the worked design.

| Unit | Direct prerequisites | What the learner can do |
|---|---|---|
| [P01 · Personal Assistant](practice/Personal-Assistant.md) | A09 A12 R07 E08 | Design a two-channel assistant that streams replies, handles corrections and schedules one approved event. |
| [P02 · Code Review](practice/Code-Review.md) | C06 A05 A11 R08 E08 | Design a reviewer for changing pull requests with isolated analysis, useful findings and safe publishing. |
