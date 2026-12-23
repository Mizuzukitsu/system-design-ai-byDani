# Glossary for first use

Show short definitions where a term first matters. Link the unit ID to the worked example. Expand these entries in the course search index. Each group links to its evidence base.

## Models and generation

| Term | Simple explanation | Example |
|---|---|---|
| Large language model (LLM) | A trained model that processes language represented as tokens. This course focuses on models that predict a continuation one token at a time. | L01 |
| Prompt | The starting input supplied to the model. The app can include instructions, a question and selected records. | L01 |
| Parameter or weight | A learned number that helps determine the model’s output. | L01 |
| Training | Adjusting parameters using examples and a learning objective. | L01 |
| Inference | Applying the trained model to an input to produce an output. | L01 |
| Tokenizer | The component that maps text to token IDs and decodes them. | L02 |
| Token | A unit in a model’s vocabulary. It may cover part of a word, punctuation or a space plus a word. | L02 |
| Vocabulary | The entries a tokenizer recognises, each with its own ID. | L02 |
| Token ID | A numeric identifier for one vocabulary entry. Its magnitude gives no ranking or meaning. | L02 |
| Tokenizer decoder | The component that turns a sequence of token IDs back into text. | L02 |
| Vector | An ordered list of numbers. To average two equal-length vectors, average each pair of corresponding entries. | L03 |
| Embedding | A list of numbers representing something such as a token, query or passage. | L03, R04 |
| Transformer | A neural network architecture using attention and other layers to combine and transform information. | L03 |
| Model decoder | The part of the model that processes the available sequence to help predict the next token. | L03 |
| Layer | A stage of model processing. A Transformer layer can combine clues across positions and transform the result at each position. | L03 |
| Position signal | Information about token order. This example adds a small vector to each starting embedding. | L03 |
| Attention head | One calculation inside a layer that combines information from allowed positions. Different heads can use different clues. | L03 |
| Query, key and value | A query describes what a position seeks. A key is used for matching. A value supplies the information mixed into the result. | L03, L06 |
| Scaled dot product | A match score made by multiplying corresponding query and key entries, adding the products and dividing by the square root of the number of entries. | L03 |
| Attention weight | The share assigned to one value in a head’s mix for a particular query. It can change from one request to the next. | L03 |
| Contextual vector | Numbers describing one occurrence of a token after processing it with its surrounding evidence. | L03 |
| Causal mask | A rule that prevents a position from using later tokens to predict what comes next. | L03 |
| Causal attention | A way for a position to use information from itself and permitted earlier positions. | L03 |
| Logit | A score before normalisation. In L04 each possible next token has one. | L04 |
| Softmax | A calculation that turns scores into probabilities that add up to 100%. Higher scores receive larger shares. | L04 |
| Softmax weight | A temporary positive number obtained by exponentiating a score. Dividing by the sum of these weights gives a share. | L04 |
| Decoding rule | A policy for choosing the next token ID, such as greedy selection or sampling. | L04 |
| Greedy decoding | A rule that chooses a token with the highest score at each step. | L04 |
| Sampling | Drawing a token according to its probability. A less likely token can still win. | L04 |
| Temperature | A setting that controls how much score differences matter. Lower values favour the leading token. Higher values spread the chances more evenly. | L04 |
| Autoregressive generation | Choosing the next token, adding it to the sequence and repeating. | L05 |
| Prefix | The input so far, including the prompt and the tokens already chosen for the reply. | L05 |
| End-of-sequence token (EOS) | A special token that tells the generator to stop. It can be left out of the displayed text. | L05 |
| Output limit | A cap on how many new tokens a model can generate for one request. | L05 |
| Streaming | Sending incremental updates while a reply is being produced. Buffering can delay when the first text appears. | L05 |
| Stream event | One message sent while a response is in progress or when it ends. It can carry text or status information. | L05, A09 |
| Prefill and decode | Prefill processes the prompt and supplies scores for the first choice. The decode phase processes chosen tokens to produce further scores. | L06 |
| Latency | Elapsed time between two named events, such as Send and the first visible text. | L06 |
| Key-value (KV) cache | Stored key and value vectors from earlier positions that can save repeated attention work. | L06 |
| Time to first token (TTFT) | Time from request to first relevant output token. Name the measurement point, such as the first visible text at the client. | L06 |
| Queue delay | Time a request spends waiting for the server to start work. | L06 |
| Batching | Processing several requests together so they can share computation resources. Waiting for a group to fill can delay the first reply. | L06 |
| Throughput | Work completed per unit of time across a system, such as replies per second on one server. | L06, A12 |
| p95 and p99 | Latency thresholds at or below which roughly 95% and 99% of observations fall in a specified sample. | L07 |
| Quality floor | The minimum acceptable result on a defined test, such as the percentage of replies that give the correct meeting time. | L07 |
| Cost per success | Total spend on all attempts divided by the number of useful results. With no successes the ratio is undefined. | L07 |

[Model references](SOURCES.md#model-mechanics)

## Context and execution

| Term | Simple explanation | Example |
|---|---|---|
| Context | The information a model can use for its next prediction. This includes the input supplied for the turn and the reply so far. | C01 |
| Context engineering | Choosing, arranging and updating what the model can use, including instructions, messages, evidence and tool definitions. | C01 |
| Message | A unit of a chat with a role and content. The content can include a question, instructions or other material. | C01, C02 |
| Message role | A label for the source of a message, such as user or assistant. How roles affect instruction priority depends on the service. | C01, C02 |
| Model request | The instructions, messages, evidence and tool descriptions prepared for one interaction, possibly assembled from stored state. | C01 |
| Request template | A pattern the app uses to arrange instructions, messages and other fields. Its version identifies which pattern was used. | C01 |
| Field marker | A label in the teaching format identifying what follows, such as a user question. Real chat templates vary by model. | C01 |
| Evidence | Information that supports a specific claim, such as a current invitation showing a start time. | C01, R07 |
| Tool description | The operation and inputs a model can request. The result requires a separate execution. | C01, C03 |
| Secret vault | A protected store for credentials, such as the key a service uses to authenticate. | C01 |
| Coordinated Universal Time (UTC) | A reference clock. A time zone’s offset says how far ahead or behind it the local clock is on a given date. | C01 |
| Context window | The bounded sequence of tokens a model can consider at a time. Check provider rules for input and generation limits. | C01, C07 |
| System prompt | Instructions supplied to guide how the model responds. In this example the system message says to give local time or ask. Some services use a developer role for app rules. | C01, C02 |
| Schema | A description of allowed fields, types and structure. An input schema specifies what a tool accepts. | C01, C03 |
| Tool call | A structured request for an operation. The executor determines whether and how to run it. | C01, C03 |
| Model turn | One interaction with a model that can produce text or one or more requested operations. The C04 counter records completed turns. | C01, C04 |
| Tool result or observation | Information returned from execution or a controlled failure, associated with the relevant request. | C01, C04 |
| Dependency lookup | Finding the specific files, symbols, versions or records needed to understand a change. | C06 |
| Prefix cache | Reuse of computation for a matching beginning of a model request. | C08 |
| Compaction | Reducing the state carried into future turns while preserving important information. | C09 |
| Handoff | A transfer of responsibility with the relevant context and outstanding obligations. | C10 |
| Agent | A system in which a model can choose the next action based on the goal and observations. | A01 |
| Harness | The surrounding code that supplies context, runs tools, tracks progress, enforces constraints and ends a run. | A02 |
| Model Context Protocol (MCP) | A protocol connecting host applications through clients to servers that expose tools and other capabilities. | A03 |
| Tenant | A customer or workspace whose data must remain within its authorised boundary. | A04 |
| Scope | The resources and operations a permission covers. | A04 |
| Prompt injection | Untrusted content that attempts to steer the model away from the intended task or rules. | A04 |
| Sandbox | A restricted environment for running code with limited access to files, network and other resources. | A05 |
| Idempotency | Repeating the same logical operation has the same intended effect as performing it once, within the defined contract. | A08 |
| Checkpoint | Saved progress from which a job can resume. External effects can require separate verification. | A08 |
| Revision | A version of a request, plan, file or other state. A newer revision can supersede an earlier one. | A09 |
| Server-sent events (SSE) | An HTTP stream in which a server sends events to a client. Commands can use a separate request. | A09 |
| Critical path | The longest chain of dependent work that determines the earliest possible completion. | A10 |
| Subagent | A delegated worker that can perform its own sequence of model and tool steps. | A11 |
| Backpressure | Slowing or limiting incoming work when a downstream component cannot keep up. | A12 |
| Trace | A linked record of observable events and timings for a run. | C01, A13 |

[Context references](SOURCES.md#context-tools-and-orchestration) · [Trust boundaries](SOURCES.md#protocol-and-trust-boundaries) · [Production cases](SOURCES.md#production-and-case-contracts)

## Retrieval and evaluation

| Term | Simple explanation | Example |
|---|---|---|
| Retrieval-augmented generation (RAG) | Finding relevant material and providing it to a model for a particular response. | R01 |
| Index | A data structure made to find records efficiently. An index may lag behind the source. | R02 |
| Chunk | A piece of a source that can be retrieved separately. | R03 |
| Cosine similarity | A measure of alignment between nonzero vectors. For unit-length vectors it is their dot product. | R04 |
| Approximate nearest neighbours | A search that trades some certainty about the nearest results for efficiency. | R04 |
| Hybrid search | Combining search signals such as words and vector similarity. | R05 |
| Reranker | A second scoring stage that reorders shortlisted candidates. | R05 |
| Grounding | Basing a claim on supplied evidence. Evidence can itself be stale or wrong. | R07 |
| Abstention | Explicitly withholding a conclusion when evidence or permission is missing. | R07 |
| Eval | A repeatable way to assess a system against tasks and expected outcomes. | E01 |
| Fixture | The known input and initial state used for a repeatable case. | E02 |
| Slice | A defined subgroup of examples, such as denials or long documents. | E02 |
| Grader | A rule, person or model that scores an observable part of the result. | E03 |
| Precision | The share of selected items that are relevant or correct. | E04 |
| Recall | The share of all known relevant items that were selected. | E04 |
| Regression | A previously correct behaviour that fails after a change. | E07 |
| Shadow trial | A parallel evaluation that avoids user-facing decisions and real side effects. | E08 |
| Canary | A limited live rollout monitored before wider exposure. | E08 |

[Retrieval and evaluation references](SOURCES.md#retrieval-and-evaluation)

## Backend interview terms

| Term | Simple explanation | Example |
|---|---|---|
| Outbox | A durable record of work to send, saved in the same transaction as the state change. | P01 |
| Cursor | A position used to continue a stream or page of results. | P01 |
| Lease | A temporary right for one worker to process a job. A generation counter helps reject an old worker’s updates. | P01, P02 |
| Webhook | An HTTP notification sent when an external event occurs. Delivery can repeat. | P02 |
| Pull request | A proposed change to a repository that can be reviewed before merging. | P02 |
| Commit SHA | A Git identifier used here to pin the exact version under review. | P02 |
| Diff | The lines changed between two versions. | P02 |
| Reconciliation | Comparing local intent with external evidence to resolve an uncertain outcome. | P01, P02 |

[Course map](CURRICULUM.md) · [Practice rubric](practice/Rubric.md)
