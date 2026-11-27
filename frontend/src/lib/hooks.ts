import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/** Layout mode from design-system §4: full sidebar >= 1280, icon rail >= 768, drawer below. */
export type LayoutMode = "full" | "rail" | "drawer";

export function useLayoutMode(): LayoutMode {
  const xl = useMediaQuery("(min-width: 1280px)");
  const md = useMediaQuery("(min-width: 768px)");
  return xl ? "full" : md ? "rail" : "drawer";
}
