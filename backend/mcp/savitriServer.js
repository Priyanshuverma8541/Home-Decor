// Local MCP client entry point. Only public catalogue tools are exposed.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { ListToolsRequestSchema, CallToolRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const tools = require("../services/aliaTools");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const server = new Server({ name: "savitri-livings", version: "1.0.0" }, { capabilities: { tools: {} } });
  const publicTools = () => tools.catalogue(null);
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: (await publicTools()).filter(t => t.scope === "public" && t.mode === "read").map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
  }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    try {
      const available = await publicTools();
      if (!available.some(t => t.name === params.name && t.scope === "public" && t.mode === "read")) throw new Error("Tool unavailable.");
      const result = await tools.execute(params.name, params.arguments || {}, null);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: error.status ? error.message : "The catalogue is unavailable." }] };
    }
  });
  await server.connect(new StdioServerTransport());
  process.on("SIGTERM", async () => { await server.close(); await mongoose.disconnect(); process.exit(0); });
}
main().catch(() => { process.stderr.write("Savitri MCP could not connect to its database.\n"); process.exit(1); });
