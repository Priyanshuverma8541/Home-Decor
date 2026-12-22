import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import type { Profile, Education, Experience, Skill, Project } from "../types";

interface PortfolioData {
  profile: Profile;
  education: Education[];
  experience: Experience[];
  skills: Skill[];
  projects: Project[];
}
interface PortfolioState {
  data: PortfolioData | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
  preview: boolean;
}
const PortfolioContext = createContext<PortfolioState | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState(false);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  useEffect(() => {
    let active = true;
    setError(null);
    setData(null);
    setPreview(false);
    api.get<PortfolioData>("/portfolio").then(result => {
      if (active) setData(result);
    }).catch(async (e: Error) => {
      if (import.meta.env.DEV) {
        const snapshot = await import("./preview.json");
        if (active) { setData(snapshot.default as unknown as PortfolioData); setPreview(true); }
      } else if (active) setError(e.message || "Portfolio could not be loaded.");
    });
    return () => { active = false; };
  }, [attempt]);
  return <PortfolioContext.Provider value={{ data, error, loading: !data && !error, retry, preview }}>{children}</PortfolioContext.Provider>;
}
export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("PortfolioProvider is required.");
  return context;
}
