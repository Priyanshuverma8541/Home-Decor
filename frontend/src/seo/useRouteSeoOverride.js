import { useEffect } from "react";
import { useLocation } from "react-router-dom";
export function useRouteSeoOverride(title, description) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!title) return;
    const emit = (seo) => window.dispatchEvent(new CustomEvent("savitri:seo", { detail:{ path:pathname, seo, source:"route" } }));
    emit({ title, description });
    return () => emit(null);
  }, [pathname, title, description]);
}
