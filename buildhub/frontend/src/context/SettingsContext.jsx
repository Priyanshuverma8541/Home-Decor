import { createContext, useContext, useEffect, useState } from "react";
import { settingsAPI } from "../services/api.js";

const Ctx = createContext(null);
export const useSettings = () => useContext(Ctx);

const DEFAULT = {
  brandName: "BuildHub",
  tagline: "Real projects. Real code. Real mentorship.",
  whatsappNumber: "6207855397",
  instagramHandle: "buildhub.in",
  supportEmail: "priyanshuverma8541@gmail.com",
  supportPhone: "6207855397",
  city: "Buxar, Bihar",
  upiId: "6207855397@ybl",
  upiName: "Priyanshu Verma",
  founderName: "Priyanshu Verma",
  founderRole: "Full-stack developer",
  founderBio: "I build production websites for real businesses and teach students to do the same.",
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    settingsAPI.get()
      .then(({ data }) => setSettings({ ...DEFAULT, ...data.settings }))
      .catch(() => setSettings(DEFAULT))
      .finally(() => setLoading(false));
  }, []);

  return <Ctx.Provider value={{ settings, loading }}>{children}</Ctx.Provider>;
}
