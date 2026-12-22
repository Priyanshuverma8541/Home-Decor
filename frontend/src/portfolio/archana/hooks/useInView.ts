import { useEffect, useRef, useState } from "react";
export function useInView<T extends Element>(rootMargin = "200px") {
  const ref = useRef<T>(null); const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el); return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}
