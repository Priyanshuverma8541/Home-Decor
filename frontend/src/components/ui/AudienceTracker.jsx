import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { audienceExperienceAPI } from "../../services/api.js";

const visitorId = () => {
  let id = localStorage.getItem("sl_audience_visitor_id");
  if (!id) { id = globalThis.crypto?.randomUUID?.() || `sl-${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem("sl_audience_visitor_id", id); }
  return id;
};
const permitted = () => {
  try { const settings = JSON.parse(localStorage.getItem("savitri-permissions") || "{}"); return ["consented", "granted"].includes(settings.audienceAnalytics); } catch { return false; }
};

export default function AudienceTracker() {
  const location = useLocation();
  const { token } = useAuth();
  useEffect(() => {
    let timer;
    const send = (type) => {
      if (!permitted()) return;
      const campaign = type === "page_view" ? new URLSearchParams(location.search).get("utm_campaign")?.slice(0, 120) || "" : "";
      audienceExperienceAPI.track({ visitorId: visitorId(), page: location.pathname, type, campaign }).catch(() => {});
    };
    send("page_view");
    timer = window.setInterval(() => send("heartbeat"), 25000);
    const onConsent = () => { if (permitted()) send("page_view"); else audienceExperienceAPI.revokeTracking({ visitorId: visitorId() }).catch(() => {}); };
    window.addEventListener("savitri-consent-change", onConsent);
    let lastInteraction = 0;
    const onInteraction = (event) => {
      if (!permitted() || Date.now() - lastInteraction < 1200) return;
      const element = event.target?.closest?.("a,button");
      if (!element || element.disabled) return;
      lastInteraction = Date.now();
      audienceExperienceAPI.track({ visitorId: visitorId(), page: location.pathname, type: "engagement", activity: element.tagName === "A" ? "Clicked link" : "Clicked action" }).catch(() => {});
    };
    document.addEventListener("click", onInteraction, true);
    return () => { window.clearInterval(timer); window.removeEventListener("savitri-consent-change", onConsent); document.removeEventListener("click", onInteraction, true); };
  }, [location.pathname, location.search, token]);
  return null;
}
