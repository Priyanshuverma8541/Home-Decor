# ALIA Operations

ALIA uses the existing LivingsAI model provider and the shared Savitri tool catalogue. The homepage assistant, LivingsAI chat, and face-to-face voice screen use the same task flow. Ordinary conversation falls back to the existing chat service.

## Get started

1. Configure a working model provider in Admin → AGENT · ALIA.
2. Open Admin → ALIA → ALIA Operations to enable tools and inspect recent activity.
3. Ask ALIA to find products, jobs, companies, learning resources or approved knowledge. Signed-in users can ask about their orders, follow-ups and saved preferences. Administrators can ask about Development Desk progress and business summaries.
4. Follow-up creation, preference saving and Development Desk task creation require a review and confirmation in the interface. The LivingsAI screen includes a button to forget saved preferences.
5. Create or edit specialist agents in AGENT · ALIA. Select one in LivingsAI to use its instructions and model. Internal aggregate tools follow the agent's selected tool list.

The browser WebMCP bridge registers available tools when the browser exposes document.modelContext.registerTool. Support is experimental and varies by browser. The normal chat interface works without it.

## MCP server for external clients

From the backend directory, run `npm run mcp:savitri`. Configure a local MCP client to launch Node with the absolute path to `backend/mcp/savitriServer.js` and the backend's MONGO_URI environment variable. The process exposes the enabled public read tools over stdio. It does not expose private user records or admin actions. Keep stdout reserved for MCP messages.

## Optional MCP providers

The backend can connect to the following opt-in local stdio providers. Install Node/npm for npx providers and uv for uvx providers on the machine running the backend. The launchers must be on PATH. Enable only the providers needed by that deployment with ALIA_MCP_PROVIDERS, a comma-separated list.

| Name | Launcher | Available operations |
| --- | --- | --- |
| memory | npx @modelcontextprotocol/server-memory | Read/search graph |
| time | uvx mcp-server-time | Current time and timezone conversion |
| thinking | npx @modelcontextprotocol/server-sequential-thinking | Structured planning |
| filesystem | npx @modelcontextprotocol/server-filesystem | Read/list the configured knowledge directory |
| git | uvx mcp-server-git | Repository status, log and show |
| fetch | uvx mcp-server-fetch | Retrieve web content |
| everything | npx @modelcontextprotocol/server-everything | Echo for development only |

Set ALIA_MCP_KNOWLEDGE_DIR for filesystem and ALIA_MCP_REPOSITORY_DIR for git. Optionally set ALIA_MCP_MEMORY_FILE to the memory graph file. The everything provider is disabled in production. For example, set ALIA_MCP_PROVIDERS=time,memory on a suitable backend host, then restart it. Connected provider tools appear in ALIA Operations when discovery succeeds. They are available to administrators. These providers are not installed or enabled automatically on a hosted deployment. Some hosting environments cannot run long-lived subprocesses; use a suitable backend host for this optional bridge.

The built-in preference store uses MongoDB. The external memory graph is a separate source and is not automatically synchronized. External provider operations are read-only through the ALIA catalogue except for the planning tool's own session behavior.

## Boundaries

The browser cannot directly read a visitor's local files. The filesystem and Git providers operate on the backend host's configured paths. ALIA can save reviewed email, WhatsApp and push campaign drafts. Sending remains in the existing campaign and push admin screens. Campaign drafts use platform campaign records; multi-tenant sending on behalf of external companies requires separate tenant-specific integrations. Publishing content and arbitrary desktop operations are not implemented as ALIA actions. Provider credentials and availability depend on the existing backend configuration.
