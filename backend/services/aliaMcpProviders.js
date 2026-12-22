const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");

// Connections are opt-in and launched only by the backend operator.
const presets = {
  memory: { command: "npx", args: ["-y", "@modelcontextprotocol/server-memory"], allowed: ["search_nodes", "open_nodes", "read_graph"] },
  time: { command: "uvx", args: ["mcp-server-time"], allowed: ["get_current_time", "convert_time"] },
  thinking: { command: "npx", args: ["-y", "@modelcontextprotocol/server-sequential-thinking"], allowed: ["sequentialthinking"] },
  filesystem: { command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem"], allowed: ["list_directory", "read_text_file", "directory_tree"], path: "ALIA_MCP_KNOWLEDGE_DIR" },
  git: { command: "uvx", args: ["mcp-server-git"], allowed: ["git_status", "git_log", "git_show"], path: "ALIA_MCP_REPOSITORY_DIR", flag: "--repository" },
  fetch: { command: "uvx", args: ["mcp-server-fetch"], allowed: ["fetch"] },
  everything: { command: "npx", args: ["-y", "@modelcontextprotocol/server-everything"], allowed: ["echo"], development: true },
};
const connections = new Map();
let discovery;
function enabled() {
  const names = (process.env.ALIA_MCP_PROVIDERS || "").split(",").map(s => s.trim()).filter(Boolean);
  return [...new Set(names)].filter(name => presets[name] && (!presets[name].path || process.env[presets[name].path]) && (!presets[name].development || process.env.NODE_ENV !== "production"));
}
async function connect(name) {
  if (connections.has(name)) return connections.get(name);
  const pending = (async () => {
    const preset = presets[name];
    const args = [...preset.args];
    if (preset.path) args.push(...(preset.flag ? [preset.flag] : []), process.env[preset.path]);
    const env = name === "memory" && process.env.ALIA_MCP_MEMORY_FILE ? { MEMORY_FILE_PATH: process.env.ALIA_MCP_MEMORY_FILE } : {};
    const transport = new StdioClientTransport({ command: preset.command, args, env, stderr: "pipe" });
    transport.stderr?.resume();
    const client = new Client({ name: "savitri-alia", version: "1.0.0" }, { capabilities: {} });
    try {
      client.onclose = () => { connections.delete(name); discovery = undefined; };
      await client.connect(transport, { timeout: 20000 });
      const listed = await client.listTools();
      return { client, tools: listed.tools.filter(t => preset.allowed.includes(t.name)) };
    } catch (error) {
      await client.close().catch(() => {});
      throw error;
    }
  })();
  connections.set(name, pending);
  pending.catch(() => connections.delete(name));
  return pending;
}
async function catalogue() {
  if (!discovery) {
    discovery = Promise.all(enabled().map(async provider => {
      try {
        const { tools } = await connect(provider);
        return tools.map(t => ({ name: "mcp_" + provider + "_" + t.name, description: t.description || t.name, scope: "admin", mode: "read", inputSchema: t.inputSchema }));
      } catch { return []; }
    })).then(groups => {
      const result = groups.flat();
      const timer = setTimeout(() => { discovery = undefined; }, 60000);
      timer.unref?.();
      return result;
    });
  }
  return discovery;
}
async function call(name, input) {
  for (const provider of enabled()) {
    const prefix = "mcp_" + provider + "_";
    if (!name.startsWith(prefix)) continue;
    const { client, tools } = await connect(provider);
    const toolName = name.slice(prefix.length);
    if (!tools.some(t => t.name === toolName)) break;
    const result = await client.callTool({ name: toolName, arguments: input || {} });
    return { content: result.content, isError: Boolean(result.isError) };
  }
  throw Object.assign(new Error("MCP tool unavailable."), { status: 404 });
}
module.exports = { catalogue, call, enabled };
