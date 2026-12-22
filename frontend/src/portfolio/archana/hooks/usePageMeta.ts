import { useEffect } from "react";
export function usePageMeta(title?: string) {
  useEffect(() => { if (!title) return; const prev = document.title; document.title = title; return () => { document.title = prev; }; }, [title]);
}
