# Savitri Livings platform audit

Date: 2026-12-07

## Scope and baseline

This is an implementation baseline for the requested configurable business platform. The repository is an existing MERN monorepo with a React admin app, Express/Mongoose backend, separate business-owner dashboard, and several independently deployed site modules. This audit does not authorize public tenant registration or third-party account connections.

### Existing capabilities to preserve

- Admin `Users Data` currently contains audience profiles/segments, CRM and leads, partners, campaigns, analytics, opted-in live audience sessions, likes/reviews, and personalization preferences.
- Client-store administration exists, including tenant create/update/publish/suspend, domains, shared product selection, business admin setup codes, and admin access revocation.
- Tenant business owners have a separate authenticated `/business` workspace. Its visible modules are restricted by both tenant module settings and the client admin's module grants.
- `Tenant` already stores storefront identity, website content/policies, categories, homepage sections, modules, domains, publish state and shared products. Products, orders and leads support `tenantId`; tenant routes scope their data access.
- Business owners can manage their storefront catalogue, orders, enquiries, website content and (for GangaBhog) push notifications.
- Existing marketing audiences, marketing content, campaigns and some audience/engagement records are currently global or tied to platform users, not consistently scoped to a tenant.
- Livings AI knowledge has an existing admin page and database model. This is a knowledge management surface, not yet an agent orchestrator or configurable multi-model gateway.
- Push campaigns use supported app IDs and server-side VAPID configuration. SMTP and WhatsApp readiness are detected from server environment values; a general provider connection manager and per-tenant credential store are not present.

## Gaps against the requested platform

1. **Configurable workspace resources:** tenant modules are a fixed boolean schema; no general custom-field, tag, service, sales-stage, dashboard-layout, or resource lifecycle framework is present.
2. **Tenant isolation:** core tenant products/orders/leads are scoped. MarketingAudience, MarketingContent, Campaign and portions of engagement/customer data need a deliberate tenant ownership and migration plan before being reused as tenant data.
3. **Integration center:** current channel readiness checks are not OAuth or API connection management, test/sync history, or credential editing. Secrets should remain backend-only and be encrypted if persisted.
4. **Marketing:** web push is integrated for a small fixed set of app IDs. Email/WhatsApp campaign records and contact tools exist, but provider-backed delivery and business-specific configuration are incomplete. Readiness must not be represented as delivery success.
5. **AI:** Livings AI knowledge exists; the provider-independent LLM gateway, agent permissions/orchestrator, reusable tools registry and approval pipeline described in the prompt do not yet exist as a complete platform.
6. **Automation and analytics:** there is no deterministic, versioned workflow engine with approvals/retries. Analytics are spread across existing pages and are not a configurable report/widget builder.
7. **Data import and identity:** audience/CRM pages exist, but a full import, matching, duplicate review, consent-aware source sync, and approved merge flow is not established across tenant boundaries.

## Controlled implementation sequence

1. **Audit and integration entry point (in progress):** preserve current pages and make the existing business tools reachable from Users Data.
2. **Configurable tenant workspace:** add tenant-owned metadata (profile, categories/services, custom fields, tags, pipeline stages, dashboard layout) with validation and CRUD; retain backwards compatibility with current fixed fields.
3. **Unified data:** formalize tenant scope for marketing/audience/contact data and migrate legacy global records safely; add reviewed import/deduplication.
4. **Operations:** tenant-owned services, sales pipelines and follow-up tasks.
5. **Integrations and marketing:** secure per-tenant provider connections and provider-backed delivery with consent, approvals, logs and status distinctions.
6. **AI, tools, knowledge and automation:** extend the existing Livings AI, add permissioned provider/model/agent/tool configurations and deterministic approved workflows.
7. **Analytics, managed services and SaaS readiness:** tenant-scoped reporting, managed-service permissions, usage controls, and isolation/security validation. Keep public registration disabled.

## Safety and migration constraints

- Do not delete or rewrite legacy global records as part of tenant enablement.
- Do not merge contact identities without a reviewable match and owner approval.
- Do not expose anonymous visitor private data or provider secrets to the browser.
- Do not send campaigns or connect external accounts without the required consent and explicit operator action.
- Keep tenant registration disabled; super-admin tenant creation remains the current provisioning path.
- Any new tenant-owned API must derive tenant identity from the authenticated tenant session, never from an untrusted body field.

## Current phase result

- Users Data now links the existing tenant manager, product catalog, Livings AI knowledge and privacy controls as internal subsections. Existing standalone routes and all previous Users Data sections remain available.
- Tenant schema now has a `workspace` configuration area for industry/business type, goals, services, tags, custom contact-field definitions, sales pipeline stage definitions and dashboard widget preferences. The Users Data tenant editor provides basic create/edit/remove operations and stage reordering.
- Workspace metadata is saved against the tenant record and returned only through existing super-admin/client-admin tenant APIs. It is not included in the public storefront response.
- This is the configuration foundation, not the completed platform. Custom fields are not yet enforced in CRM forms/imports, pipeline stages are not yet used by lead status transitions, and dashboard preferences are not yet consumed by the business dashboard. Tenant owners also do not yet have self-service editing for these new fields.
- The marketing channel/provider, agent/model/tool, automation, full data import, consent-aware synchronization, audit-log and managed-service phases remain outstanding.

## AI implementation update (2026-12-07)

The AI and workflow phase now has a working first implementation. See [LIVINGS_AI_INTELLIGENCE.md](LIVINGS_AI_INTELLIGENCE.md) for the component map, setup, and remaining limits.

- Livings AI now has a server-side Gemini/OpenAI/Anthropic gateway, configurable global provider/model settings, model connectivity test, editable system agents, and a safe admin test console.
- Knowledge retrieval uses BM25-style ranked text chunks with citations. Knowledge records can be global or tenant-owned; tenant endpoints only query records for the authenticated workspace.
- Internal agent tools are allowlisted, read-only aggregates. Public chat cannot call them, retrieve internal knowledge, mutate records, or send communications.
- Lead conversion scoring uses a small logistic-regression model fitted on historical closed leads. It withholds scores until both outcome classes have enough examples and is advisory only.
- Automation Studio supports deterministic `lead.created` and manual triggers, conditions, draft simulation, explicit activation, allowlisted lead tag/follow-up/status actions, and run history. External sends and arbitrary code are not automation actions.
- Tenant owners can use a module-gated private assistant, maintain business-only knowledge, and view tenant-scoped lead insights. The `ai` module defaults off and must be enabled by a platform admin.
- Build verification: admin production build succeeds; focused AI and tenant-isolation tests pass. Provider connectivity and live database behavior still require deployment credentials and a configured MongoDB environment.

Remaining production work includes embeddings/vector search and document ingestion, per-tenant model/provider configuration and usage budgets, external action connectors, scheduled/updated-record automation triggers, retries/approvals, and additional live integration tests. The broader tenant marketing integration and data unification gaps described above are still open.
