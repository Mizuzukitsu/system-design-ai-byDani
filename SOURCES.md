# Evidence register

Reviewed 18 December 2026. Use the source IDs in each unit to find the original. Each section explains what those sources can support. Examples, exercise timings, scores, UI recommendations and fictional service contracts are design decisions. Examples do not report company hiring questions or measured product performance.

Before a release, check any changing vendor behaviour against the deployed version. Record the date, version, supporting section, affected lesson IDs and reviewer. If a link moves, resolve it at the publisher and recheck the claim.

## Model mechanics

Use the transformer paper for the architecture’s origin. Use generation and tokenizer documentation for the decoder-only examples. The specific model-selection thresholds, logits and timing values are classroom fixtures.

The [LLM re-audit](evidence/LLM/REVIEW.md) records the examples checked on 19 December 2026. For the new explanations, see [training from prediction errors](https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation) in L01, [tokenizer decoding](https://huggingface.co/docs/tokenizers/api/decoders) in L02, [attention and the output mapping in sections 3.2 and 3.4](https://arxiv.org/pdf/1706.03762) in L03 and [per-layer key and value reuse](https://huggingface.co/docs/transformers/en/cache_explanation) in L06.

### LM

[LLMs: What's a large language model?  |  Machine Learning  |  Google for Developers](https://developers.google.com/machine-learning/crash-course/llm/transformers) · L01, L03

### GEN

[Text generation · Hugging Face](https://huggingface.co/docs/transformers/llm_tutorial) · L01, L04, L05, C01

### KV

[Cache strategies · Hugging Face](https://huggingface.co/docs/transformers/en/kv_cache) · L06, C08

### SAMPLE

[Generation strategies · Hugging Face](https://huggingface.co/docs/transformers/generation_strategies) · L04

### TOK

[Tokenization algorithms · Hugging Face](https://huggingface.co/docs/transformers/tokenizer_summary) · L02

### CHAT

[Chat templates · Hugging Face](https://huggingface.co/docs/transformers/chat_templating) · L02, C01, C02

### ATT

[1706.03762 Attention Is All You Need](https://arxiv.org/abs/1706.03762) · L03

### JSON

[Structured model outputs | OpenAI API](https://developers.openai.com/api/docs/guides/structured-outputs) · C03

### STATE

[Conversation state | OpenAI API](https://developers.openai.com/api/docs/guides/conversation-state) · C01, C07

### PAGE

[2309.06180 Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) · L06, A12

### CHOOSE

[Model selection | OpenAI API](https://developers.openai.com/api/docs/guides/model-selection) · L07

## Context, tools and orchestration

The engineering articles describe particular implementations. The API and SDK guides establish example contracts for functions, state, tracing, prompt reuse and handoffs. Treat provider-specific behaviour as versioned. Lost in the Middle motivates testing evidence placement. It does not predict a universal failure rate.

### CTX

[Effective context engineering for AI agents · Anthropic](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) · C01, C05, C06, C07, C09, R01

### PREFIX

[Prompt caching | OpenAI API](https://developers.openai.com/api/docs/guides/prompt-caching) · C08

### CALL

[Function calling | OpenAI API](https://developers.openai.com/api/docs/guides/function-calling) · C01, C03, C04

### LOG

[OWASP · Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) · C01

### TZ

[IANA · Time zone database](https://www.iana.org/time-zones) · C01

C01 uses the distinction between manual input and service-managed history in STATE and between tool definitions and results in CALL. CHAT illustrates model-specific formatting. The one-marker count is a classroom rule. LOG covers data to exclude, and TZ explains date-dependent offsets. See the [C01 review](evidence/C01/REVIEW.md) for scope and checks.

### HAND

[Handoffs - OpenAI Agents SDK](https://openai.github.io/openai-agents-python/handoffs/) · C10, A11

### LOOP

[Building effective AI agents · Anthropic](https://www.anthropic.com/research/building-effective-agents) · A01, A07, A10

### LONG

[Effective harnesses for long-running agents · Anthropic](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) · A02

### MULTI

[How we built our multi-agent research system · Anthropic](https://www.anthropic.com/research/multi-agent-research-system) · A11, A12

### CODE

[Harness engineering: leveraging Codex in an agent-first world | OpenAI](https://openai.com/index/harness-engineering/) · C06, A02, A13

### TOOL

[Writing effective tools for AI agents · Anthropic](https://www.anthropic.com/research/writing-tools-for-agents) · C03, C04

### HUMAN

[Human-in-the-loop - OpenAI Agents SDK](https://openai.github.io/openai-agents-python/human_in_the_loop/) · A06

### TRACE

[Tracing - OpenAI Agents SDK](https://openai.github.io/openai-agents-python/tracing/) · A13, E08

### COMPACT

[Compaction | OpenAI API](https://developers.openai.com/api/docs/guides/compaction) · C09

### LOST

[2307.03172 Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) · C05, C07

### REACTPAPER

[2210.03629 ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) · A01

### FIND

[Tool search tool - Claude Platform Docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) · C05

### PROMPT

[Prompt engineering | OpenAI API](https://developers.openai.com/api/docs/guides/prompt-engineering) · C01, C02

### EXEC

[Code execution with MCP for efficient agents · Anthropic](https://www.anthropic.com/research/code-execution-with-mcp) · C06

### CHECKPOINT

[Persistence - Docs by LangChain](https://docs.langchain.com/oss/python/langgraph/persistence) · C10, A02, A08, A09, P01

### MEM

[Memory overview - Docs by LangChain](https://docs.langchain.com/oss/python/concepts/memory) · C09

## Protocol and trust boundaries

The MCP examples follow the linked 2026-07-28 documentation snapshot. Recheck the version before implementation. Contrast the protocol with independent application and data-store enforcement. Security requirements are defensive design choices grounded in OWASP and vendor documentation.

### MCP

[Architecture overview - Model Context Protocol](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture) · A03

### SPEC

[Tools - Model Context Protocol](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) · A03

### MCPSEC

[Security Best Practices - Model Context Protocol](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) · A03, A04

### SAFE

[Safety for agent workflows | OpenAI API](https://developers.openai.com/api/docs/guides/agent-builder-safety)

### BOX

[Making Claude Code safer with sandboxing · Anthropic](https://www.anthropic.com/research/claude-code-sandboxing) · A05

### RLS

[PostgreSQL: Documentation: 19: 5.10. Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) · A04, A05

### AUTH

[AI Agent Security - OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html) · C04, C10, A04, A06, R06, E05, P01

### INJECT

[LLM Prompt Injection Prevention - OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) · C01, C02, A04, R07

## Retrieval and evaluation

The original RAG paper is historical context. The applied guides and research cover search, chunking, labels, grading and biases. SWE-bench concerns issue resolution. Use it as a testing precedent only. Repository review quality needs its own labels.

### RAG

[2005.11401 Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) · R01

### CHUNK

[Contextual retrieval in AI systems · Anthropic](https://www.anthropic.com/research/contextual-retrieval) · R03, R05

### HYBRID

[Hybrid Search Overview - Foundry IQ (Azure AI Search) | Microsoft Learn](https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview) · R04, R05

### ACL

[Document-Level Access Control - Foundry IQ (Azure AI Search) | Microsoft Learn](https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview) · R02, R06

### RET

[RAG and Generative AI - Foundry IQ (Azure AI Search) | Microsoft Learn](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview) · R01

### EVAL

[Demystifying evals for AI agents · Anthropic](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · A13, E01, E02, E03, E05, E06, E08

### TEST

[Evaluation best practices | OpenAI API](https://developers.openai.com/api/docs/guides/evaluation-best-practices) · L07, E01, E02, E03, E06, E07

### RAGEVAL

[Retrieval-Augmented Generation (RAG) Evaluators for Generative AI - Microsoft Foundry | Microsoft Learn](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/rag-evaluators) · R07, R08, E04

### RAGAS

[2309.15217 Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) · R08

### SWE

[2310.06770 SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770) · E05, P02

### JUDGE

[2306.05685 Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) · E03

### RAGDESIGN

[Design and Develop a RAG Solution on Azure - Azure Architecture Center | Microsoft Learn](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide) · R02, R03

### VECTOR

[GitHub - pgvector/pgvector: Open-source vector similarity search for Postgres · GitHub](https://github.com/pgvector/pgvector) · R04, R06

### IR

[Evaluation Measures in Information Retrieval | Pinecone](https://www.pinecone.io/learn/offline-evaluation/) · R05, R08, E04

### RAGTEST

[Evaluate a RAG application - Docs by LangChain](https://docs.langchain.com/langsmith/evaluate-rag-tutorial) · R07, E04

### PR

[Classification: Accuracy, recall, precision, and related metrics  |  Machine Learning  |  Google for Developers](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall) · E04

## Production and case contracts

Use these sources for relevant transport, workflow, provider and monitoring behaviour. Stripe illustrates a documented idempotency contract. Never assume another provider implements the same guarantee. All example costs and workloads are synthetic.

### TIME

[Latency optimization | OpenAI API](https://developers.openai.com/api/docs/guides/latency-optimization) · L06, L07, A10, A12, E07

### STREAM

[Streaming API responses | OpenAI API](https://developers.openai.com/api/docs/guides/streaming-responses) · L05, A09

### RETRY

[Timeouts, retries, and backoff with jitter | AWS Builder Center](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) · A07, A10

### HOOK

[Best practices for using webhooks - GitHub Docs](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) · P02

### REVIEW

[REST API endpoints for pull request reviews - GitHub Docs](https://docs.github.com/en/rest/pulls/reviews) · P02

### GIT

[Secure use reference - GitHub Docs](https://docs.github.com/en/actions/reference/security/secure-use) · A05, P02

### SSE

[Using server-sent events - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) · A09, P01

### CAL

[Create events  |  Google Calendar  |  Google for Developers](https://developers.google.com/workspace/calendar/api/guides/create-events) · A08, P01

### IDEM

[Stripe · Idempotent requests](https://docs.stripe.com/api/idempotent_requests) · A07, A08

### SRE

[Google SRE: SRE Responsibilities and Management Frameworks](https://sre.google/sre-book/monitoring-distributed-systems/) · A12, E07

### CANARY

[Google SRE - Canary Release: Deployment Safety and Efficiency](https://sre.google/workbook/canarying-releases/) · E08

## Interview calibration

Public guides support questions about assumptions, decisions, communication and scale. The two job descriptions identify real responsibilities. The practice prompts, thresholds and scoring anchors are original exercises.

### INTERVIEW

[Interview Guide | OpenAI](https://openai.com/interview-guide/)

### JOB1

[AI Systems Engineer, Codex Agents | OpenAI](https://openai.com/careers/ai-systems-engineer-codex-agents-san-francisco/)

### JOB2

[Software Engineer, API Agents | OpenAI](https://openai.com/careers/software-engineer-api-agents-san-francisco/)

### AMAZON

[SDE III Interview Prep](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/software-development-engineer-iii)

## Learning and technical writing

The teaching plan applies segmentation, visible cues, adjacent words and graphics, worked examples, retrieval practice and explicit audience targeting. This is a design rationale. Learner outcomes still need a pilot.

### LEARN

[WWC | Organizing Instruction and Study to Improve Student Learning](https://ies.ed.gov/ncee/wwc/PracticeGuide/1)

### SIGNAL

[Principles for Reducing Extraneous Processing in Multimedia Learning (Chapter 14) - The Cambridge Handbook of Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5)

### SEG

[Principles for Managing Essential Processing in Multimedia Learning (Chapter 19) - The Cambridge Handbook of Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-managing-essential-processing-in-multimedia-learning/A9E77D0172F905AC957689D1771E2888)

### WRITE

[Technical Writing One introduction  |  Google for Developers](https://developers.google.com/tech-writing/one)

## Visual design and browser checks

Visual measurements came from the live reference in a desktop browser. Responsive breakpoints and timings are proposed. WCAG 2.2 AA is the target. Motion reduction also incorporates the AAA interaction criterion.

### VIS

[System Design — an interactive course](https://designed-to-scale.vercel.app/)

### WCAG

[Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/)

### ALT

[Complex Images | Web Accessibility Initiative (WAI) | W3C](https://www.w3.org/WAI/tutorials/images/complex/)

### MOTION

[Create accessible animations in React | Guide | Motion for React](https://motion.dev/docs/react-accessibility)

### SCREEN

[Visual comparisons | Playwright](https://playwright.dev/docs/test-snapshots)

### SPEED

[Web Vitals  |  Articles  |  web.dev](https://web.dev/articles/vitals)

### VERCEL

[Web Interface Guidelines](https://vercel.com/design/guidelines)

### REDUCE

[Understanding Success Criterion 2.3.3: Animation from Interactions | WAI | W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

### REFLOW

[Understanding Success Criterion 1.4.10: Reflow | WAI | W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

## Skill sources

These are public upstream instructions reviewed for fit. The five local skills are original, standalone project instructions. No external scripts are bundled or auto-installed.

### FRONT

[Anthropic · frontend-design](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)

### WEB

[Vercel · web-design-guidelines](https://raw.githubusercontent.com/vercel-labs/agent-skills/main/skills/web-design-guidelines/SKILL.md)

### BROWSER

[Anthropic · webapp-testing](https://raw.githubusercontent.com/anthropics/skills/main/skills/webapp-testing/SKILL.md)

### REACT

[Vercel · vercel-react-best-practices](https://raw.githubusercontent.com/vercel-labs/agent-skills/main/skills/react-best-practices/SKILL.md)

### POLISH

[Emil Kowalski · emil-design-eng](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/emil-design-eng/SKILL.md)

### SKILLS

[Specification - Agent Skills](https://agentskills.io/specification)
