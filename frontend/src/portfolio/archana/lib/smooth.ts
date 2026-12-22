import type Lenis from "lenis";
export let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { lenis = l; };
export function scrollToEl(el: Element | null) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset: -64 }); else el.scrollIntoView();
}
