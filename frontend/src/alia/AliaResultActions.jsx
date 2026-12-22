import { useState } from "react";
import { Link } from "react-router-dom";
import { confirmAliaProposal } from "./aliaClient.js";

const adminPaths = new Set(["/development-desk", "/campaigns", "/push-notifications"]);
const adminBase = (import.meta.env.VITE_ADMIN_URL || (import.meta.env.DEV ? "http://localhost:5175" : "https://home-decor-n2z6.vercel.app")).replace(/\/+$/, "");
function PlatformLink({ to, children }) {
  return adminPaths.has(to)
    ? <a href={adminBase + to} target="_blank" rel="noopener noreferrer">{children}</a>
    : <Link to={to}>{children}</Link>;
}

export default function AliaResultActions({ links = [], proposals = [] }) {
  const [states, setStates] = useState({});
  const safeLinks = [...new Set(links)].filter(link => typeof link === "string" && /^\/(?!\/)/.test(link));
  async function confirm(proposal, index) {
    setStates(s => ({ ...s, [index]: { busy: true } }));
    try {
      const data = await confirmAliaProposal(proposal);
      setStates(s => ({ ...s, [index]: { done: true, result: data.result } }));
    } catch (error) {
      setStates(s => ({ ...s, [index]: { error: error.response?.data?.message || "Could not complete this action." } }));
    }
  }
  if (!safeLinks.length && !proposals.length) return null;
  return <div className="alia-result-actions" style={{ display: "grid", gap: 8, marginTop: 10 }}>
    {safeLinks.map(link => <PlatformLink key={link} to={link}>Open {link}</PlatformLink>)}
    {proposals.map((proposal, index) => <div key={index} style={{ border: "1px solid currentColor", borderRadius: 12, padding: 12 }}>
      <strong>{proposal.summary}</strong>
      {proposal.args?.message && <p style={{ whiteSpace: "pre-wrap" }}>{proposal.args.message}</p>}
      {proposal.args?.subject && <p>Subject: {proposal.args.subject}</p>}
      {proposal.args?.channel && <p>{proposal.args.channel} · {proposal.args.channel === "push" ? proposal.args.appId + " · All subscribers" : proposal.args.audience}</p>}
      {proposal.args?.description && <p>{proposal.args.description}</p>}
      {proposal.args?.notes && <p>{proposal.args.notes}</p>}
      {proposal.args?.dueAt && <p>Due {proposal.args.dueAt}</p>}
      {proposal.args?.project && <p>{proposal.args.project} · {proposal.args.priority}</p>}
      {states[index]?.done ? <p>Completed. {states[index].result?.url && <PlatformLink to={states[index].result.url}>View record</PlatformLink>}</p> :
        <button type="button" disabled={states[index]?.busy} onClick={() => confirm(proposal, index)}>{states[index]?.busy ? "Saving…" : "Confirm action"}</button>}
      {states[index]?.error && <p role="alert">{states[index].error}</p>}
    </div>)}
  </div>;
}
