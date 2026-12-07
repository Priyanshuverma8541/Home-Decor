# Livings AI and Intelligence

Updated: 2026-12-07

## What is implemented

### Model gateway and agents

`backend/services/llmGateway.js` sends requests from the server to Gemini, OpenAI, or Anthropic. Provider credentials are read from server environment variables and are never returned by admin APIs. Configure `LIVINGS_AI_PROVIDER` and, as needed, `LIVINGS_AI_MODEL`; set one or more of `GEMINI_API_KEY`, `OPENAI_API_KEY`, and `ANTHROPIC_API_KEY`. The Admin → Users Data → AI & Knowledge → LLM Models screen shows whether a key is configured and can run a short connection test. Mongo stores provider/model preferences, not secrets.

The Agents screen configures prompt/instructions, audience, provider/model override, and a restricted tool allowlist. Built-in agents are system records and cannot be deleted. Public assistants have no internal aggregate tools. Admin internal agents can query only the registered aggregate tools; they cannot perform writes. Provider and tool errors are handled as unavailable responses rather than exposing credentials or customer records.

### Retrieval

`backend/services/knowledgeRetrieval.js` splits approved knowledge into overlapping text chunks and ranks them with a BM25-style lexical scorer. The assistant includes stable source citations for retrieved snippets. Tenant knowledge is marked internal and every tenant read/write is scoped to the authenticated tenant ID. This is a practical first RAG implementation; it is not embedding-based semantic retrieval and does not ingest uploaded files or crawl URLs.

### Intelligence

`backend/services/leadScoring.js` fits a logistic-regression conversion model from historical converted/lost lead examples. The internal admin and tenant owner views display counts, overdue follow-ups, and highest-scoring open leads. Scores are withheld until there are at least eight examples from each outcome class. Scores are directional, may reflect historical bias, and are not suitable as the sole basis for eligibility, pricing, or automated customer decisions.

### Automation

`backend/services/automationEngine.js` supports manual and `lead.created` triggers, simple explicit conditions, dry-run simulation, and an allowlist of lead tag, follow-up date, and safe lead status actions. Activation is explicit, config edits return a workflow to draft, and each execution is recorded in automation run history. Tenant identity is attached to tenant-created records and used to scope the matching lead. Automations are deterministic; there is no generated code execution, external channel send, scheduler, retry queue, or general approval workflow yet.

### Tenant workspace

The tenant admin AI routes in `backend/routes/tenants.js` require an authenticated tenant admin and the `ai` module. The module is disabled by default and can be enabled from Admin → Users Data → Business Workspace → Modules. The private assistant sees only that tenant's aggregate product/order/lead metrics and its internal knowledge. The tenant intelligence endpoint uses only that tenant's leads. Chat is not persisted by these endpoints.

## Admin navigation

Open Admin → Users Data → AI & Knowledge. The tabs provide Intelligence, LLM Models, Agents, Automation Studio, and RAG Knowledge. Internal agent chat runs with the selected registered agent. Automation drafts can be simulated before explicit activation.

## Verification

Verified locally: `npm run build` under `admin/`; `node --test tests/livingsIntelligence.test.js tests/tenantIsolation.test.js tests/tenantWorkspace.test.js` under `backend/` (10 tests pass). These checks do not exercise a live MongoDB, configured model provider, external delivery service, or deployed tenant session.

## Remaining work for production-grade intelligence

- Add embeddings/vector search, document extraction, indexing lifecycle, and source freshness controls.
- Add per-tenant provider/model setup with encrypted secret storage or a managed secret vault, model quotas, rate limits, and cost/usage reporting.
- Add broader evaluation datasets, prompt/model versioning, red-team checks, and human feedback loops.
- Extend automation with scheduled and updated-record triggers, durable queueing, retry/dead-letter handling, approval steps, and channel connectors that enforce consent and record delivery receipts.
- Add live integration tests for authenticated tenant AI routes and real provider responses in staging.
- Keep audience, CRM, campaign, push, email, and WhatsApp records tenant-isolated before connecting them to automated AI actions.
