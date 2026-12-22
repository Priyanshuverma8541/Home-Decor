import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import AliaResultActions from "./AliaResultActions.jsx";

export default function WebMCPProvider() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState(null);
  const userId = user?._id || user?.id;
  useEffect(() => {
    const context = document.modelContext;
    if (!context?.registerTool) return;
    const controller = new AbortController();
    api.get("/api/alia/tools", { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      for (const tool of data.tools || []) {
        try {
          context.registerTool({
            name: tool.name, description: tool.description, inputSchema: tool.inputSchema,
            annotations: { readOnlyHint: tool.mode === "read" },
            async execute(input, options = {}) {
              const { data: result } = await api.post("/api/alia/tools/" + encodeURIComponent(tool.name), { input }, { signal: options.signal });
              if (result.navigateTo) navigate(result.navigateTo);
              if (result.proposal) setProposal(result.proposal);
              return result;
            }
          }, { signal: controller.signal });
        } catch { /* Browser implementations may differ. */ }
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [userId, user?.role, navigate]);
  if (!proposal) return null;
  return <div role="dialog" aria-modal="true" aria-label="Review ALIA action" style={{ position: "fixed", inset: 0, zIndex: 10000, background: "#0008", display: "grid", placeItems: "center", padding: 20 }}>
    <div style={{ background: "white", color: "#20382d", borderRadius: 18, padding: 24, maxWidth: 480, width: "100%" }}>
      <h2>Review ALIA action</h2><AliaResultActions key={proposal.action + proposal.summary} proposals={[proposal]} />
      <button type="button" onClick={() => setProposal(null)} style={{ marginTop: 12 }}>Close</button>
    </div>
  </div>;
}
