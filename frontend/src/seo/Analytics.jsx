import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const analyticsConsentKey = "savitri-analytics-consent";
const id = String(import.meta.env.VITE_GA4_MEASUREMENT_ID || "").trim();
let initialized = false;
function allowed() { try { return localStorage.getItem(analyticsConsentKey) === "granted"; } catch { return false; } }
export default function Analytics() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!/^G-[A-Z0-9]+$/.test(id)) return;
    const sync = () => {
      window["ga-disable-" + id] = !allowed();
      if (!allowed()) return;
      if (!initialized) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", id, { send_page_view:false });
        const script = document.createElement("script");
        script.async = true; script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
        document.head.appendChild(script); initialized = true;
      }
      window.gtag("event", "page_view", { page_path:pathname, page_location:window.location.origin + pathname, page_title:document.title });
    };
    sync();
    window.addEventListener("savitri-analytics-consent", sync);
    return () => window.removeEventListener("savitri-analytics-consent", sync);
  }, [pathname]);
  return null;
}
